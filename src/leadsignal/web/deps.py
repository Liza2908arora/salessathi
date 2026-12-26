"""Shared state, store access, and auth dependencies for FastAPI routers."""
from __future__ import annotations

import os
import threading
from typing import Any

from fastapi import Cookie, Depends, HTTPException, Request, Response

COOKIE_NAME = "ls_session"
MAX_LIMIT = 50
JOBS: dict[str, dict[str, Any]] = {}
LOCK = threading.Lock()


def _cookie_security() -> tuple[bool, str]:
    secure = os.environ.get("COOKIE_SECURE", "").strip().lower() in ("1", "true", "yes")
    return (True, "none") if secure else (False, "lax")


def get_store(request: Request):
    return request.app.state.store


def get_optional_account(
    request: Request,
    ls_session: str | None = Cookie(default=None),
) -> dict | None:
    return request.app.state.store.get_account_by_session(ls_session)


def require_account(account: dict | None = Depends(get_optional_account)) -> dict:
    if not account:
        raise HTTPException(status_code=401, detail="Please enroll or sign in first.")
    return account


def set_session_cookie(response: Response, token: str) -> None:
    secure, samesite = _cookie_security()
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=secure,
        samesite=samesite,
        max_age=60 * 60 * 24 * 14,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    secure, samesite = _cookie_security()
    response.delete_cookie(key=COOKIE_NAME, path="/", secure=secure, samesite=samesite)
