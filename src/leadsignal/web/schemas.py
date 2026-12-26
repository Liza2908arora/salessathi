"""Pydantic request and response schemas for the Leadsignal REST API."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    serper_key: bool
    llm: bool
    max_limit: int
    accounts: int
    database: str


class RegisterRequest(BaseModel):
    account_type: Literal["company", "freelancer", "enterprise"] = "company"
    company_name: str
    contact_name: str = ""
    email: str
    password: str
    specialty: str = ""
    service_offer: str = ""
    action_keywords: str = ""
    action_label: str = ""
    default_city: str = ""
    country: str = "in"


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    account_type: str | None = None
    company_name: str | None = None
    contact_name: str | None = None
    specialty: str | None = None
    service_offer: str | None = None
    action_keywords: str | None = None
    action_label: str | None = None
    default_city: str | None = None
    country: str | None = None
    company_size: str | None = None
    industry: str | None = None
    company_website: str | None = None
    job_title: str | None = None
    phone: str | None = None
    target_industries: str | None = None
    target_company_size: str | None = None
    monthly_lead_goal: int | None = None
    outreach_tone: str | None = None


class OnboardingStepRequest(ProfileUpdateRequest):
    step: int | None = Field(default=None, ge=1, le=4)
    completed: bool | None = None


class TeamMemberInviteRequest(BaseModel):
    name: str = ""
    email: str
    role: Literal["admin", "manager", "member", "viewer"] = "member"


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str


class DeleteAccountRequest(BaseModel):
    password: str


class PlanRequest(BaseModel):
    prompt: str = ""
    location: str = ""
    service: str = ""
    action_label: str = ""
    action_keywords: str | list[str] = ""
    mode: str = ""
    limit: int | str | None = 20
    top: int | str | None = 10
    country: str = "in"
    no_llm: bool = False


class SaveProjectRequest(BaseModel):
    job_id: str = ""
    name: str = ""
    city: str = ""
    website: str = ""
    phone: str = ""
    email: str = ""
    score: int = 0
    reasons: list[str] = Field(default_factory=list)
    opener: str = ""


class UpdateProjectRequest(BaseModel):
    status: str | None = None
    notes: str | None = None


class NotificationChannelRequest(BaseModel):
    name: str
    channel_type: Literal["slack", "discord", "webhook"] = "slack"
    target_url: str
    secret: str = ""
    events: list[str] = Field(default_factory=lambda: ["run.completed", "lead.won"])


class NotificationChannelUpdateRequest(BaseModel):
    enabled: bool | None = None
    events: list[str] | None = None


class SendReportRequest(BaseModel):
    title: str = ""
    niche: str = ""
    location: str = ""
    channel_ids: list[str] = Field(default_factory=list)
    leads: list[dict] = Field(default_factory=list)


class PlanSelectRequest(BaseModel):
    plan_tier: Literal["starter", "growth", "agency"]


class BlueprintPreviewRequest(BaseModel):
    niche: str = ""
    service_offer: str = ""
    location: str = ""
    channels: list[str] = Field(default_factory=lambda: ["Meta Ads", "Google Search", "Cold Outreach"])
    goal: str = ""
    use_llm: bool = True


class CampaignOrderRequest(BaseModel):
    package_id: Literal["strategy_sprint", "ads_launch", "managed_growth", "voice_pitch"]
    target_niche: str = ""
    target_location: str = ""
    monthly_ad_budget: str = ""
    channels: list[str] = Field(default_factory=lambda: ["Meta Ads", "Google Search", "Cold Outreach"])
    goal: str = ""
    notes: str = ""


class CallScriptRequest(BaseModel):
    name: str
    city: str = ""
    website: str = ""
    reasons: list[str] = Field(default_factory=list)
    service_offer: str = ""
    use_llm: bool = True


class CheckoutRequest(BaseModel):
    item_type: Literal["plan", "addon"]
    item_id: str
    billing_cycle: Literal["monthly", "annual"] = "monthly"
    provider: Literal["razorpay", "stripe"]
    target_niche: str = ""
    target_location: str = ""
    monthly_ad_budget: str = ""
    channels: list[str] = Field(default_factory=lambda: ["Meta Ads", "Google Search", "Cold Outreach"])
    goal: str = ""
    notes: str = ""


class RazorpayVerifyRequest(BaseModel):
    transaction_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class StripeVerifyRequest(BaseModel):
    session_id: str


class CampaignOrderUpdateRequest(BaseModel):
    status: Literal["requested", "in_progress", "delivered", "cancelled"] | None = None
    notes: str | None = None


class CreateAuditRequest(BaseModel):
    project_id: str = ""
    name: str
    city: str = ""
    website: str = ""
    phone: str = ""
    email: str = ""
    score: int = 0
    reasons: list[str] = Field(default_factory=list)
    opener: str = ""
    custom_headline: str = ""
    custom_note: str = ""
