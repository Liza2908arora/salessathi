"""Outbound Slack, Discord, and signed Webhook notifications for mobile & client reporting."""
from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import hmac
import json
import logging
import threading
from typing import Any

import requests

from .events import HUB

logger = logging.getLogger("leadsignal.integrations")


def format_report_text(title: str, leads: list[dict], *, workspace: str = "Sales Saathi") -> str:
    heading = title.strip() or f"{workspace} Lead Report"
    lines = [f"*{heading}*", f"Prepared by {workspace} · {len(leads)} lead{'s' if len(leads) != 1 else ''}", ""]
    for idx, lead in enumerate(leads[:5], 1):
        name = lead.get("name") or lead.get("business_name") or f"Lead {idx}"
        city = lead.get("city") or ""
        score = lead.get("score", 0)
        phone = lead.get("phone") or "No phone"
        site = lead.get("website") or "No website"
        reasons = ", ".join((lead.get("reasons") or [])[:2])
        lines.append(f"{idx}. *{name}*{f' ({city})' if city else ''} — Score {score}")
        lines.append(f"   {site} | {phone}")
        if reasons:
            lines.append(f"   Signal: {reasons}")
        opener = (lead.get("opener") or "").strip()
        if opener:
            lines.append(f"   Opener: {opener}")
        lines.append("")
    if len(leads) > 5:
        lines.append(f"+ {len(leads) - 5} more leads available in {workspace}.")
    return "\n".join(lines).strip()


def _format_slack(event_type: str, workspace: str, payload: dict[str, Any]) -> dict[str, Any]:
    title = payload.get("title") or f"{workspace}: {event_type}"
    leads = payload.get("leads") or []
    summary = payload.get("summary") or ""
    if leads:
        fallback = format_report_text(title, leads, workspace=workspace)
    else:
        fallback = f"*{title}*\n{summary}".strip()

    blocks: list[dict[str, Any]] = [
        {"type": "header", "text": {"type": "plain_text", "text": title[:140]}},
    ]
    if summary:
        blocks.append({"type": "section", "text": {"type": "mrkdwn", "text": summary[:2800]}})
    for idx, lead in enumerate(leads[:5], 1):
        name = lead.get("name") or f"Lead {idx}"
        city = f" · {lead['city']}" if lead.get("city") else ""
        score = lead.get("score", 0)
        phone = lead.get("phone") or "No phone"
        site = lead.get("website") or "No website"
        reasons = "; ".join((lead.get("reasons") or [])[:2]) or "Opportunity detected"
        snippet = f"*{idx}. {name}{city}* (Score `{score}`)\n• {site} | {phone}\n• _{reasons}_"
        blocks.append({"type": "section", "text": {"type": "mrkdwn", "text": snippet[:2800]}})
    blocks.append(
        {
            "type": "context",
            "elements": [
                {
                    "type": "mrkdwn",
                    "text": f"Sent from *{workspace}* via Sales Saathi · Event `{event_type}`",
                }
            ],
        }
    )
    return {"text": fallback[:3500], "blocks": blocks}


def _format_discord(event_type: str, workspace: str, payload: dict[str, Any]) -> dict[str, Any]:
    title = payload.get("title") or f"{workspace}: {event_type}"
    leads = payload.get("leads") or []
    summary = payload.get("summary") or ""
    desc_lines = [summary] if summary else []
    for idx, lead in enumerate(leads[:5], 1):
        name = lead.get("name") or f"Lead {idx}"
        score = lead.get("score", 0)
        phone = lead.get("phone") or "No phone"
        reasons = "; ".join((lead.get("reasons") or [])[:2])
        desc_lines.append(f"**{idx}. {name}** (Score {score}) — {phone}\n{reasons}")
    return {
        "content": f"Sales Saathi alert for **{workspace}**",
        "embeds": [
            {
                "title": title[:250],
                "description": "\n\n".join(line for line in desc_lines if line)[:3800],
                "color": 5195493,
                "footer": {"text": f"{workspace} · {event_type}"},
            }
        ],
    }


def _format_webhook(event_type: str, workspace: str, payload: dict[str, Any]) -> dict[str, Any]:
    return {
        "event": event_type,
        "workspace": workspace,
        "timestamp": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "data": payload,
    }


def build_channel_body(channel_type: str, event_type: str, workspace: str, payload: dict[str, Any]) -> dict[str, Any]:
    kind = (channel_type or "webhook").lower()
    if kind == "slack":
        return _format_slack(event_type, workspace, payload)
    if kind == "discord":
        return _format_discord(event_type, workspace, payload)
    return _format_webhook(event_type, workspace, payload)


def deliver_to_channel(
    store,
    account_id: str,
    channel: dict[str, Any],
    event_type: str,
    workspace: str,
    payload: dict[str, Any],
) -> dict[str, Any]:
    body = build_channel_body(channel.get("channel_type", "webhook"), event_type, workspace, payload)
    raw_bytes = json.dumps(body).encode("utf-8")
    headers = {"Content-Type": "application/json", "X-SalesSaathi-Event": event_type}
    secret = channel.get("secret") or ""
    if secret:
        sig = hmac.new(secret.encode("utf-8"), raw_bytes, hashlib.sha256).hexdigest()
        headers["X-SalesSaathi-Signature"] = f"sha256={sig}"

    status_label = "failed"
    status_code = 0
    detail = ""
    try:
        resp = requests.post(channel["target_url"], data=raw_bytes, headers=headers, timeout=8)
        status_code = int(resp.status_code)
        if 200 <= resp.status_code < 300:
            status_label = "sent"
            detail = (resp.text or "ok")[:180]
        else:
            detail = (resp.text or f"HTTP {resp.status_code}")[:240]
    except Exception as exc:
        detail = str(exc)[:240]
        logger.debug("Webhook delivery failed for channel %s: %s", channel.get("id"), exc)

    log_entry = store.record_delivery(
        account_id,
        channel_id=channel.get("id", ""),
        channel_name=channel.get("name", ""),
        event_type=event_type,
        status=status_label,
        status_code=status_code,
        detail=detail,
    )
    HUB.publish(account_id, "workspace_changed", {"action": "integration_delivery", "status": status_label})
    return log_entry


def dispatch_event(
    store,
    account: dict[str, Any] | None,
    event_type: str,
    payload: dict[str, Any],
    *,
    background: bool = True,
    channel_ids: list[str] | None = None,
) -> list[dict[str, Any]]:
    if not store or not account:
        return []
    account_id = account["id"]
    workspace = account.get("company_name") or account.get("contact_name") or "Sales Saathi"
    channels = store.list_channels(account_id, include_secret=True)
    targets = []
    id_set = set(channel_ids) if channel_ids else None
    for ch in channels:
        if not ch.get("enabled"):
            continue
        if id_set is not None:
            if ch["id"] not in id_set:
                continue
        elif event_type != "report.manual" and event_type not in (ch.get("events") or []):
            continue
        targets.append(ch)
    if not targets:
        return []

    def _run() -> list[dict[str, Any]]:
        return [deliver_to_channel(store, account_id, ch, event_type, workspace, payload) for ch in targets]

    if background:
        threading.Thread(target=_run, daemon=True).start()
        return []
    return _run()
