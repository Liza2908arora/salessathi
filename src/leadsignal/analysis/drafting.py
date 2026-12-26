"""
Opening-message drafts.

The default drafter is a template that uses only facts the checks actually found, so
it cannot invent anything. The optional LLM drafter gets the same facts and is rejected
(falling back to the template) if it adds numbers that were not in them.
Read every draft before it is sent.
"""
from __future__ import annotations

import re

from . import llm
from ..models import Lead
from .signals import observation


def _observations(lead: Lead, cfg: dict, limit: int = 2) -> list[str]:
    ordered = sorted(lead.signals, key=lambda s: -s.weight)[:limit]
    return [observation(cfg, s, **lead.facts) for s in ordered]


def template_opener(lead: Lead, cfg: dict) -> str:
    obs = _observations(lead, cfg)
    if not obs:
        return ""
    where = f" in {lead.business.city}" if lead.business.city else ""
    noticed = obs[0] if len(obs) == 1 else f"{obs[0]}, and {obs[1]}"
    pitch = (cfg.get("service_pitched") or "").strip()
    middle = f" Many are now adding {pitch}." if pitch else ""
    return (
        f"Hi {lead.business.name} team, I was looking at businesses{where} and noticed that "
        f"{noticed}.{middle} Happy to share a quick idea if that would be useful?"
    )


TONE_STYLES = {
    "friendly": "friendly",
    "consultative": "consultative, insight-led",
    "executive": "concise, executive-level",
}


def llm_opener(lead: Lead, cfg: dict, sender: str = "", tone: str = "friendly") -> str | None:
    """Returns None when the LLM is unavailable or its text fails the fact check."""
    facts = _observations(lead, cfg, limit=3)
    if not facts:
        return None
    service = (cfg.get("service_pitched") or "").strip()
    from_part = f" from {sender.strip()}" if sender.strip() else ""
    offer = f"someone{from_part} who offers {service}" if service else f"someone{from_part} who helps businesses improve their website"
    style = TONE_STYLES.get((tone or "").strip().lower(), "friendly")
    prompt = (
        f"Write a {style} first message (max 60 words, no greeting like 'Dear', no emojis) as {offer} "
        f"to the business '{lead.business.name}'. Use ONLY these observations, and do not add any other "
        "detail, number, claim or promise:\n- " + "\n- ".join(facts) +
        "\nEnd with a soft question. Output only the message."
    )
    text = llm.complete(prompt, max_tokens=800)
    if not text:
        return None
    allowed_digits = set(re.findall(r"\d+", " ".join(facts) + " " + lead.business.name + " " + sender))
    if set(re.findall(r"\d+", text)) - allowed_digits:
        return None  # invented a number: fall back to the template
    return text


def draft(lead: Lead, cfg: dict, use_llm: bool = False, sender: str = "", tone: str = "friendly") -> str:
    if use_llm:
        text = llm_opener(lead, cfg, sender=sender, tone=tone)
        if text:
            return text
    return template_opener(lead, cfg)
