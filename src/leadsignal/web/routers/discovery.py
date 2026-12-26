"""Planning, discovery job execution, downloads, and saved search history endpoints."""
from __future__ import annotations

import json
import logging
import os
import threading
import traceback
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from ... import export, pipeline
from ...analysis import llm, planner
from ...discovery import discover, serper
from ...scraping.fetch import DEFAULT_UA, Fetcher
from ..deps import JOBS, LOCK, MAX_LIMIT, get_optional_account, get_store, require_account
from ..events import HUB
from ..growth import get_plan
from ..integrations import dispatch_event
from ..schemas import PlanRequest

router = APIRouter(prefix="/api", tags=["discovery"])


def _csv_list(value) -> list[str]:
    if isinstance(value, list):
        return [str(v).strip() for v in value if str(v).strip()]
    return [v.strip() for v in str(value or "").split(",") if v.strip()]


def _int(value, default: int, low: int, high: int) -> int:
    try:
        return max(low, min(high, int(value)))
    except (TypeError, ValueError):
        return default


def make_plan(params: dict):
    prompt = str(params.get("prompt", "")).strip()
    if not prompt:
        raise ValueError("Type what you want to find, e.g. 'film studios in Mumbai'.")
    return planner.plan_from_prompt(
        prompt,
        location=str(params.get("location", "")).strip(),
        service=str(params.get("service", "")).strip(),
        action_label=str(params.get("action_label", "")).strip(),
        action_keywords=_csv_list(params.get("action_keywords")),
        mode=str(params.get("mode", "")).strip(),
        use_llm=llm.available() and not params.get("no_llm"),
    )


def plan_dict(plan) -> dict:
    return {
        "niche": plan.niche,
        "location": plan.location,
        "service": plan.service,
        "action_label": plan.action_label,
        "action_keywords": plan.action_keywords,
        "queries": plan.queries,
        "mode": plan.mode,
        "from_llm": plan.from_llm,
    }


def lead_dict(rank: int, lead) -> dict:
    b = lead.business
    return {
        "rank": rank,
        "name": b.name,
        "city": b.city,
        "score": lead.score,
        "website": b.website,
        "phone": b.phone,
        "email": b.email,
        "reasons": lead.reasons,
        "opener": lead.opener,
    }


def _update(job: dict, **fields) -> None:
    with LOCK:
        job.update(fields)
        acct_id = job.get("account_id")
        stage = job.get("stage")
        payload = {
            "job_id": job.get("id"),
            "stage": stage,
            "message": job.get("message") or "",
            "done": int(job.get("done") or 0),
            "total": int(job.get("total") or 0),
            "found": int(job.get("found") or 0),
        }
    if acct_id:
        event_kind = "job_done" if stage in ("done", "error") else "job_progress"
        HUB.publish(acct_id, event_kind, payload)


def run_job(job: dict, params: dict, out_root: str, delay: float = 2.0,
            store=None, account: dict | None = None) -> None:
    try:
        _update(job, stage="planning", message="Understanding your prompt")
        plan = make_plan(params)
        _update(job, plan=plan_dict(plan))
        cfg = planner.build_config(plan)

        _update(job, stage="searching", message="Searching Google through Serper")
        limit = _int(params.get("limit"), 20, 1, MAX_LIMIT)
        client = serper.SerperClient(country=str(params.get("country") or "in"))
        businesses = discover.discover(plan, client, limit=limit)
        _update(job, serper_requests=client.calls, found=len(businesses))
        if not businesses:
            raise ValueError("No businesses found. Try a different or more specific search.")

        def progress(done, total, name):
            _update(
                job,
                stage="checking",
                message=f"Checking websites ({done}/{total}): {name}",
                done=done,
                total=total,
            )

        def draft_progress(done, total, name):
            _update(
                job,
                stage="drafting",
                message=f"Drafting personalized pitches ({done}/{total}): {name}",
                done=done,
                total=total,
            )

        use_llm = llm.available() and not params.get("no_llm")
        sender = ""
        tone = "friendly"
        if account:
            sender = account.get("company_name") or account.get("contact_name") or ""
            tone = account.get("outreach_tone") or "friendly"
        out_dir = os.path.join(out_root, job["id"])
        os.makedirs(out_dir, exist_ok=True)
        with Fetcher(user_agent=os.environ.get("LEADSIGNAL_UA", DEFAULT_UA), delay_seconds=delay) as fetcher:
            leads, stats = pipeline.run(
                businesses,
                cfg,
                fetcher,
                top_n=_int(params.get("top"), 10, 1, MAX_LIMIT),
                use_llm=use_llm,
                on_progress=progress,
                on_draft_progress=draft_progress,
                sender=sender,
                tone=tone,
            )
        _update(job, stage="exporting", message="Writing files")
        title = f"Weekly leads: {plan.niche}" + (
            f" in {plan.location}" if plan.location and plan.location.lower() not in plan.niche.lower() else ""
        )
        paths = export.write_all(leads, out_dir, title, stats)
        lead_rows = [lead_dict(i, l) for i, l in enumerate(leads, 1)]
        if store and account:
            store.record_run(
                account["id"],
                job["id"],
                plan.prompt,
                plan.niche,
                plan.location,
                len(leads),
                serper_requests=client.calls,
                plan=plan_dict(plan),
                stats=stats,
                leads=lead_rows,
            )
        _update(job, stage="done", message="Done", stats=stats, files=paths, leads=lead_rows)
        if store and account:
            dispatch_event(
                store,
                account,
                "run.completed",
                {
                    "title": title,
                    "summary": f"Checked {len(businesses)} businesses · Listed {len(lead_rows)} leads.",
                    "leads": lead_rows[:5],
                    "job_id": job["id"],
                },
            )
    except Exception as err:  # shown to the user, never silent
        logging.getLogger("leadsignal").debug(traceback.format_exc())
        _update(job, stage="error", message=str(err) or err.__class__.__name__)


