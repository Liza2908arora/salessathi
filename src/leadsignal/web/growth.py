"""Server subscription plans, monthly credit limits, and marketing/ads add-on packages."""
from __future__ import annotations

import json
import re
from typing import Any

from ..analysis import llm

PLAN_CATALOG: list[dict[str, Any]] = [
    {
        "id": "starter",
        "name": "Starter Server",
        "tagline": "War-Room + Lead Radar + Pipeline starter stack for solo sellers",
        "price_monthly": 29,
        "price_label": "$29/mo",
        "monthly_credits": 250,
        "max_seats": 2,
        "badge": "Cover Costs",
        "features": [
            "War-Room KPIs + 250 Lead Radar credits/mo",
            "Pipeline Kanban board & CSV/HTML exports",
            "Branded shareable prospect audit links",
            "Template email, WhatsApp & call script",
            "Up to 2 workspace seats",
        ],
    },
    {
        "id": "growth",
        "name": "Growth Pro",
        "tagline": "Full AI War-Room, Call Scripts & Automation for active studios",
        "price_monthly": 79,
        "price_label": "$79/mo",
        "monthly_credits": 1200,
        "max_seats": 5,
        "badge": "Most Popular",
        "features": [
            "1,200 Lead Radar credits/mo + priority audits",
            "AI 30-sec Call Script & Objection Card per lead",
            "Gemini query planner & custom outreach tone",
            "Slack, Discord & webhook pipeline automations",
            "5 team seats across shared Kanban pipeline",
        ],
    },
    {
        "id": "agency",
        "name": "Agency Scale",
        "tagline": "High-volume War-Room + Growth & Ads team scale for agencies",
        "price_monthly": 199,
        "price_label": "$199/mo",
        "monthly_credits": 5000,
        "max_seats": 20,
        "badge": "High Volume",
        "features": [
            "5,000 Lead Radar credits/mo + historical analytics",
            "Team AI Call Scripts, Audit Links & bulk CRM sync",
            "20 workspace seats across closers & SDRs",
            "Dedicated webhook triggers & priority queue",
            "Priority discounts on Growth, Ads & Voice AI Packs",
        ],
    },
]

PLAN_BY_ID: dict[str, dict[str, Any]] = {p["id"]: p for p in PLAN_CATALOG}

ADDON_CATALOG: list[dict[str, Any]] = [
    {
        "id": "strategy_sprint",
        "name": "Growth Strategy & Funnel Blueprint",
        "billing_type": "one_time",
        "price": 299,
        "price_label": "$299 one-time",
        "turnaround": "3 business days",
        "badge": "Quick Win",
        "summary": "We craft your niche positioning, tune your LeadSignal buying signals, and write a 3-step high-converting outreach sequence.",
        "deliverables": [
            "Custom ICP & offer positioning brief",
            "Tuned LeadSignal keyword & signal config",
            "3-step cold email & WhatsApp follow-up sequence",
            "Objection-handling cheat sheet for calls",
        ],
    },
    {
        "id": "ads_launch",
        "name": "Paid Ads & Campaign Launch Pack",
        "billing_type": "one_time",
        "price": 599,
        "price_label": "$599 one-time",
        "turnaround": "5 business days",
        "badge": "Best Seller",
        "summary": "Complete done-for-you ad creatives, targeting blueprint, and multi-channel acquisition campaign built around your service offer.",
        "deliverables": [
            "Everything in Growth Strategy Blueprint",
            "Meta + Google Search ad copy (5 hooks, 3 primary texts)",
            "Audience targeting & local geo-fence plan",
            "Landing page wireframe + CTA conversion audit",
            "3-step retargeting & outreach cadence",
        ],
    },
    {
        "id": "managed_growth",
        "name": "Done-For-You Growth Retainer",
        "billing_type": "monthly",
        "price": 1299,
        "price_label": "$1,299/mo",
        "turnaround": "Ongoing weekly sprints",
        "badge": "Full Service",
        "summary": "Hands-off campaign management where our team runs, tests, and optimizes your ads and outbound funnel every week.",
        "deliverables": [
            "Full Meta & Google campaign setup and management",
            "Weekly ad creative & hook A/B testing",
            "Bi-weekly LeadSignal targeting & offer tuning",
            "Weekly ROI & cost-per-booked-call report",
        ],
    },
    {
        "id": "voice_pitch",
        "name": "AI Voice Pitch & Callback Agent",
        "billing_type": "one_time",
        "price": 799,
        "price_label": "$799 setup",
        "turnaround": "7 business days",
        "badge": "Voice AI",
        "summary": "Done-for-you AI voice agent for warm audit-link callbacks, lead qualification, and calendar booking without telecom risk.",
        "deliverables": [
            "Custom AI voice persona & dynamic pitch script per prospect",
            "Inbound & warm-lead callback qualification flow",
            "Live call transcript + Pipeline stage auto-sync",
            "Calendar booking + WhatsApp audit-link handoff",
        ],
    },
]

ADDON_BY_ID: dict[str, dict[str, Any]] = {a["id"]: a for a in ADDON_CATALOG}


