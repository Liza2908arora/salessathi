"""Turn signals into a ranked list."""
from __future__ import annotations

from ..models import Lead


def score(lead: Lead) -> int:
    lead.score = sum(s.weight for s in lead.signals)
    return lead.score


def rank(leads: list[Lead], min_score: int = 1, top_n: int | None = None) -> list[Lead]:
    for lead in leads:
        score(lead)
    kept = [l for l in leads if l.score >= min_score]
    kept.sort(key=lambda l: (-l.score, l.business.name.lower()))
    return kept[:top_n] if top_n else kept
