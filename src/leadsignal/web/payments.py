"""Payment gateway helpers for Razorpay and Stripe checkouts."""
from __future__ import annotations

import hashlib
import hmac
import os
from typing import Any

import requests

from .growth import ADDON_BY_ID, PLAN_BY_ID


def razorpay_credentials() -> tuple[str, str]:
    return (
        (os.environ.get("RAZORPAY_KEY_ID") or "").strip(),
        (os.environ.get("RAZORPAY_KEY_SECRET") or "").strip(),
    )


def stripe_credentials() -> tuple[str, str]:
    return (
        (os.environ.get("STRIPE_SECRET_KEY") or "").strip(),
        (os.environ.get("STRIPE_WEBHOOK_SECRET") or "").strip(),
    )


def usd_to_inr_rate() -> int:
    try:
        return max(1, int(os.environ.get("RAZORPAY_USD_TO_INR", "85")))
    except ValueError:
        return 85


def payment_config_summary() -> dict[str, Any]:
    rzp_id, rzp_secret = razorpay_credentials()
    stripe_secret, _ = stripe_credentials()
    rzp_enabled = bool(rzp_id and rzp_secret)
    stripe_enabled = bool(stripe_secret)
    rzp_currency = (os.environ.get("RAZORPAY_CURRENCY") or "INR").strip().upper() or "INR"
    return {
        "razorpay_enabled": rzp_enabled,
        "razorpay_key_id": rzp_id if rzp_enabled else "",
        "razorpay_currency": rzp_currency,
        "usd_to_inr": usd_to_inr_rate(),
        "stripe_enabled": stripe_enabled,
        "stripe_currency": "USD",
        "live_mode": rzp_enabled or stripe_enabled,
    }


def resolve_checkout_item(item_type: str, item_id: str, billing_cycle: str = "monthly") -> dict[str, Any]:
    """Look up server-authoritative USD price and name for a plan or add-on."""
    clean_id = (item_id or "").strip().lower()
    if item_type == "plan":
        plan = PLAN_BY_ID.get(clean_id)
        if not plan:
            raise ValueError("Unknown server plan.")
        monthly = int(plan["price_monthly"])
        if billing_cycle == "annual":
            amount_usd = round(monthly * 0.8) * 12
            label = f"{plan['name']} (Annual)"
        else:
            amount_usd = monthly
            label = f"{plan['name']} (Monthly)"
        return {
            "item_type": "plan",
            "item_id": plan["id"],
            "item_name": label,
            "amount_usd": amount_usd,
            "billing_cycle": billing_cycle,
        }

    if item_type == "addon":
        addon = ADDON_BY_ID.get(clean_id)
        if not addon:
            raise ValueError("Unknown marketing add-on package.")
        return {
            "item_type": "addon",
            "item_id": addon["id"],
            "item_name": addon["name"],
            "amount_usd": int(addon["price"]),
            "billing_cycle": addon.get("billing_type", "one_time"),
        }

    raise ValueError("Unsupported checkout item type.")


def to_gateway_amount(amount_usd: int, provider: str) -> tuple[int, str]:
    """Return (minor_units, currency_code) for the requested provider."""
    if provider == "razorpay":
        currency = (os.environ.get("RAZORPAY_CURRENCY") or "INR").strip().upper() or "INR"
        if currency == "INR":
            return int(amount_usd) * usd_to_inr_rate() * 100, "INR"
        return int(amount_usd) * 100, currency
    return int(amount_usd) * 100, "USD"


