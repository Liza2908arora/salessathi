"""Authentication, company/freelancer enrollment, and profile management endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response

from ..deps import (
    clear_session_cookie,
    get_optional_account,
    get_store,
    require_account,
    set_session_cookie,
)
from ..events import HUB
from ..schemas import (
    DeleteAccountRequest,
    LoginRequest,
    PasswordChangeRequest,
    ProfileUpdateRequest,
    RegisterRequest,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.get("/me")
def me(account: dict | None = Depends(get_optional_account)):
    return {"account": account}


@router.post("/register", status_code=201)
def register(payload: RegisterRequest, response: Response, store=Depends(get_store)):
    try:
        acct = store.create_account(**payload.model_dump())
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    token = store.create_session(acct["id"])
    set_session_cookie(response, token)
    return {"account": acct}


@router.post("/login")
def login(payload: LoginRequest, response: Response, store=Depends(get_store)):
    acct = store.authenticate(payload.email, payload.password)
    if not acct:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = store.create_session(acct["id"])
    set_session_cookie(response, token)
    return {"account": acct}


@router.post("/logout")
def logout(response: Response, ls_session: str | None = Cookie(default=None), store=Depends(get_store)):
    store.delete_session(ls_session)
    clear_session_cookie(response)
    return {"ok": True}


@router.post("/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        updated = store.update_profile(account["id"], **payload.model_dump(exclude_none=True))
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    HUB.publish(account["id"], "workspace_changed", {"action": "profile_updated"})
    return {"account": updated}


@router.post("/password")
def change_password(
    payload: PasswordChangeRequest,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    try:
        store.change_password(account["id"], payload.current_password, payload.new_password)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    return {"ok": True}


@router.delete("/account")
def delete_account(
    payload: DeleteAccountRequest,
    response: Response,
    account: dict = Depends(require_account),
    store=Depends(get_store),
):
    if not store.delete_account(account["id"], payload.password):
        raise HTTPException(status_code=400, detail="Password is incorrect.")
    clear_session_cookie(response)
    return {"ok": True}
