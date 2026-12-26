"""Shareable branded prospect audit link endpoints (authenticated creation + public view)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..deps import get_store, require_account
from ..events import HUB
from ..schemas import CreateAuditRequest

router = APIRouter(tags=["audits"])


@router.get("/api/audits")
def list_audits(account: dict = Depends(require_account), store=Depends(get_store)):
    return {"audits": store.list_audits(account["id"])}


@router.post("/api/audits", status_code=201)
def create_audit(
    payload: CreateAuditRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        audit = store.create_audit(account, payload.model_dump())
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    HUB.publish(account["id"], "workspace_changed", {"action": "audit_created", "audit_id": audit["id"]})
    return {
        "audit": audit,
        "share_path": audit["share_path"],
    }


@router.delete("/api/audits/{audit_id}")
def delete_audit(
    audit_id: str,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    if not store.delete_audit(account["id"], audit_id):
        raise HTTPException(status_code=404, detail="Audit report not found")
    HUB.publish(account["id"], "workspace_changed", {"action": "audit_deleted", "audit_id": audit_id})
    return {"ok": True}


@router.get("/api/public/audits/{token}")
def get_public_audit(token: str, store=Depends(get_store)):
    audit = store.get_audit_by_token(token, increment_view=True)
    if not audit:
        raise HTTPException(status_code=404, detail="Audit report not found or expired")
    return {"audit": audit}
