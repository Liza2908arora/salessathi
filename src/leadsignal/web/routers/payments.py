"""Payment gateway endpoints for Razorpay and Stripe."""
from __future__ import annotations

import json
import os
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Request

from ..deps import get_store, require_account
from ..events import HUB
from ..growth import generate_campaign_blueprint, get_addon
from ..payments import (
    create_razorpay_order,
    create_stripe_checkout_session,
    fetch_stripe_checkout_session,
    payment_config_summary,
    razorpay_credentials,
    resolve_checkout_item,
    to_gateway_amount,
    verify_razorpay_signature,
    verify_stripe_webhook_signature,
)
from ..schemas import CheckoutRequest, RazorpayVerifyRequest, StripeVerifyRequest
from .growth import build_subscription_summary

router = APIRouter(prefix="/api/payments", tags=["payments"])


def _frontend_base_url(request: Request) -> str:
    env_url = (os.environ.get("FRONTEND_URL") or "").strip().rstrip("/")
    if env_url:
        return env_url
    origin = (request.headers.get("origin") or "").strip().rstrip("/")
    if origin:
        parsed = urlparse(origin)
        if parsed.scheme in ("http", "https") and parsed.netloc:
            return origin
    return str(request.base_url).rstrip("/")


def _fulfill_transaction(store, account: dict, tx: dict) -> dict:
    """Apply plan upgrade or create campaign add-on order idempotently."""
    meta = tx.get("metadata") or {}
    if tx["item_type"] == "plan":
        updated = store.set_plan_tier(account["id"], tx["item_id"])
        HUB.publish(
            account["id"],
            "workspace_changed",
            {"action": "plan_updated", "plan_tier": tx["item_id"], "tx_id": tx["id"]},
        )
        return {
            "account": updated,
            "subscription": build_subscription_summary(store, updated or account),
        }

    addon = get_addon(tx["item_id"])
    if not addon:
        return {}
    existing_orders = store.list_campaign_orders(account["id"])
    already = next((o for o in existing_orders if tx["id"] in (o.get("notes") or "")), None)
    if already:
        return {"order": already, "orders": existing_orders}

    niche = str(meta.get("target_niche") or account.get("target_industries") or account.get("specialty") or "local businesses")
    location = str(meta.get("target_location") or account.get("default_city") or "Mumbai")
    channels = meta.get("channels") if isinstance(meta.get("channels"), list) else ["Meta Ads", "Google Search"]
    goal = str(meta.get("goal") or "Generate qualified client leads & booked calls")
    notes = str(meta.get("notes") or "").strip()
    note_with_ref = f"{notes}\n[Paid Ref: {tx['id']} via {tx['provider']}]".strip()

    deliverable = generate_campaign_blueprint(
        niche=niche,
        service_offer=account.get("service_offer") or "website & digital growth services",
        location=location,
        channels=channels,
        goal=goal,
        company_name=account.get("company_name") or "",
        use_llm=True,
    )
    order = store.create_campaign_order(
        account["id"],
        package_id=addon["id"],
        package_name=addon["name"],
        price_label=addon["price_label"],
        target_niche=niche,
        target_location=location,
        monthly_ad_budget=str(meta.get("monthly_ad_budget") or ""),
        channels=channels,
        goal=goal,
        notes=note_with_ref,
        deliverable=deliverable,
    )
    HUB.publish(
        account["id"],
        "workspace_changed",
        {"action": "campaign_order_created", "order_id": order["id"], "tx_id": tx["id"]},
    )
    return {"order": order, "orders": store.list_campaign_orders(account["id"])}


@router.get("/config")
def get_payment_config(account: dict = Depends(require_account), store=Depends(get_store)):
    return {
        **payment_config_summary(),
        "transactions": store.list_payment_transactions(account["id"]),
    }


