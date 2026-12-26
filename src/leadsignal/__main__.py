"""
Command line.

  uv run leadsignal "dental clinics in Indore, I build websites with online booking"
  uv run leadsignal "interior designers in Pune" --service "a portfolio website" --action-keywords portfolio,gallery
  uv run leadsignal --input out/discovered.csv --niche config/clinics.yaml      # no Serper credits used
"""
from __future__ import annotations

import argparse
import logging
import os
import sys

from dotenv import load_dotenv

from . import export, pipeline
from .analysis import llm, planner
from .discovery import discover, serper, sources
from .scraping.fetch import DEFAULT_UA, Fetcher


def _csv_list(value: str | None) -> list[str]:
    return [v.strip() for v in value.split(",") if v.strip()] if value else []


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="leadsignal", description="Prompt in, weekly lead list out")
    p.add_argument("prompt", nargs="?", help="What to find, e.g. 'dental clinics in Indore, I build websites with online booking'")
    p.add_argument("--input", help="Skip searching: CSV of businesses (e.g. out/discovered.csv)")
    p.add_argument("--niche", help="Use a ready-made niche YAML (see config/clinics.yaml) instead of generating one")
    p.add_argument("--location", default="", help="City or region (overrides what is found in the prompt)")
    p.add_argument("--service", default="", help="What you sell, e.g. 'a website with online booking'")
    p.add_argument("--action-label", default="", help="Name of the feature to look for, e.g. 'online booking'")
    p.add_argument("--action-keywords", default="", help="Comma list of words a homepage with that feature shows, e.g. book,appointment")
    p.add_argument("--mode", default="", choices=["", "maps", "search", "both"],
                   help="maps = local businesses, search = online companies, both (default)")
    p.add_argument("--limit", type=int, default=30, help="How many businesses to find and check")
    p.add_argument("--top", type=int, default=10, help="How many leads in the weekly list")
    p.add_argument("--country", default="in", help="Serper country code for results (default in)")
    p.add_argument("--plan-only", action="store_true", help="Show the plan and stop (uses no Serper credits)")
    p.add_argument("--out", default="out", help="Output folder")
    p.add_argument("--delay", type=float, default=2.0, help="Seconds between requests to the same site")
    p.add_argument("--user-agent", default=os.environ.get("LEADSIGNAL_UA", DEFAULT_UA),
                   help="Identify yourself with a contact address (or set LEADSIGNAL_UA)")
    p.add_argument("--no-llm", action="store_true", help="Do not use the Gemini API even if a key is set")
    p.add_argument("--browser-fallback", action="store_true",
                   help="Use headless Chrome for JavaScript-rendered pages (uv sync --extra browser)")
    p.add_argument("--stealth", action="store_true", help="Apply selenium-stealth to the browser (off by default)")
    p.add_argument("--proxy", default=None, help="Optional proxy address")
    p.add_argument("-v", "--verbose", action="store_true")
    return p


def main(argv=None) -> int:
    load_dotenv()
    parser = build_parser()
    args = parser.parse_args(argv)
    if not args.prompt and not args.input:
        parser.error("give a prompt, or --input with a CSV")
    if args.prompt and args.input:
        parser.error("use either a prompt or --input, not both")

    logging.basicConfig(level=logging.INFO if args.verbose else logging.WARNING,
                        format="%(levelname)s %(message)s")
    if "set-your-email@example.com" in args.user_agent:
        print("Note: set --user-agent (or LEADSIGNAL_UA) to include your real contact email.", file=sys.stderr)

    use_llm = llm.available() and not args.no_llm

    # 1. Plan
    if args.prompt:
        plan = planner.plan_from_prompt(
            args.prompt, location=args.location, service=args.service, action_label=args.action_label,
            action_keywords=_csv_list(args.action_keywords), mode=args.mode, use_llm=use_llm)
        print(f"Plan ({'LLM' if plan.from_llm else 'your flags, no LLM'}):")
        print(f"  find:      {plan.niche}" + (f" in {plan.location}" if plan.location and plan.location.lower() not in plan.niche.lower() else ""))
        print(f"  you sell:  {plan.service or '(not set)'}")
        print(f"  check for: {', '.join(plan.action_keywords) or '(no feature check)'}")
        print(f"  searches:  {plan.queries} via {plan.mode}")
        if args.plan_only:
            return 0
        if not plan.service and not plan.from_llm and not args.niche:
            print("  tip: add --service and --action-keywords, or set GEMINI_API_KEY, for a sharper list.",
                  file=sys.stderr)
    else:
        plan = planner.Plan(prompt="", niche="businesses", location=args.location, service=args.service,
                            action_label=args.action_label,
                            action_keywords=_csv_list(args.action_keywords))
    cfg = pipeline.load_config(args.niche) if args.niche else planner.build_config(plan)

    # 2. Find businesses
    os.makedirs(args.out, exist_ok=True)
    if args.input:
        businesses = sources.load_csv(args.input)
    else:
        try:
            client = serper.SerperClient(country=args.country)
            businesses = discover.discover(plan, client, limit=args.limit)
        except serper.SerperError as err:
            print(f"Serper: {err}", file=sys.stderr)
            return 1
        saved = os.path.join(args.out, "discovered.csv")
        sources.save_csv(businesses, saved)
        print(f"Found {len(businesses)} businesses ({client.calls} Serper requests). Saved: {saved}")
    if not businesses:
        print("No businesses found.", file=sys.stderr)
        return 1

    # 3. Check, score, draft, export
    with Fetcher(user_agent=args.user_agent, delay_seconds=args.delay,
                 use_browser_fallback=args.browser_fallback, proxy_address=args.proxy,
                 stealth=args.stealth) as fetcher:
        leads, stats = pipeline.run(businesses, cfg, fetcher, top_n=args.top, use_llm=use_llm)

    title = f"Weekly leads: {plan.niche or cfg.get('niche', 'businesses')}"
    if plan.location and plan.location.lower() not in title.lower():
        title += f" in {plan.location}"
    paths = export.write_all(leads, args.out, title, stats)

    print(f"Checked {stats['total']} businesses -> {stats['listed']} leads listed")
    for key in ("checked", "no_website", "skipped", "unreachable"):
        if stats.get(key):
            print(f"  {key}: {stats[key]}")
    print(f"CSV:  {paths['csv']}\nHTML: {paths['html']}")
    return 0


def cli() -> None:
    sys.exit(main())


if __name__ == "__main__":
    cli()
