"""Glue: businesses in, ranked leads out."""
from __future__ import annotations

import logging
import threading
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed

import yaml

from .analysis import drafting, scoring, signals
from .models import Business, Lead
from .scraping.fetch import Fetcher

logger = logging.getLogger("leadsignal")


def load_config(path: str) -> dict:
    with open(path, encoding="utf-8") as handle:
        return yaml.safe_load(handle)


def _check_one(business: Business, cfg: dict, fetcher: Fetcher) -> tuple[Lead, str]:
    lead = Lead(business=business)
    if signals.is_social_only(business.website, cfg.get("social_hosts", [])):
        status_key = "no_website"
    else:
        lead.fetch = fetcher.fetch(business.website)
        if lead.fetch.skipped_reason:
            lead.note = lead.fetch.skipped_reason
            status_key = "skipped"
        elif not lead.fetch.ok:
            lead.note = lead.fetch.error or "could not load"
            status_key = "unreachable"
        else:
            status_key = "checked"
    lead.signals, lead.facts = signals.evaluate(business, lead.fetch, cfg)
    logger.info("%s: %s", business.name, lead.note or [s.key for s in lead.signals])
    return lead, status_key


def run(
    businesses: list[Business],
    cfg: dict,
    fetcher: Fetcher,
    top_n: int | None = 10,
    use_llm: bool = False,
    on_progress=None,
    on_draft_progress=None,
    sender: str = "",
    tone: str = "friendly",
    max_workers: int = 8,
) -> tuple[list[Lead], dict]:
    total = len(businesses)
    counts: Counter = Counter()
    ordered_leads: list[Lead | None] = [None] * total
    progress_lock = threading.Lock()
    completed = 0

    if total <= 1 or max_workers <= 1:
        for idx, business in enumerate(businesses):
            lead, status_key = _check_one(business, cfg, fetcher)
            ordered_leads[idx] = lead
            counts[status_key] += 1
            if on_progress:
                on_progress(idx + 1, total, business.name)
    else:
        workers = min(max_workers, total)
        with ThreadPoolExecutor(max_workers=workers) as pool:
            future_map = {
                pool.submit(_check_one, business, cfg, fetcher): (idx, business.name)
                for idx, business in enumerate(businesses)
            }
            for fut in as_completed(future_map):
                idx, biz_name = future_map[fut]
                lead, status_key = fut.result()
                ordered_leads[idx] = lead
                counts[status_key] += 1
                with progress_lock:
                    completed += 1
                    done_now = completed
                if on_progress:
                    on_progress(done_now, total, biz_name)

    leads = [l for l in ordered_leads if l is not None]
    ranked = scoring.rank(leads, min_score=cfg.get("min_score", 1), top_n=top_n)

    draft_total = len(ranked)
    if draft_total:
        if use_llm and draft_total > 1:
            draft_done = 0
            if on_draft_progress:
                on_draft_progress(0, draft_total, ranked[0].business.name)
            with ThreadPoolExecutor(max_workers=min(6, draft_total)) as pool:
                draft_map = {
                    pool.submit(drafting.draft, lead, cfg, use_llm=True, sender=sender, tone=tone): lead
                    for lead in ranked
                }
                for fut in as_completed(draft_map):
                    lead = draft_map[fut]
                    lead.opener = fut.result()
                    draft_done += 1
                    if on_draft_progress:
                        on_draft_progress(draft_done, draft_total, lead.business.name)
        else:
            for idx, lead in enumerate(ranked, 1):
                lead.opener = drafting.draft(lead, cfg, use_llm=use_llm, sender=sender, tone=tone)
                if on_draft_progress:
                    on_draft_progress(idx, draft_total, lead.business.name)

    stats = {"total": total, "listed": len(ranked), **counts}
    return ranked, stats