def get_plan(plan_tier: str | None) -> dict[str, Any]:
    return PLAN_BY_ID.get((plan_tier or "").strip().lower(), PLAN_BY_ID["starter"])


def get_addon(package_id: str | None) -> dict[str, Any] | None:
    return ADDON_BY_ID.get((package_id or "").strip().lower())


def _fallback_blueprint(
    *,
    niche: str,
    service_offer: str,
    location: str,
    channels: list[str],
    goal: str,
    company_name: str,
) -> dict[str, Any]:
    clean_niche = niche or "local service businesses"
    clean_offer = service_offer or "a conversion-focused website & booking upgrade"
    clean_loc = location or "your target city"
    clean_channels = channels or ["Meta Ads", "Google Search", "Cold Outreach"]
    brand = company_name or "Your Studio"

    return {
        "headline": f"Client Acquisition Campaign: {clean_niche.title()} in {clean_loc}",
        "positioning": (
            f"Position {brand} as the specialist helping {clean_niche} in {clean_loc} capture "
            f"high-intent local customers with {clean_offer} — backed by real website signal audits."
        ),
        "target_audience": (
            f"Decision-makers and owners of {clean_niche} in {clean_loc} whose current site lacks "
            "fast mobile UX, clear booking/contact flows, or modern trust signals."
        ),
        "channels": clean_channels,
        "ad_angles": [
            {
                "channel": clean_channels[0],
                "hook": f"{clean_niche.title()} in {clean_loc}: losing ready-to-buy visitors on mobile?",
                "primary_text": (
                    f"We audited local {clean_niche} in {clean_loc} and saw most lose inquiries before a visitor even calls. "
                    f"See how {clean_offer} turns existing traffic into booked appointments in 14 days."
                ),
                "cta": "Get Free 3-Point Audit",
            },
            {
                "channel": clean_channels[1] if len(clean_channels) > 1 else "Google Search",
                "hook": f"Fix Low Website Conversions for {clean_niche.title()}",
                "primary_text": (
                    f"Built specifically for {clean_niche} in {clean_loc}. Upgrade to {clean_offer} "
                    "without disrupting daily operations."
                ),
                "cta": "Book Strategy Call",
            },
            {
                "channel": "Retargeting",
                "hook": f"Still thinking about upgrading your {clean_niche} funnel?",
                "primary_text": (
                    f"We already spotted 3 quick conversion wins for {clean_niche} around {clean_loc}. "
                    "Grab your custom walkthrough video before your competitors do."
                ),
                "cta": "Claim Walkthrough",
            },
        ],
        "outreach_sequence": [
            {
                "day": "Day 1 · Signal Opener",
                "message": (
                    f"Hi team, I reviewed {clean_niche} in {clean_loc} and noticed a quick gap holding back inquiries. "
                    f"We help businesses add {clean_offer}. Happy to share a 60-second teardown?"
                ),
            },
            {
                "day": "Day 3 · Value Bump",
                "message": (
                    f"Quick follow-up — I put together 2 specific fixes we use for {clean_niche} in {clean_loc} "
                    "to turn mobile visitors into direct calls. Want me to send the link here?"
                ),
            },
            {
                "day": "Day 7 · Soft Close",
                "message": (
                    f"Last note from {brand} — if upgrading {clean_offer} is on your radar this month ({goal or 'more booked leads'}), "
                    "reply 'yes' and I'll send over a simple roadmap."
                ),
            },
        ],
        "from_llm": False,
    }


def generate_campaign_blueprint(
    *,
    niche: str,
    service_offer: str,
    location: str,
    channels: list[str],
    goal: str,
    company_name: str,
    use_llm: bool = True,
) -> dict[str, Any]:
    """Generate a tailored marketing strategy, ad angles, and outreach cadence."""
    fallback = _fallback_blueprint(
        niche=niche,
        service_offer=service_offer,
        location=location,
        channels=channels,
        goal=goal,
        company_name=company_name,
    )
    if not use_llm or not llm.available():
        return fallback

    prompt = (
        "You are a senior B2B growth strategist. Return ONLY valid JSON (no markdown fences) with keys:\n"
        '{"headline": str, "positioning": str, "target_audience": str, '
        '"ad_angles": [{"channel": str, "hook": str, "primary_text": str, "cta": str}], '
        '"outreach_sequence": [{"day": str, "message": str}]}\n'
        f"Agency/Freelancer: {company_name or 'Sales Saathi User'}\n"
        f"Target Niche: {niche or 'local businesses'}\n"
        f"City/Region: {location or 'India'}\n"
        f"Service Offer: {service_offer or 'website & lead conversion upgrade'}\n"
        f"Channels: {', '.join(channels or ['Meta Ads', 'Google Search', 'Cold Outreach'])}\n"
        f"Goal: {goal or 'Book qualified sales calls'}\n"
        "Include 3 concise ad_angles and 3 short outreach_sequence steps. Do not invent fake statistics."
    )
    raw = llm.complete(prompt, max_tokens=900)
    if not raw:
        return fallback
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip(), flags=re.IGNORECASE)
    try:
        parsed = json.loads(cleaned)
        if not isinstance(parsed, dict) or not parsed.get("ad_angles"):
            return fallback
        return {
            "headline": str(parsed.get("headline") or fallback["headline"]),
            "positioning": str(parsed.get("positioning") or fallback["positioning"]),
            "target_audience": str(parsed.get("target_audience") or fallback["target_audience"]),
            "channels": channels or fallback["channels"],
            "ad_angles": list(parsed.get("ad_angles") or fallback["ad_angles"])[:3],
            "outreach_sequence": list(parsed.get("outreach_sequence") or fallback["outreach_sequence"])[:3],
            "from_llm": True,
        }
    except (ValueError, TypeError):
        return fallback


