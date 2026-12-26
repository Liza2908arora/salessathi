"""Dashboard overview metrics, live snapshot, and SSE realtime stream endpoints."""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import json

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse

from ..deps import JOBS, LOCK, get_store, require_account
from ..events import HUB, active_jobs_for_account

router = APIRouter(prefix="/api", tags=["dashboard"])

RANGE_DAYS = {"7d": 7, "30d": 30, "90d": 90, "all": None}


def _live_payload(store, account_id: str, range_key: str, *, kind: str = "snapshot", extra: dict | None = None) -> dict:
    return {
        "kind": kind,
        "summary": store.dashboard_summary(account_id, days=RANGE_DAYS[range_key]),
        "active_jobs": active_jobs_for_account(JOBS, LOCK, account_id),
        "meta": extra or {},
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }


@router.get("/dashboard")
def dashboard(range: str = "all", account: dict = Depends(require_account), store=Depends(get_store)):
    if range not in RANGE_DAYS:
        raise HTTPException(status_code=400, detail="Choose a dashboard range: 7d, 30d, 90d, or all.")
    return store.dashboard_summary(account["id"], days=RANGE_DAYS[range])


@router.get("/dashboard/live")
def dashboard_live(range: str = "30d", account: dict = Depends(require_account), store=Depends(get_store)):
    if range not in RANGE_DAYS:
        raise HTTPException(status_code=400, detail="Choose a dashboard range: 7d, 30d, 90d, or all.")
    return _live_payload(store, account["id"], range, kind="live")


@router.get("/dashboard/stream")
async def dashboard_stream(
    request: Request,
    range: str = "30d",
    once: bool = False,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    if range not in RANGE_DAYS:
        raise HTTPException(status_code=400, detail="Choose a dashboard range: 7d, 30d, 90d, or all.")
    acct_id = account["id"]

    async def event_generator():
        sub = HUB.subscribe(acct_id)
        _, queue = sub
        try:
            initial = await asyncio.to_thread(_live_payload, store, acct_id, range, kind="snapshot")
            yield f"event: snapshot\ndata: {json.dumps(initial)}\n\n"
            if once:
                return
            while True:
                if await request.is_disconnected():
                    break
                try:
                    msg = await asyncio.wait_for(queue.get(), timeout=15.0)
                    payload = await asyncio.to_thread(
                        _live_payload,
                        store,
                        acct_id,
                        range,
                        kind=msg.get("kind", "update"),
                        extra=msg.get("data"),
                    )
                    yield f"event: update\ndata: {json.dumps(payload)}\n\n"
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            HUB.unsubscribe(acct_id, sub)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
