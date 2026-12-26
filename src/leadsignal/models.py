"""Plain data containers shared across the pipeline."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional


@dataclass
class Business:
    """One business from a permitted source. Business-level data only."""
    name: str
    city: str = ""
    address: str = ""
    website: str = ""
    phone: str = ""          # public business phone, as given by the source
    email: str = ""          # public business email, as given by the source
    source: str = ""         # where this record came from
    category: str = ""


@dataclass
class FetchResult:
    url: str
    ok: bool
    status: Optional[int] = None
    final_url: str = ""
    html: str = ""
    text: str = ""
    title: str = ""
    load_seconds: Optional[float] = None
    method: str = ""         # "requests" or "browser"
    skipped_reason: str = ""  # e.g. "robots.txt disallows", "no website"
    error: str = ""
    ssl_error: bool = False   # certificate was invalid when we connected


@dataclass
class Signal:
    key: str
    weight: int
    reason: str              # human-readable, shown to the agency


@dataclass
class Lead:
    business: Business
    fetch: Optional[FetchResult] = None
    signals: list[Signal] = field(default_factory=list)
    score: int = 0
    opener: str = ""
    note: str = ""           # why a business could not be checked, if it could not
    facts: dict = field(default_factory=dict)  # values used to word the opener

    @property
    def reasons(self) -> list[str]:
        return [s.reason for s in sorted(self.signals, key=lambda s: -s.weight)]
