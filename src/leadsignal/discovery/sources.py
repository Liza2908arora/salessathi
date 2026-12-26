"""
CSV in and out. Use it to re-run a saved search without spending Serper credits again,
or to start from a list you prepared yourself (from a source whose terms allow it).
Business-level fields only. Do not add personal data.
"""
from __future__ import annotations

import csv

from ..models import Business

FIELDS = ["name", "city", "address", "website", "phone", "email", "category", "source"]


def load_csv(path: str) -> list[Business]:
    """Columns (any order, case-insensitive): name, city, address, website, phone, email, category, source."""
    businesses: list[Business] = []
    with open(path, newline="", encoding="utf-8-sig") as handle:
        for row in csv.DictReader(handle):
            row = {(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
            if not row.get("name"):
                continue
            businesses.append(Business(
                name=row["name"], city=row.get("city", ""), address=row.get("address", ""),
                website=row.get("website", ""), phone=row.get("phone", ""),
                email=row.get("email", ""), category=row.get("category", ""),
                source=row.get("source", "csv"),
            ))
    return businesses


def save_csv(businesses: list[Business], path: str) -> None:
    with open(path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=FIELDS)
        writer.writeheader()
        for b in businesses:
            writer.writerow({f: getattr(b, f) for f in FIELDS})