def public_job(job: dict) -> dict:
    with LOCK:
        data = {k: v for k, v in job.items() if k != "files"}
        data["has_files"] = "files" in job
        return json.loads(json.dumps(data))


@router.post("/plan")
def preview_plan(payload: PlanRequest):
    try:
        return plan_dict(make_plan(payload.model_dump()))
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err


def _prune_jobs(max_jobs: int = 200) -> None:
    with LOCK:
        if len(JOBS) <= max_jobs:
            return
        finished = [jid for jid, j in JOBS.items() if j.get("stage") in ("done", "error")]
        for jid in finished[: max(0, len(JOBS) - max_jobs)]:
            JOBS.pop(jid, None)


@router.post("/run")
def start_run(
    payload: PlanRequest,
    request: Request,
    account: dict | None = Depends(get_optional_account),
    store=Depends(get_store),
):
    if not os.environ.get("SERPER_API_KEY"):
        raise HTTPException(status_code=400, detail="SERPER_API_KEY is not set. Add it to your .env file and restart.")
    if not payload.prompt.strip():
        raise HTTPException(status_code=400, detail="Type what you want to find first.")
    if account:
        plan = get_plan(account.get("plan_tier"))
        used = store.monthly_credits_used(account["id"])
        limit = int(plan["monthly_credits"])
        if used >= limit:
            raise HTTPException(
                status_code=402,
                detail=f"Monthly lead credit limit reached ({used}/{limit} on {plan['name']}). Upgrade your plan in Growth & Ads Hub to continue.",
            )
    _prune_jobs()
    job = {
        "id": uuid.uuid4().hex[:10],
        "stage": "queued",
        "message": "Starting",
        "prompt": payload.prompt.strip(),
        "account_id": account["id"] if account else None,
    }
    JOBS[job["id"]] = job
    if account:
        HUB.publish(account["id"], "job_progress", {"job_id": job["id"], "stage": "queued", "message": "Starting"})
    threading.Thread(
        target=run_job,
        args=(job, payload.model_dump(), request.app.state.out_root, request.app.state.delay, store, account),
        daemon=True,
    ).start()
    return {"id": job["id"]}


@router.get("/jobs/{job_id}")
def get_job(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="unknown job")
    return public_job(job)


@router.get("/jobs/{job_id}/{kind}")
def download_job_file(job_id: str, kind: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="unknown job")
    files = job.get("files") or {}
    if kind not in ("csv", "html") or kind not in files:
        raise HTTPException(status_code=404, detail="not found")
    body = Path(files[kind]).read_bytes()
    ctype = "text/csv; charset=utf-8" if kind == "csv" else "text/html; charset=utf-8"
    return Response(
        content=body,
        media_type=ctype,
        headers={
            "Content-Disposition": f'attachment; filename="{Path(files[kind]).name}"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/runs/{run_id}")
def get_saved_run(run_id: str, account: dict = Depends(require_account), store=Depends(get_store)):
    run_data = store.get_run(account["id"], run_id)
    if not run_data:
        raise HTTPException(status_code=404, detail="run not found")
    return run_data