def create_razorpay_order(
    *,
    amount_minor: int,
    currency: str,
    receipt: str,
    notes: dict[str, str],
) -> dict[str, Any]:
    key_id, key_secret = razorpay_credentials()
    if not (key_id and key_secret):
        raise RuntimeError("Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.")
    base = (os.environ.get("RAZORPAY_BASE_URL") or "https://api.razorpay.com/v1").rstrip("/")
    try:
        resp = requests.post(
            f"{base}/orders",
            auth=(key_id, key_secret),
            json={
                "amount": int(amount_minor),
                "currency": currency,
                "receipt": receipt[:40],
                "notes": notes,
            },
            timeout=15,
        )
    except requests.RequestException as err:
        raise RuntimeError(f"Razorpay connection error: {err}") from err
    if not resp.ok:
        raise RuntimeError(f"Razorpay order creation failed (HTTP {resp.status_code}).")
    return resp.json()


def verify_razorpay_signature(order_id: str, payment_id: str, signature: str, secret: str | None = None) -> bool:
    sec = secret if secret is not None else razorpay_credentials()[1]
    if not (sec and order_id and payment_id and signature):
        return False
    expected = hmac.new(sec.encode("utf-8"), f"{order_id}|{payment_id}".encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature.strip())


def create_stripe_checkout_session(
    *,
    amount_minor: int,
    currency: str,
    item_name: str,
    client_reference_id: str,
    customer_email: str,
    success_url: str,
    cancel_url: str,
    metadata: dict[str, str],
) -> dict[str, Any]:
    secret, _ = stripe_credentials()
    if not secret:
        raise RuntimeError("Stripe is not configured. Set STRIPE_SECRET_KEY in .env.")
    base = (os.environ.get("STRIPE_BASE_URL") or "https://api.stripe.com/v1").rstrip("/")
    form: dict[str, Any] = {
        "mode": "payment",
        "success_url": success_url,
        "cancel_url": cancel_url,
        "client_reference_id": client_reference_id,
        "customer_email": customer_email,
        "line_items[0][quantity]": "1",
        "line_items[0][price_data][currency]": currency.lower(),
        "line_items[0][price_data][unit_amount]": str(int(amount_minor)),
        "line_items[0][price_data][product_data][name]": item_name,
    }
    for key, val in metadata.items():
        form[f"metadata[{key}]"] = str(val)[:450]
    try:
        resp = requests.post(
            f"{base}/checkout/sessions",
            headers={"Authorization": f"Bearer {secret}"},
            data=form,
            timeout=15,
        )
    except requests.RequestException as err:
        raise RuntimeError(f"Stripe connection error: {err}") from err
    if not resp.ok:
        raise RuntimeError(f"Stripe Checkout session failed (HTTP {resp.status_code}).")
    return resp.json()


def fetch_stripe_checkout_session(session_id: str) -> dict[str, Any]:
    secret, _ = stripe_credentials()
    if not secret:
        raise RuntimeError("Stripe is not configured.")
    base = (os.environ.get("STRIPE_BASE_URL") or "https://api.stripe.com/v1").rstrip("/")
    try:
        resp = requests.get(
            f"{base}/checkout/sessions/{session_id}",
            headers={"Authorization": f"Bearer {secret}"},
            timeout=15,
        )
    except requests.RequestException as err:
        raise RuntimeError(f"Stripe verification connection error: {err}") from err
    if not resp.ok:
        raise RuntimeError(f"Could not verify Stripe session (HTTP {resp.status_code}).")
    return resp.json()


def verify_stripe_webhook_signature(payload_bytes: bytes, sig_header: str, secret: str | None = None) -> bool:
    sec = secret if secret is not None else stripe_credentials()[1]
    if not (sec and sig_header):
        return False
    parts: dict[str, list[str]] = {}
    for item in sig_header.split(","):
        if "=" in item:
            k, v = item.strip().split("=", 1)
            parts.setdefault(k, []).append(v)
    timestamp = (parts.get("t") or [""])[0]
    sigs = parts.get("v1") or []
    if not (timestamp and sigs):
        return False
    signed = f"{timestamp}.".encode("utf-8") + payload_bytes
    expected = hmac.new(sec.encode("utf-8"), signed, hashlib.sha256).hexdigest()
    return any(hmac.compare_digest(expected, sig) for sig in sigs)
