"""Saved client projects pipeline and CSV export endpoints."""
from __future__ import annotations

import csv
import io

from fastapi import APIRouter, Depends, HTTPException, Response

from ..deps import get_store, require_account
from ..events import HUB
from ..integrations import dispatch_event
from ..schemas import SaveProjectRequest, UpdateProjectRequest

router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.get("")
def list_projects(account: dict = Depends(require_account), store=Depends(get_store)):
    return {
        "projects": store.list_projects(account["id"]),
        "runs": store.list_runs(account["id"]),
    }


def _csv_safe(value) -> str:
    text = str(value or "")
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


@router.get("/csv")
def export_projects_csv(account: dict = Depends(require_account), store=Depends(get_store)):
    projects = store.list_projects(account["id"])
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Business", "City", "Status", "Score", "Website", "Phone", "Email", "Why Now", "Opener", "Notes", "Saved At"])
    for p in projects:
        writer.writerow([
            _csv_safe(p["name"]), _csv_safe(p["city"]), _csv_safe(p["status"]),
            p["score"], _csv_safe(p["website"]), _csv_safe(p["phone"]), _csv_safe(p["email"]),
            _csv_safe("; ".join(p["reasons"])), _csv_safe(p["opener"]),
            _csv_safe(p["notes"]), p["created_at"],
        ])
    return Response(
        content=buf.getvalue().encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="saved_projects.csv"',
            "Cache-Control": "no-store",
        },
    )


@router.post("", status_code=201)
def save_project(payload: SaveProjectRequest, account: dict = Depends(require_account), store=Depends(get_store)):
    try:
        proj = store.save_project(account["id"], payload.model_dump(), job_id=payload.job_id)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    HUB.publish(account["id"], "projects_changed", {"action": "saved", "project_id": proj["id"]})
    dispatch_event(
        store,
        account,
        "lead.saved",
        {
            "title": f"Saved lead: {proj['name']}",
            "summary": f"{proj['name']} saved to pipeline with Score {proj['score']}.",
            "leads": [proj],
        },
    )
    return {"project": proj}


def _update_project_impl(project_id: str, payload: UpdateProjectRequest, account: dict, store):
    try:
        proj = store.update_project(account["id"], project_id, status=payload.status, notes=payload.notes)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    if not proj:
        raise HTTPException(status_code=404, detail="project not found")
    HUB.publish(account["id"], "projects_changed", {"action": "updated", "project_id": project_id})
    if payload.status in ("won", "replied"):
        dispatch_event(
            store,
            account,
            f"lead.{payload.status}",
            {
                "title": f"Lead marked {payload.status.upper()}: {proj['name']}",
                "summary": f"{proj['name']} moved to {payload.status}.",
                "leads": [proj],
            },
        )
    return {"project": proj}


@router.post("/{project_id}")
@router.patch("/{project_id}")
def update_project(
    project_id: str,
    payload: UpdateProjectRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    return _update_project_impl(project_id, payload, account, store)


@router.delete("/{project_id}")
def delete_project(project_id: str, account: dict = Depends(require_account), store=Depends(get_store)):
    if not store.delete_project(account["id"], project_id):
        raise HTTPException(status_code=404, detail="project not found")
    HUB.publish(account["id"], "projects_changed", {"action": "deleted", "project_id": project_id})
    return {"ok": True}
