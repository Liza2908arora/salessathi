"""Health and system status endpoints."""
from __future__ import annotations

import os

from fastapi import APIRouter, Depends

from ...analysis import llm
from ..deps import MAX_LIMIT, get_store
from ..schemas import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health(store=Depends(get_store)):
    return HealthResponse(
        serper_key=bool(os.environ.get("SERPER_API_KEY")),
        llm=llm.available(),
        max_limit=MAX_LIMIT,
        accounts=store.account_count(),
        database=store.backend,
    )
