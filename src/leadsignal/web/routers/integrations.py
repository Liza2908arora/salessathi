"""Slack, Discord, webhook integration management and report dispatch endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..deps import get_store, require_account
from ..integrations import deliver_to_channel, dispatch_event, format_report_text
from ..schemas import NotificationChannelRequest, NotificationChannelUpdateRequest, SendReportRequest

router = APIRouter(prefix="/api/integrations", tags=["integrations"])


@router.get("")
def list_integrations(account: dict = Depends(require_account), store=Depends(get_store)):
    return {
        "channels": store.list_channels(account["id"]),
        "deliveries": store.list_deliveries(account["id"], limit=20),
    }


@router.post("", status_code=201)
def create_channel(
    payload: NotificationChannelRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        ch = store.add_channel(
            account["id"],
            name=payload.name,
            channel_type=payload.channel_type,
            target_url=payload.target_url,
            secret=payload.secret,
            events=payload.events,
        )
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    return {"channel": ch, "channels": store.list_channels(account["id"])}


@router.patch("/{channel_id}")
def update_channel(
    channel_id: str,
    payload: NotificationChannelUpdateRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    updated = store.update_channel(
        account["id"],
        channel_id,
        enabled=payload.enabled,
        events=payload.events,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Integration channel not found")
    return {"channel": updated, "channels": store.list_channels(account["id"])}


@router.delete("/{channel_id}")
def remove_channel(
    channel_id: str,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    if not store.delete_channel(account["id"], channel_id):
        raise HTTPException(status_code=404, detail="Integration channel not found")
    return {"ok": True, "channels": store.list_channels(account["id"])}


@router.post("/{channel_id}/test")
def test_channel(
    channel_id: str,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    ch = store.get_channel(account["id"], channel_id, include_secret=True)
    if not ch:
        raise HTTPException(status_code=404, detail="Integration channel not found")
    workspace = account.get("company_name") or account.get("contact_name") or "Sales Saathi"
    entry = deliver_to_channel(
        store,
        account["id"],
        ch,
        "integration.test",
        workspace,
        {
            "title": f"Test ping from {workspace}",
            "summary": "Your Sales Saathi alert channel is connected and ready for mobile lead reports.",
            "leads": [
                {
                    "name": "Sample Prospect Studio",
                    "city": account.get("default_city") or "Mumbai",
                    "score": 8,
                    "website": "https://example.com",
                    "phone": "+91 98200 00000",
                    "reasons": ["No enquiry form on homepage", "Not mobile-friendly"],
                    "opener": "Quick test opener ready to send from your phone.",
                }
            ],
        },
    )
    return {"delivery": entry, "deliveries": store.list_deliveries(account["id"], limit=20)}


@router.post("/send-report")
def send_report(
    payload: SendReportRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    workspace = account.get("company_name") or account.get("contact_name") or "Sales Saathi"
    leads = payload.leads
    if not leads:
        leads = store.list_projects(account["id"])[:10]
    if not leads:
        raise HTTPException(status_code=400, detail="No leads available to send in this report.")
    title = payload.title.strip() or (
        f"Client Lead Report: {payload.niche}" + (f" in {payload.location}" if payload.location else "")
        if payload.niche
        else f"{workspace} Client Lead Report"
    )
    summary = f"{len(leads)} ranked prospect{'s' if len(leads) != 1 else ''} prepared by {workspace}."
    digest = format_report_text(title, leads, workspace=workspace)

    deliveries = dispatch_event(
        store,
        account,
        "report.manual",
        {"title": title, "summary": summary, "leads": leads[:10], "text": digest},
        background=False,
        channel_ids=payload.channel_ids or None,
    )
    if not deliveries:
        raise HTTPException(
            status_code=400,
            detail="No enabled Slack or webhook channels configured yet. Add one in Settings → Slack & Webhooks.",
        )
    sent_count = sum(1 for d in deliveries if d.get("status") == "sent")
    return {
        "sent": sent_count,
        "total": len(deliveries),
        "digest": digest,
        "deliveries": deliveries,
    }
