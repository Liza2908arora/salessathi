"""
Local FastAPI web application for Sales Saathi.

  uv run leadsignal-web            # http://127.0.0.1:8000 (Swagger docs at /docs)
"""
from __future__ import annotations

import argparse
import logging
import os
import socket
from pathlib import Path

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from .deps import MAX_LIMIT
from .routers import (
    audits,
    auth,
    dashboard,
    discovery,
    growth,
    health,
    integrations,
    onboarding,
    payments,
    projects,
)
from .routers.discovery import _int  # noqa: F401 - re-exported for tests/callers
from .store import create_store

STATIC_DIR = Path(__file__).parent / "static"
DIST_DIR = Path(__file__).parent / "dist"
SPA_ROUTES = {
    "/", "/index.html", "/landing", "/login", "/register", "/onboarding", "/dashboard",
    "/finder", "/pipeline", "/growth", "/history", "/settings",
    "/terms", "/privacy", "/refund",
}


def _frontend_index() -> Path:
    dist_index = DIST_DIR / "index.html"
    return dist_index if dist_index.exists() else STATIC_DIR / "index.html"


class _LocalOnlyMiddleware:
    """Pure ASGI host guard and security header injector (avoids BaseHTTPMiddleware Content-Length issues)."""

    _SECURITY_HEADERS = [
        (b"x-content-type-options", b"nosniff"),
        (b"x-frame-options", b"DENY"),
        (b"referrer-policy", b"strict-origin-when-cross-origin"),
    ]

    def __init__(self, app) -> None:
        self.app = app
        self._public = os.environ.get("LEADSIGNAL_PUBLIC_MODE", "").strip().lower() in ("1", "true", "yes")
        extra = [h.strip().lower() for h in os.environ.get("LEADSIGNAL_ALLOWED_HOSTS", "").split(",") if h.strip()]
        if "*" in extra:
            self._public = True
        self._allowed = {"127.0.0.1", "localhost", "[::1]", "testserver", *extra}

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        headers = dict(scope.get("headers") or [])
        raw_host = headers.get(b"host", b"").decode("latin1")
        host = raw_host.split(":")[0].lower()
        if not self._public and host not in self._allowed:
            resp = JSONResponse({"error": "local use only"}, status_code=403)
            await resp(scope, receive, send)
            return

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                msg_headers = list(message.get("headers") or [])
                existing = {k.lower() for k, _ in msg_headers}
                for key, val in self._SECURITY_HEADERS:
                    if key not in existing:
                        msg_headers.append((key, val))
                message = {**message, "headers": msg_headers}
            await send(message)

        await self.app(scope, receive, send_with_headers)


def create_app(out_root: str = "out/web", delay: float = 2.0) -> FastAPI:
    app = FastAPI(
        title="Sales Saathi API",
        version="0.2.0",
        description="REST API for business discovery, website signal audits, and client pipeline tracking.",
    )
    app.state.out_root = out_root
    app.state.delay = delay
    app.state.store = create_store(out_root)

    cors_origins = ["http://127.0.0.1:5173", "http://localhost:5173"]
    frontend_url = (os.environ.get("FRONTEND_URL") or "").strip().rstrip("/")
    if frontend_url and frontend_url not in cors_origins:
        cors_origins.append(frontend_url)
    for extra_origin in os.environ.get("CORS_ORIGINS", "").split(","):
        cleaned = extra_origin.strip().rstrip("/")
        if cleaned and cleaned not in cors_origins:
            cors_origins.append(cleaned)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(_LocalOnlyMiddleware)

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(_request: Request, exc: StarletteHTTPException):
        msg = exc.detail if isinstance(exc.detail, str) else "Request failed"
        return JSONResponse({"error": msg, "detail": exc.detail}, status_code=exc.status_code)

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_request: Request, exc: RequestValidationError):
        return JSONResponse({"error": "Invalid request payload", "detail": exc.errors()}, status_code=400)

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception):
        logging.getLogger("leadsignal.web").exception("Unhandled server exception: %s", exc)
        return JSONResponse({"error": "Internal server error"}, status_code=500)

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(onboarding.router)
    app.include_router(integrations.router)
    app.include_router(dashboard.router)
    app.include_router(discovery.router)
    app.include_router(growth.router)
    app.include_router(payments.router)
    app.include_router(audits.router)
    app.include_router(projects.router)

    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/favicon.ico", include_in_schema=False)
    def favicon():
        return Response(status_code=204)

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa_fallback(full_path: str):
        req_path = "/" + full_path.lstrip("/")
        if req_path in SPA_ROUTES or req_path.startswith("/audit/"):
            return FileResponse(_frontend_index(), media_type="text/html; charset=utf-8",
                                headers={"Cache-Control": "no-store"})
        candidate = (DIST_DIR / full_path).resolve()
        if full_path and DIST_DIR.exists() and candidate.is_file() and DIST_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
        return JSONResponse({"error": "not found"}, status_code=404)

    return app


class _UvicornServerWrapper:
    """Thread-friendly server handle matching make_server() contract for tests & CLI."""

    def __init__(self, app: FastAPI, port: int) -> None:
        self.app = app
        self.store = app.state.store
        self.out_root = app.state.out_root
        self.delay = app.state.delay
        self._sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self._sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self._sock.bind(("127.0.0.1", port))
        self._sock.listen(128)
        self.server_address = self._sock.getsockname()
        config = uvicorn.Config(app, host="127.0.0.1", port=self.server_address[1], log_level="warning")
        self._server = uvicorn.Server(config)
        self._server.install_signal_handlers = lambda: None

    def serve_forever(self) -> None:
        try:
            self._server.run(sockets=[self._sock])
        finally:
            try:
                self._sock.close()
            except OSError:
                pass

    def shutdown(self) -> None:
        self._server.should_exit = True


def make_server(port: int = 8000, out_root: str = "out/web", delay: float = 2.0) -> _UvicornServerWrapper:
    return _UvicornServerWrapper(create_app(out_root=out_root, delay=delay), port=port)


def cli() -> None:
    load_dotenv()
    parser = argparse.ArgumentParser(prog="leadsignal-web", description="Run the Sales Saathi FastAPI web app locally")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    parser.add_argument("--out", default="out/web")
    parser.add_argument("--delay", type=float, default=2.0, help="Seconds between requests to the same site")
    args = parser.parse_args()
    app = create_app(out_root=args.out, delay=args.delay)
    print(f"Sales Saathi is running at http://{args.host}:{args.port}  (Swagger docs: http://{args.host}:{args.port}/docs)")
    print(f"Database: {app.state.store.backend}")
    if not os.environ.get("SERPER_API_KEY"):
        print("Note: SERPER_API_KEY is not set. Add it to .env, then restart.")
    uvicorn.run(app, host=args.host, port=args.port, log_level="warning")


if __name__ == "__main__":
    cli()
