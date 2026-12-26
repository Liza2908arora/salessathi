"""Server plans, credit usage, and paid marketing/ads campaign add-on endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..deps import get_store, require_account
from ..events import HUB
from ..growth import (
    ADDON_CATALOG,
    PLAN_CATALOG,
    generate_call_script,
    generate_campaign_blueprint,
    get_addon,
    get_plan,
)
from ..schemas import (
    BlueprintPreviewRequest,
    CallScriptRequest,
    CampaignOrderRequest,
    CampaignOrderUpdateRequest,
    PlanSelectRequest,
)

router = APIRouter(prefix="/api/growth", tags=["growth"])


def build_subscription_summary(store, account: dict) -> dict:
    plan = get_plan(account.get("plan_tier"))
    credits_used = store.monthly_credits_used(account["id"])
    credits_limit = int(plan["monthly_credits"])
    seats_used = len(store.list_team_members(account["id"]))
    max_seats = int(plan["max_seats"])
    return {
        "plan_tier": plan["id"],
        "plan_name": plan["name"],
        "price_label": plan["price_label"],
        "credits_used": credits_used,
        "credits_limit": credits_limit,
        "credits_remaining": max(0, credits_limit - credits_used),
        "usage_percent": min(100, round((credits_used / credits_limit) * 100)) if credits_limit else 0,
        "seats_used": seats_used,
        "max_seats": max_seats,
    }


@router.get("")
def get_growth_hub(account: dict = Depends(require_account), store=Depends(get_store)):
    return {
        "subscription": build_subscription_summary(store, account),
        "plans": PLAN_CATALOG,
        "addons": ADDON_CATALOG,
        "orders": store.list_campaign_orders(account["id"]),
    }


@router.post("/plan")
def select_plan(
    payload: PlanSelectRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        updated = store.set_plan_tier(account["id"], payload.plan_tier)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    HUB.publish(account["id"], "workspace_changed", {"action": "plan_updated", "plan_tier": payload.plan_tier})
    return {
        "account": updated,
        "subscription": build_subscription_summary(store, updated or account),
    }


@router.post("/preview-blueprint")
def preview_blueprint(
    payload: BlueprintPreviewRequest,
    account: dict = Depends(require_account),
):
    niche = payload.niche.strip() or account.get("target_industries") or account.get("specialty") or "local businesses"
    offer = payload.service_offer.strip() or account.get("service_offer") or "conversion-focused website upgrade"
    location = payload.location.strip() or account.get("default_city") or "your city"
    blueprint = generate_campaign_blueprint(
        niche=niche,
        service_offer=offer,
        location=location,
        channels=payload.channels,
        goal=payload.goal.strip() or "Book qualified client calls",
        company_name=account.get("company_name") or "",
        use_llm=payload.use_llm,
    )
    return {"blueprint": blueprint}


@router.post("/orders", status_code=201)
def create_campaign_order(
    payload: CampaignOrderRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    addon = get_addon(payload.package_id)
    if not addon:
        raise HTTPException(status_code=400, detail="Unknown marketing add-on package.")

    niche = payload.target_niche.strip() or account.get("target_industries") or account.get("specialty") or "local businesses"
    location = payload.target_location.strip() or account.get("default_city") or "Mumbai"
    offer = account.get("service_offer") or "website & digital growth services"

    deliverable = generate_campaign_blueprint(
        niche=niche,
        service_offer=offer,
        location=location,
        channels=payload.channels,
        goal=payload.goal.strip() or "Generate qualified client leads & booked calls",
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
        monthly_ad_budget=payload.monthly_ad_budget,
        channels=payload.channels,
        goal=payload.goal,
        notes=payload.notes,
        deliverable=deliverable,
    )
    HUB.publish(account["id"], "workspace_changed", {"action": "campaign_order_created", "order_id": order["id"]})
    return {
        "order": order,
        "orders": store.list_campaign_orders(account["id"]),
    }


@router.patch("/orders/{order_id}")
def update_campaign_order(
    order_id: str,
    payload: CampaignOrderUpdateRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        updated = store.update_campaign_order(
            account["id"],
            order_id,
            status=payload.status,
            notes=payload.notes,
        )
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    if not updated:
        raise HTTPException(status_code=404, detail="Campaign order not found")
    HUB.publish(account["id"], "workspace_changed", {"action": "campaign_order_updated", "order_id": order_id})
    return {"order": updated}


@router.post("/call-script")
def create_call_script(
    payload: CallScriptRequest,
    account: dict = Depends(require_account),
):
    if not payload.name.strip():
        raise HTTPException(status_code=400, detail="Prospect business name is required.")
    plan_tier = (account.get("plan_tier") or "starter").lower()
    allow_llm = payload.use_llm and plan_tier in ("growth", "agency")
    script = generate_call_script(
        name=payload.name.strip(),
        city=payload.city.strip(),
        website=payload.website.strip(),
        reasons=payload.reasons,
        service_offer=payload.service_offer.strip() or account.get("service_offer") or "",
        company_name=account.get("company_name") or "",
        contact_name=account.get("contact_name") or "",
        use_llm=allow_llm,
    )
    return {
        "script": script,
        "plan_tier": plan_tier,
        "ai_unlocked": plan_tier in ("growth", "agency"),
    }
