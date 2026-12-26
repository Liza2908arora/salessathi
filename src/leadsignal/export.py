"""Write the weekly list as a CSV (for sheets) and a standalone HTML page (to send or print)."""
from __future__ import annotations

import csv
import datetime as dt
import html
import os

from .models import Lead

CSV_FIELDS = ["rank", "business", "city", "score", "why_now", "suggested_opener",
              "website", "phone", "email", "source"]


def write_csv(leads: list[Lead], path: str) -> None:
    with open(path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=CSV_FIELDS)
        writer.writeheader()
        for i, lead in enumerate(leads, 1):
            b = lead.business
            writer.writerow({
                "rank": i, "business": b.name, "city": b.city, "score": lead.score,
                "why_now": "; ".join(lead.reasons), "suggested_opener": lead.opener,
                "website": b.website, "phone": b.phone, "email": b.email, "source": b.source,
            })


def write_html(leads: list[Lead], path: str, title: str, stats: dict,
               today: dt.date | None = None) -> None:
    today = today or dt.date.today()
    esc = html.escape
    cards = []
    for i, lead in enumerate(leads, 1):
        b = lead.business
        reasons = "".join(f"<li>{esc(r)}</li>" for r in lead.reasons)
        contact = " · ".join(esc(x) for x in (b.phone, b.email) if x) or "No public contact in source"
        site = f'<a href="{esc(b.website)}">{esc(b.website)}</a>' if b.website else "No website listed"
        cards.append(f"""
<article>
  <h2><span class="n">{i}</span> {esc(b.name)}{(' · ' + esc(b.city)) if b.city else ''}</h2>
  <p class="meta">{site} · {contact}</p>
  <h3>Why now</h3><ul>{reasons}</ul>
  <h3>Suggested opener</h3><p class="opener">{esc(lead.opener)}</p>
</article>""")
    body = "\n".join(cards) or "<p>No leads met the minimum score this week.</p>"
    page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<style>
:root{{--bg:#f6f7fb;--card:#fff;--tx:#1b1f2a;--mut:#667085;--ac:#0f766e;--bd:#e4e7ec}}
@media (prefers-color-scheme:dark){{:root{{--bg:#0f1220;--card:#181c2e;--tx:#e8eaf3;--mut:#9aa1b5;--ac:#5eead4;--bd:#2a2f47}}}}
body{{margin:0;background:var(--bg);color:var(--tx);font-family:system-ui,sans-serif;line-height:1.5}}
main{{max-width:760px;margin:0 auto;padding:24px 16px}}
h1{{font-size:24px;margin:0 0 4px}} .sub{{color:var(--mut);margin:0 0 20px}}
article{{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:16px 18px;margin:14px 0}}
h2{{font-size:18px;margin:0}} h3{{font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:var(--ac);margin:12px 0 4px}}
.n{{display:inline-block;background:var(--ac);color:#fff;border-radius:99px;min-width:26px;text-align:center;margin-right:6px}}
.meta{{color:var(--mut);font-size:14px;margin:4px 0}} ul{{margin:4px 0;padding-left:20px}}
.opener{{background:var(--bg);border-radius:8px;padding:10px 12px;margin:4px 0}}
a{{color:var(--ac)}} footer{{color:var(--mut);font-size:13px;margin-top:20px}}
</style></head><body><main>
<h1>{esc(title)}</h1>
<p class="sub">Week of {today.isoformat()} · {stats.get('listed', 0)} leads from {stats.get('total', 0)} businesses checked</p>
{body}
<footer>Signals come from each business's own public homepage. Drafts are suggestions: review before sending.</footer>
</main></body></html>"""
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(page)


def write_all(leads: list[Lead], out_dir: str, title: str, stats: dict) -> dict:
    os.makedirs(out_dir, exist_ok=True)
    stamp = dt.date.today().isoformat()
    csv_path = os.path.join(out_dir, f"weekly_leads_{stamp}.csv")
    html_path = os.path.join(out_dir, f"weekly_leads_{stamp}.html")
    write_csv(leads, csv_path)
    write_html(leads, html_path, title, stats)
    return {"csv": csv_path, "html": html_path}
