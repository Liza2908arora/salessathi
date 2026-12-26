"""
Run the plan's searches through Serper and turn the results into a de-duplicated list of
businesses.

  maps results   -> business name, address, phone, website (best for local businesses)
  search results -> the site's home page; directories, social pages and marketplaces are dropped
"""
from __future__ import annotations

import re
from urllib.parse import urlparse

from ..analysis.planner import Plan
from ..models import Business
from .serper import SerperClient

# Search-result hosts that are directories or platforms, not a business's own website.
AGGREGATOR_HOSTS = {
    "google.com", "bing.com", "facebook.com", "instagram.com", "linkedin.com", "twitter.com", "x.com",
    "youtube.com", "pinterest.com", "reddit.com", "quora.com", "medium.com", "wikipedia.org",
    "justdial.com", "sulekha.com", "indiamart.com", "tradeindia.com", "practo.com", "lybrate.com",
    "yelp.com", "tripadvisor.com", "zomato.com", "swiggy.com", "mapquest.com", "yellowpages.com",
    "glassdoor.com", "indeed.com", "naukri.com", "clutch.co", "goodfirms.co", "crunchbase.com",
    "amazon.in", "amazon.com", "flipkart.com", "olx.in", "quikr.com",
}


def _host(url: str) -> str:
    host = urlparse(url if "://" in url else "https://" + url).netloc.lower()
    return host[4:] if host.startswith("www.") else host


def _is_aggregator(url: str) -> bool:
    host = _host(url)
    return any(host == h or host.endswith("." + h) for h in AGGREGATOR_HOSTS)


def root_url(link: str) -> str:
    parts = urlparse(link)
    return f"{parts.scheme or 'https'}://{parts.netloc}/" if parts.netloc else ""


def dedupe_key(b: Business) -> str:
    """Same website (host + path, no query or www) or, with no website, same name + address."""
    if b.website:
        parts = urlparse(b.website if "://" in b.website else "https://" + b.website)
        host = parts.netloc.lower().removeprefix("www.")
        return f"{host}{parts.path.rstrip('/')}"
    return f"{b.name.lower()}|{b.address.lower()}"


def clean_name(title: str, link: str) -> str:
    """'Acme Dental - Home | Indore' -> 'Acme Dental'. Falls back to the domain."""
    parts = [p.strip() for p in re.split(r"\s+[-–—|:·]\s+", title or "") if p.strip()]
    generic = {"home", "welcome", "homepage", "official website", "index"}
    name = next((p for p in parts if p.lower() not in generic), "")
    if len(name) < 3:
        name = _host(link).split(".")[0].replace("-", " ").title()
    return name


def from_maps(place: dict, plan: Plan) -> Business | None:
    name = (place.get("title") or "").strip()
    if not name:
        return None
    return Business(
        name=name, city=plan.location, address=(place.get("address") or "").strip(),
        website=(place.get("website") or "").strip(), phone=(place.get("phoneNumber") or "").strip(),
        category=(place.get("category") or place.get("type") or "").strip(), source="serper_maps",
    )


def from_search(item: dict, plan: Plan) -> Business | None:
    link = item.get("link") or ""
    if not link or _is_aggregator(link):
        return None
    return Business(name=clean_name(item.get("title", ""), link), city=plan.location,
                    website=root_url(link), category=plan.niche, source="serper_search")


def discover(plan: Plan, client: SerperClient, limit: int = 30, max_pages: int = 3) -> list[Business]:
    found: dict[str, Business] = {}
    maps_reserve: list[Business] = []
    maps_cap = (limit + 1) // 2 if plan.mode == "both" else limit

    def run(fetch_page, convert, cap: int, reserve: list[Business] | None = None) -> None:
        for page in range(1, max_pages + 1):
            if len(found) >= cap:
                return
            results = fetch_page(page)
            added = 0
            for item in results:
                biz = convert(item, plan)
                if not biz:
                    continue
                key = dedupe_key(biz)
                if key in found:
                    continue
                if len(found) < cap:
                    found[key] = biz
                    added += 1
                elif reserve is not None:
                    reserve.append(biz)
            if not results or (added == 0 and not reserve):   # empty page, or paging returned only repeats
                return
            if len(found) >= cap:
                return

    for query in plan.queries:
        if plan.mode in ("maps", "both"):
            run(lambda p, q=query: client.maps(q, page=p), from_maps, maps_cap, maps_reserve)
        if plan.mode in ("search", "both"):
            run(lambda p, q=query: client.search(q, page=p), from_search, limit)
        if len(found) >= limit:
            break

    for biz in maps_reserve:
        if len(found) >= limit:
            break
        found.setdefault(dedupe_key(biz), biz)

    return list(found.values())[:limit]
