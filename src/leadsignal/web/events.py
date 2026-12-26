"""In-process real-time pub/sub hub for Server-Sent Events (SSE) dashboard updates."""
from __future__ import annotations

import asyncio
import threading
from datetime import datetime, timezone
from typing import Any


class RealtimeHub:
    """Thread-safe per-account broadcast hub bridging sync worker threads and async SSE streams."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._subs: dict[str, set[tuple[asyncio.AbstractEventLoop, asyncio.Queue]]] = {}

    def subscribe(self, account_id: str) -> tuple[asyncio.AbstractEventLoop, asyncio.Queue]:
        loop = asyncio.get_running_loop()
        queue: asyncio.Queue = asyncio.Queue(maxsize=64)
        sub = (loop, queue)
        with self._lock:
            self._subs.setdefault(account_id, set()).add(sub)
        return sub

    def unsubscribe(self, account_id: str, sub: tuple[asyncio.AbstractEventLoop, asyncio.Queue]) -> None:
        with self._lock:
            bucket = self._subs.get(account_id)
            if not bucket:
                return
            bucket.discard(sub)
            if not bucket:
                self._subs.pop(account_id, None)

    def subscriber_count(self, account_id: str | None = None) -> int:
        with self._lock:
            if account_id is not None:
                return len(self._subs.get(account_id, ()))
            return sum(len(b) for b in self._subs.values())

    def publish(self, account_id: str | None, event: str, data: dict[str, Any] | None = None) -> None:
        if not account_id:
            return
        with self._lock:
            subs = list(self._subs.get(account_id, ()))
        if not subs:
            return
        payload = {
            "kind": event,
            "data": data or {},
            "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        stale: list[tuple[asyncio.AbstractEventLoop, asyncio.Queue]] = []
        for loop, queue in subs:
            if loop.is_closed():
                stale.append((loop, queue))
                continue

            def _enqueue(q: asyncio.Queue = queue, msg: dict = payload) -> None:
                if q.full():
                    try:
                        q.get_nowait()
                    except asyncio.QueueEmpty:
                        pass
                try:
                    q.put_nowait(msg)
                except asyncio.QueueFull:
                    pass

            try:
                loop.call_soon_threadsafe(_enqueue)
            except RuntimeError:
                stale.append((loop, queue))
        if stale:
            with self._lock:
                bucket = self._subs.get(account_id)
                if bucket:
                    for item in stale:
                        bucket.discard(item)


HUB = RealtimeHub()


def active_jobs_for_account(jobs: dict[str, dict[str, Any]], lock: threading.Lock, account_id: str) -> list[dict]:
    with lock:
        active = []
        for j in jobs.values():
            if j.get("account_id") != account_id:
                continue
            if j.get("stage") in ("done", "error"):
                continue
            active.append(
                {
                    "id": j.get("id"),
                    "stage": j.get("stage") or "queued",
                    "message": j.get("message") or "Starting",
                    "done": int(j.get("done") or 0),
                    "total": int(j.get("total") or 0),
                    "found": int(j.get("found") or 0),
                    "prompt": j.get("prompt") or "",
                }
            )
        return active
