"""
Serper (https://serper.dev) client: Google results through a paid API.

  maps()   -> /maps    local businesses: title, address, phoneNumber, website, category
  search() -> /search  web results: title, link, snippet

Set SERPER_API_KEY in your environment or in a .env file. Every request costs Serper
credits, so the tool counts them (client.calls) and saves what it finds to a CSV.

Written from Serper's published response fields. Request details (X-API-KEY header and
the q / gl / hl / num / page body) are from memory: run one search with your key and
check the printout before relying on it.
"""
from __future__ import annotations

import os
import time

import requests


class SerperError(RuntimeError):
    pass


class SerperClient:
    def __init__(self, api_key: str | None = None, country: str = "in", language: str = "en",
                 base_url: str | None = None, timeout: float = 20.0,
                 session: requests.Session | None = None):
        self.api_key = api_key or os.environ.get("SERPER_API_KEY", "")
        if not self.api_key:
            raise SerperError("Set SERPER_API_KEY (from https://serper.dev) in your environment or .env file.")
        self.country = country
        self.language = language
        self.base_url = (base_url or os.environ.get("SERPER_BASE_URL")
                         or "https://google.serper.dev").rstrip("/")
        self.timeout = timeout
        self.session = session or requests.Session()
        self.calls = 0

    def _post(self, endpoint: str, payload: dict) -> dict:
        resp = None
        for attempt in range(2):
            self.calls += 1
            try:
                resp = self.session.post(
                    f"{self.base_url}/{endpoint}",
                    headers={"X-API-KEY": self.api_key, "Content-Type": "application/json"},
                    json=payload, timeout=self.timeout,
                )
            except requests.RequestException as err:
                if attempt == 0:
                    time.sleep(1.5)
                    continue
                raise SerperError(f"Could not reach Serper: {err}") from err
            if resp.status_code in (429, 500, 502, 503, 504) and attempt == 0:
                time.sleep(1.5)
                continue
            break
        assert resp is not None
        if resp.status_code in (401, 403):
            raise SerperError(f"Serper rejected the API key (HTTP {resp.status_code}). Check SERPER_API_KEY.")
        if resp.status_code >= 400:
            raise SerperError(f"Serper error HTTP {resp.status_code}: {resp.text[:200]}")
        return resp.json()

    def maps(self, query: str, page: int = 1) -> list[dict]:
        data = self._post("maps", {"q": query, "gl": self.country, "hl": self.language, "page": page})
        return data.get("places", []) or []

    def search(self, query: str, page: int = 1, num: int = 10) -> list[dict]:
        data = self._post("search", {"q": query, "gl": self.country, "hl": self.language,
                                     "num": num, "page": page})
        return data.get("organic", []) or []