def _fallback_call_script(
    *,
    name: str,
    city: str,
    website: str,
    reasons: list[str],
    service_offer: str,
    company_name: str,
    contact_name: str,
) -> dict[str, Any]:
    biz = name or "your business"
    loc = f" in {city}" if city else ""
    sender = contact_name or company_name or "our team"
    agency = company_name or "our studio"
    offer = service_offer or "a high-converting website & booking upgrade"
    top_gap = reasons[0] if reasons else ("no active website" if not website else "a few mobile conversion gaps")

    return {
        "hook_30s": (
            f"Hi, this is {sender} from {agency}. Quick 20-second call — I was reviewing local businesses{loc} "
            f"and pulled up {biz}. I noticed {top_gap.lower()}, which usually costs ready-to-book customers before they call. "
            f"We help businesses launch {offer} in under 2 weeks — worth sending a 1-page visual audit link?"
        ),
        "discovery_question": (
            f"When a new customer searches for {biz}{loc} on their phone today, where do most inquiries drop off — "
            "before calling, or during appointment/quote follow-up?"
        ),
        "objections": [
            {
                "objection": "We already have a website / agency.",
                "rebuttal": (
                    f"Totally fair — we don't ask anyone to rebuild from scratch unless needed. Our audit for {biz} "
                    f"specifically flagged {top_gap.lower()}, so even a small conversion layer can lift bookings right away."
                ),
            },
            {
                "objection": "Just send details on WhatsApp.",
                "rebuttal": (
                    f"Happy to! I'll send a custom 1-page audit link for {biz} instead of a generic brochure — "
                    "takes 30 seconds to skim. Should I follow up Thursday afternoon?"
                ),
            },
            {
                "objection": "Not in budget right now.",
                "rebuttal": (
                    "Makes complete sense. That's why we start with one focused quick win (like fixing the mobile CTA or booking leak) "
                    "so it pays for itself with 1-2 new clients first."
                ),
            },
        ],
        "cta_close": f"Let me WhatsApp/email your live 1-page audit for {biz} now, and if the gaps make sense we'll do a quick 10-minute walkthrough.",
        "from_llm": False,
    }


def generate_call_script(
    *,
    name: str,
    city: str = "",
    website: str = "",
    reasons: list[str] | None = None,
    service_offer: str = "",
    company_name: str = "",
    contact_name: str = "",
    use_llm: bool = True,
) -> dict[str, Any]:
    """Generate a tailored 30-second cold call pitch + objection cheat sheet for a prospect."""
    clean_reasons = [str(r).strip() for r in (reasons or []) if str(r).strip()]
    fallback = _fallback_call_script(
        name=name,
        city=city,
        website=website,
        reasons=clean_reasons,
        service_offer=service_offer,
        company_name=company_name,
        contact_name=contact_name,
    )
    if not use_llm or not llm.available():
        return fallback

    prompt = (
        "You are a sharp B2B sales coach. Write a concise spoken phone pitch and objection cheat sheet.\n"
        "Return ONLY valid JSON (no markdown fences) with keys:\n"
        '{"hook_30s": str, "discovery_question": str, '
        '"objections": [{"objection": str, "rebuttal": str}], "cta_close": str}\n'
        f"Caller: {contact_name or company_name or 'Sales Rep'} from {company_name or 'Agency'}\n"
        f"Service Offered: {service_offer or 'website & conversion upgrade'}\n"
        f"Prospect Business: {name} ({city or 'local'})\n"
        f"Website: {website or 'None'}\n"
        f"Detected Website Gaps: {', '.join(clean_reasons) or 'Missing conversion flow'}\n"
        "Keep hook_30s conversational (under 65 words), provide 3 realistic objections with 1-2 sentence rebuttals, "
        "and never invent fake stats."
    )
    raw = llm.complete(prompt, max_tokens=700)
    if not raw:
        return fallback
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip(), flags=re.IGNORECASE)
    try:
        parsed = json.loads(cleaned)
        if not isinstance(parsed, dict) or not parsed.get("hook_30s"):
            return fallback
        objs = parsed.get("objections")
        return {
            "hook_30s": str(parsed.get("hook_30s") or fallback["hook_30s"]),
            "discovery_question": str(parsed.get("discovery_question") or fallback["discovery_question"]),
            "objections": list(objs)[:3] if isinstance(objs, list) and objs else fallback["objections"],
            "cta_close": str(parsed.get("cta_close") or fallback["cta_close"]),
            "from_llm": True,
        }
    except (ValueError, TypeError):
        return fallback
