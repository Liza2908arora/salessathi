"""
Signal checks. Each check looks at one business's own homepage and returns a Signal
only when the evidence is clear. If we could not read the page (blocked, robots.txt,
timeout) we return nothing for that page: no evidence is not a signal.

The checks are generic. The one niche-specific check is `no_action`: the config lists
`action_keywords` (what a homepage shows when the business already offers the action
you sell, e.g. "book", "appointment" for online booking or "add to cart" for a shop).
"""
from __future__ import annotations

import datetime as dt
import re
from urllib.parse import urlparse

from bs4 import BeautifulSoup

from ..models import Business, FetchResult, Signal


def _host(url: str) -> str:
    host = urlparse(url if "://" in url else "https://" + url).netloc.lower()
    return host[4:] if host.startswith("www.") else host


def is_social_only(website: str, social_hosts: list[str]) -> bool:
    if not website.strip():
        return True
    host = _host(website)
    return any(host == h or host.endswith("." + h) for h in social_hosts)


# Older config names still work: no_booking / missing_feature are the same signal as no_action.
_ALIASES = {"no_action": ("no_action", "missing_feature", "no_booking")}


def action_label(cfg: dict) -> str:
    return cfg.get("action_label") or cfg.get("feature_label") or "the feature"


def action_keywords(cfg: dict) -> list[str]:
    return (cfg.get("action_keywords") or cfg.get("feature_keywords")
            or cfg.get("booking_keywords") or [])


def _make(cfg: dict, key: str, **fmt) -> Signal | None:
    signals = cfg.get("signals", {})
    for name in _ALIASES.get(key, (key,)):
        if name in signals:
            spec = signals[name]
            return Signal(key=name, weight=spec["weight"],
                          reason=spec["reason"].format(feature=action_label(cfg), **fmt))
    return None  # this niche does not use that signal


def observation(cfg: dict, signal: Signal, **fmt) -> str:
    return cfg["signals"][signal.key]["observation"].format(feature=action_label(cfg), **fmt)


def _has_action(soup: BeautifulSoup, text: str, keywords: list[str]) -> bool:
    parts = [text]
    for tag in soup.find_all(["a", "button", "input", "iframe", "script"]):
        parts.append(tag.get_text(" ", strip=True))
        for attr in ("href", "value", "src", "aria-label", "title"):
            if tag.get(attr):
                parts.append(str(tag.get(attr)))
    haystack = " ".join(parts).lower()
    # \b stops "book" matching inside "facebook"
    return any(re.search(r"\b" + re.escape(k.lower()), haystack) for k in keywords)


def _latest_footer_year(text: str):
    years = []
    for m in re.finditer(r"(?:©|&copy;|copyright)[^0-9]{0,40}((?:19|20)\d{2})(?:\s*[-–]\s*((?:19|20)\d{2}))?",
                         text, flags=re.IGNORECASE):
        years.append(int(m.group(2) or m.group(1)))
    return max(years) if years else None


def evaluate(business: Business, fetch: FetchResult | None, cfg: dict,
             today: dt.date | None = None) -> tuple[list[Signal], dict]:
    """Return (signals, facts). `facts` holds values used to word the opener."""
    today = today or dt.date.today()
    thresholds = cfg.get("thresholds", {})
    signals: list[Signal] = []
    facts: dict = {}

    def add(key: str, **fmt) -> None:
        sig = _make(cfg, key, **fmt)
        if sig:
            signals.append(sig)

    if is_social_only(business.website, cfg.get("social_hosts", [])):
        add("no_website")
        return signals, facts

    if fetch is None or not fetch.ok:
        return [], facts

    soup = BeautifulSoup(fetch.html, "html.parser")

    final = fetch.final_url or fetch.url
    if final.startswith("http://") or fetch.ssl_error:
        add("not_https")

    if soup.find("meta", attrs={"name": re.compile(r"^viewport$", re.I)}) is None:
        add("no_mobile_viewport")

    keywords = action_keywords(cfg)
    if keywords and not _has_action(soup, fetch.text, keywords):
        add("no_action")

    if soup.find("form") is None:
        add("no_contact_form")

    year = _latest_footer_year(fetch.text)
    if year is not None and year < today.year - thresholds.get("outdated_if_older_than_years", 2):
        facts["year"] = year
        add("outdated_footer", year=year)

    limit = thresholds.get("slow_load_seconds", 4.0)
    if fetch.load_seconds is not None and fetch.load_seconds > limit:
        facts["seconds"] = fetch.load_seconds
        add("slow_load", seconds=fetch.load_seconds)

    return signals, facts
