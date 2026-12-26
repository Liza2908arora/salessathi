"""
Polite page fetcher.

Order of work for each business website:
  1. Check robots.txt for our user agent. If it disallows the page, skip it.
  2. Wait if we hit the same host recently.
  3. Fetch with plain HTTP (fast). If the page is nearly empty (JavaScript-rendered)
     and the browser fallback is enabled, load it in headless Chrome instead.
  4. If a site blocks us (403/429) we record that and move on. We do not try to evade it.
"""
from __future__ import annotations

import logging
import threading
import time
from typing import Optional
from urllib import robotparser
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup

from ..models import FetchResult

logger = logging.getLogger("leadsignal")

DEFAULT_UA = "LeadSignalBot/0.1 (business website check; contact: set-your-email@example.com)"


def normalize_url(url: str) -> str:
    url = (url or "").strip()
    if not url:
        return ""
    if "://" not in url:
        url = "https://" + url
    return url


class Fetcher:
    def __init__(
        self,
        user_agent: str = DEFAULT_UA,
        delay_seconds: float = 2.0,
        timeout: float = 6.0,
        respect_robots: bool = True,
        use_browser_fallback: bool = False,
        proxy_address: Optional[str] = None,
        stealth: bool = False,
    ):
        self.user_agent = user_agent
        self.delay_seconds = delay_seconds
        self.timeout = timeout
        self.respect_robots = respect_robots
        self.use_browser_fallback = use_browser_fallback
        self.proxy_address = proxy_address
        self.stealth = stealth
        self._robots: dict[str, Optional[robotparser.RobotFileParser]] = {}
        self._last_hit: dict[str, float] = {}
        self._host_locks: dict[str, threading.Lock] = {}
        self._meta_lock = threading.Lock()
        self._robots_lock = threading.Lock()
        self._browser_lock = threading.Lock()
        self._browser = None
        self._local = threading.local()
        self._sessions: list[requests.Session] = []

    def _get_session(self) -> requests.Session:
        sess = getattr(self._local, "session", None)
        if sess is None:
            sess = requests.Session()
            sess.headers.update({"User-Agent": self.user_agent})
            if self.proxy_address:
                sess.proxies.update({"http": self.proxy_address, "https": self.proxy_address})
            self._local.session = sess
            with self._meta_lock:
                self._sessions.append(sess)
        return sess

    def _host_lock(self, host: str) -> threading.Lock:
        with self._meta_lock:
            lock = self._host_locks.get(host)
            if lock is None:
                lock = threading.Lock()
                self._host_locks[host] = lock
            return lock

    # -- robots.txt -----------------------------------------------------
    def _robots_for(self, url: str) -> Optional[robotparser.RobotFileParser]:
        parts = urlparse(url)
        origin = f"{parts.scheme}://{parts.netloc}"
        with self._robots_lock:
            if origin in self._robots:
                return self._robots[origin]
        parser: Optional[robotparser.RobotFileParser] = None
        try:
            robots_timeout = (min(self.timeout, 2.0), min(self.timeout, 3.0))
            resp = self._get_session().get(origin + "/robots.txt", timeout=robots_timeout)
            if resp.status_code == 200:
                parser = robotparser.RobotFileParser()
                parser.parse(resp.text.splitlines())
            # 4xx means "no robots rules", so parser stays None (allowed)
        except requests.RequestException:
            parser = None
        with self._robots_lock:
            self._robots.setdefault(origin, parser)
            return self._robots[origin]

    def allowed(self, url: str) -> bool:
        if not self.respect_robots:
            return True
        parser = self._robots_for(url)
        return True if parser is None else parser.can_fetch(self.user_agent, url)

    def _wait_turn(self, url: str) -> None:
        host = urlparse(url).netloc
        with self._host_lock(host):
            last = self._last_hit.get(host)
            if last is not None and self.delay_seconds > 0:
                gap = time.monotonic() - last
                if gap < self.delay_seconds:
                    time.sleep(self.delay_seconds - gap)
            self._last_hit[host] = time.monotonic()

    # -- fetching -------------------------------------------------------
    def fetch(self, url: str) -> FetchResult:
        url = normalize_url(url)
        if not url:
            return FetchResult(url="", ok=False, skipped_reason="no website")

        if not self.allowed(url):
            return FetchResult(url=url, ok=False, skipped_reason="robots.txt disallows")

        self._wait_turn(url)
        started = time.monotonic()
        ssl_error = False
        req_timeout = (min(self.timeout, 3.0), self.timeout)
        sess = self._get_session()
        try:
            try:
                resp = sess.get(url, timeout=req_timeout, allow_redirects=True)
            except requests.exceptions.SSLError:
                ssl_error = True  # broken certificate: still read the page, but remember it
                resp = sess.get(url, timeout=req_timeout, allow_redirects=True, verify=False)
        except requests.RequestException as err:
            return FetchResult(url=url, ok=False, method="requests", error=str(err)[:300])

        elapsed = time.monotonic() - started
        if resp.status_code in (403, 429):
            return FetchResult(url=url, ok=False, status=resp.status_code, method="requests",
                               skipped_reason=f"site blocked the request ({resp.status_code})")
        if resp.status_code >= 400:
            return FetchResult(url=url, ok=False, status=resp.status_code, method="requests",
                               error=f"HTTP {resp.status_code}")

        html = resp.text[:1_000_000]
        soup = BeautifulSoup(html, "html.parser")
        text = soup.get_text(" ", strip=True)
        result = FetchResult(
            url=url, ok=True, status=resp.status_code, final_url=resp.url, html=html,
            text=text, title=(soup.title.string.strip() if soup.title and soup.title.string else ""),
            load_seconds=elapsed, method="requests", ssl_error=ssl_error,
        )

        if self.use_browser_fallback and len(text.split()) < 40:
            rendered = self._browser_fetch(url)
            if rendered and rendered.ok:
                rendered.ssl_error = ssl_error
                return rendered
        return result

    def _browser_fetch(self, url: str) -> Optional[FetchResult]:
        with self._browser_lock:
            if not self.use_browser_fallback:
                return None
            try:
                if self._browser is None:
                    from .browser import BrowserFetcher
                    self._browser = BrowserFetcher(
                        user_agent=self.user_agent, proxy_address=self.proxy_address,
                        stealth=self.stealth,
                    )
                return self._browser.fetch(url)
            except Exception as err:  # noqa: BLE001
                logger.warning("Browser fallback unavailable: %s", err)
                self.use_browser_fallback = False
                return None

    def close(self) -> None:
        if self._browser is not None:
            self._browser.close()
        with self._meta_lock:
            sessions = list(self._sessions)
            self._sessions.clear()
        for sess in sessions:
            try:
                sess.close()
            except Exception:  # noqa: BLE001
                pass

    def __enter__(self) -> "Fetcher":
        return self

    def __exit__(self, *exc) -> None:
        self.close()
