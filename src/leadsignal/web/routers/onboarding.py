"""Company and enterprise workspace onboarding and team seat endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..deps import get_store, require_account
from ..events import HUB
from ..growth import get_plan
from ..schemas import OnboardingStepRequest, TeamMemberInviteRequest

router = APIRouter(prefix="/api/onboarding", tags=["onboarding"])


def _onboarding_payload(store, account: dict) -> dict:
    members = store.list_team_members(account["id"])
    checklist = store.onboarding_checklist(account, team_count=len(members))
    return {"account": account, "team": members, "checklist": checklist}


@router.get("")
def get_onboarding(account: dict = Depends(require_account), store=Depends(get_store)):
    return _onboarding_payload(store, account)


@router.post("")
def save_onboarding(
    payload: OnboardingStepRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    data = payload.model_dump(exclude_none=True)
    step = data.pop("step", None)
    completed = data.pop("completed", None)
    try:
        updated = store.save_onboarding(account["id"], step=step, completed=completed, **data)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    HUB.publish(account["id"], "workspace_changed", {"action": "onboarding_saved"})
    return _onboarding_payload(store, updated or account)


@router.post("/skip")
def skip_onboarding(account: dict = Depends(require_account), store=Depends(get_store)):
    updated = store.save_onboarding(account["id"], step=4, completed=True)
    HUB.publish(account["id"], "workspace_changed", {"action": "onboarding_skipped"})
    return _onboarding_payload(store, updated or account)


@router.get("/team")
def list_team(account: dict = Depends(require_account), store=Depends(get_store)):
    return {"team": store.list_team_members(account["id"])}


@router.post("/team", status_code=201)
def invite_team_member(
    payload: TeamMemberInviteRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    plan = get_plan(account.get("plan_tier"))
    current_members = store.list_team_members(account["id"])
    clean_email = payload.email.strip().lower()
    already_exists = any(m.get("email", "").lower() == clean_email for m in current_members)
    if not already_exists and len(current_members) >= int(plan["max_seats"]):
        raise HTTPException(
            status_code=402,
            detail=f"Seat limit reached ({len(current_members)}/{plan['max_seats']} on {plan['name']}). Upgrade your plan in Growth & Ads Hub to invite more teammates.",
        )
    try:
        member = store.add_team_member(
            account["id"],
            name=payload.name,
            email=payload.email,
            role=payload.role,
            status="invited",
        )
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    HUB.publish(account["id"], "workspace_changed", {"action": "team_invited"})
    return {"member": member, "team": store.list_team_members(account["id"])}


@router.delete("/team/{member_id}")
def delete_team_member(
    member_id: str,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        removed = store.remove_team_member(account["id"], member_id)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    if not removed:
        raise HTTPException(status_code=404, detail="Team member not found")
    HUB.publish(account["id"], "workspace_changed", {"action": "team_removed"})
    return {"ok": True, "team": store.list_team_members(account["id"])}