@router.post("/checkout")
def create_checkout(
    payload: CheckoutRequest,
    request: Request,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        item = resolve_checkout_item(payload.item_type, payload.item_id, payload.billing_cycle)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err

    amount_minor, currency = to_gateway_amount(item["amount_usd"], payload.provider)
    meta = {
        "target_niche": payload.target_niche.strip(),
        "target_location": payload.target_location.strip(),
        "monthly_ad_budget": payload.monthly_ad_budget.strip(),
        "channels": payload.channels,
        "goal": payload.goal.strip(),
        "notes": payload.notes.strip(),
        "amount_usd": item["amount_usd"],
    }
    tx = store.create_payment_transaction(
        account["id"],
        provider=payload.provider,
        item_type=item["item_type"],
        item_id=item["item_id"],
        item_name=item["item_name"],
        billing_cycle=item["billing_cycle"],
        amount_minor=amount_minor,
        currency=currency,
        metadata=meta,
    )

    if payload.provider == "razorpay":
        try:
            rzp_order = create_razorpay_order(
                amount_minor=amount_minor,
                currency=currency,
                receipt=f"ls_{tx['id']}",
                notes={
                    "transaction_id": tx["id"],
                    "account_id": account["id"],
                    "item_id": item["item_id"],
                },
            )
        except RuntimeError as err:
            raise HTTPException(status_code=503, detail=str(err)) from err

        tx = store.set_payment_gateway_order(account["id"], tx["id"], rzp_order["id"]) or tx
        key_id, _ = razorpay_credentials()
        return {
            "provider": "razorpay",
            "transaction": tx,
            "razorpay": {
                "key_id": key_id,
                "order_id": rzp_order["id"],
                "amount": rzp_order.get("amount", amount_minor),
                "currency": rzp_order.get("currency", currency),
                "name": "Sales Saathi",
                "description": item["item_name"],
                "prefill": {
                    "name": account.get("contact_name") or account.get("company_name") or "",
                    "email": account.get("email") or "",
                    "contact": account.get("phone") or "",
                },
            },
        }

    base_url = _frontend_base_url(request)
    try:
        session = create_stripe_checkout_session(
            amount_minor=amount_minor,
            currency=currency,
            item_name=item["item_name"],
            client_reference_id=tx["id"],
            customer_email=account.get("email") or "",
            success_url=f"{base_url}/growth?payment=success&provider=stripe&session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{base_url}/growth?payment=cancelled&provider=stripe",
            metadata={"transaction_id": tx["id"], "account_id": account["id"], "item_id": item["item_id"]},
        )
    except RuntimeError as err:
        raise HTTPException(status_code=503, detail=str(err)) from err

    tx = store.set_payment_gateway_order(account["id"], tx["id"], session["id"]) or tx
    return {
        "provider": "stripe",
        "transaction": tx,
        "checkout_url": session.get("url") or "",
        "session_id": session.get("id") or "",
    }


@router.post("/razorpay/verify")
def verify_razorpay_payment(
    payload: RazorpayVerifyRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    tx = store.get_payment_transaction(account["id"], payload.transaction_id)
    if not tx:
        raise HTTPException(status_code=404, detail="Payment transaction not found.")
    if tx.get("gateway_order_id") and tx["gateway_order_id"] != payload.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Razorpay order ID mismatch.")
    if not verify_razorpay_signature(payload.razorpay_order_id, payload.razorpay_payment_id, payload.razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature.")

    paid = store.mark_payment_paid(
        account["id"],
        tx["id"],
        gateway_payment_id=payload.razorpay_payment_id,
        gateway_order_id=payload.razorpay_order_id,
    )
    result = _fulfill_transaction(store, account, paid or tx)
    return {
        "verified": True,
        "transaction": paid,
        "transactions": store.list_payment_transactions(account["id"]),
        **result,
    }


@router.post("/stripe/verify")
def verify_stripe_payment(
    payload: StripeVerifyRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        session = fetch_stripe_checkout_session(payload.session_id)
    except RuntimeError as err:
        raise HTTPException(status_code=503, detail=str(err)) from err

    if session.get("payment_status") != "paid":
        raise HTTPException(status_code=402, detail="Stripe payment is not marked paid yet.")

    tx_id = str(session.get("client_reference_id") or (session.get("metadata") or {}).get("transaction_id") or "")
    tx = store.get_payment_transaction(account["id"], tx_id) if tx_id else None
    if not tx:
        raise HTTPException(status_code=404, detail="Matching payment transaction not found for this workspace.")

    paid = store.mark_payment_paid(
        account["id"],
        tx["id"],
        gateway_payment_id=str(session.get("payment_intent") or session.get("id") or ""),
        gateway_order_id=str(session.get("id") or ""),
    )
    result = _fulfill_transaction(store, account, paid or tx)
    return {
        "verified": True,
        "transaction": paid,
        "transactions": store.list_payment_transactions(account["id"]),
        **result,
    }


@router.post("/stripe/webhook", include_in_schema=False)
async def stripe_webhook(request: Request, store=Depends(get_store)):
    raw = await request.body()
    sig = request.headers.get("stripe-signature") or ""
    if not verify_stripe_webhook_signature(raw, sig):
        raise HTTPException(status_code=400, detail="Invalid Stripe webhook signature.")
    try:
        event = json.loads(raw.decode("utf-8"))
    except ValueError as err:
        raise HTTPException(status_code=400, detail="Malformed webhook JSON.") from err

    if event.get("type") == "checkout.session.completed":
        obj = (event.get("data") or {}).get("object") or {}
        if obj.get("payment_status") == "paid":
            gateway_id = str(obj.get("id") or "")
            tx = store.get_payment_by_gateway_order(gateway_id)
            if tx:
                paid = store.mark_payment_paid(
                    tx["account_id"],
                    tx["id"],
                    gateway_payment_id=str(obj.get("payment_intent") or gateway_id),
                )
                acct = store.get_account(tx["account_id"])
                if acct:
                    _fulfill_transaction(store, acct, paid or tx)
    return {"received": True}
