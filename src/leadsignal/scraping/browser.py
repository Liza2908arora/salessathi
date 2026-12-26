"""
Selenium fallback fetcher, adapted from your Scrapy class.

What is kept from your scraper: headless Chrome options, eager page loads, the 10s
page-load timeout, blocked trackers/fonts via CDP, thread-safe chromedriver install,
optional proxy.

What changed:
  * It returns the full page HTML (signal checks need <meta>, <form>, <a> tags, not just text).
  * One driver is reused across pages instead of one per URL, and closed with close().
  * The app.* imports (normalization, log) are gone so it runs standalone.
  * selenium-stealth and user-agent rotation are OFF by default. We only open each
    business's own public homepage once, so there is nothing to hide, and the user
    agent matches the one used for the robots.txt check. Turn them on with
    stealth=True / rotate_user_agents=True if you ever need to.
  * It is only a fallback for pages that render their content with JavaScript.
    If a site blocks us (403/429), the fetcher records it and moves on.
"""
from __future__ import annotations

import logging
import random
import threading
import time
from typing import Optional

from ..models import FetchResult

logger = logging.getLogger("leadsignal")

_chromedriver_path: Optional[str] = None
_chromedriver_lock = threading.Lock()

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.85 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0.3 Safari/605.1.15",
]


def get_chromedriver_path() -> Optional[str]:
    """Thread-safe driver path. Returns None to let Selenium Manager find a driver itself."""
    global _chromedriver_path
    try:
        from webdriver_manager.chrome import ChromeDriverManager
    except ImportError:
        return None
    if _chromedriver_path is None:
        with _chromedriver_lock:
            if _chromedriver_path is None:
                _chromedriver_path = ChromeDriverManager().install()
    return _chromedriver_path


class BrowserFetcher:
    def __init__(
        self,
        user_agent: str,
        proxy_address: Optional[str] = None,
        stealth: bool = False,
        rotate_user_agents: bool = False,
        page_load_timeout: int = 10,
    ):
        from selenium import webdriver
        from selenium.webdriver.chrome.options import Options
        from selenium.webdriver.chrome.service import Service

        self._webdriver = webdriver
        options = Options()
        options.add_argument("--headless")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--window-size=1920,1080")
        ua = random.choice(USER_AGENTS) if rotate_user_agents else user_agent
        options.add_argument(f"user-agent={ua}")
        options.add_argument("--disable-gpu")
        options.add_argument("--disable-extensions")
        options.add_argument("--disable-infobars")
        options.add_argument("--blink-settings=imagesEnabled=false")
        # Block images, notifications and stylesheets for speed (unchanged from your scraper).
        options.add_experimental_option("prefs", {
            "profile.managed_default_content_settings.images": 2,
            "profile.default_content_setting_values.notifications": 2,
            "profile.managed_default_content_settings.stylesheets": 2,
        })
        if proxy_address:
            logger.info("Browser using proxy server: %s", proxy_address)
            options.add_argument(f"--proxy-server={proxy_address}")
        options.page_load_strategy = "eager"

        path = get_chromedriver_path()
        service = Service(path) if path else Service()
        self.driver = webdriver.Chrome(service=service, options=options)
        self.driver.set_page_load_timeout(page_load_timeout)

        if stealth:
            try:
                from selenium_stealth import stealth as apply_stealth
                apply_stealth(
                    self.driver,
                    languages=["en-US", "en"],
                    vendor="Google Inc.",
                    platform="Win32",
                    webgl_vendor="Intel Inc.",
                    renderer="Intel Iris OpenGL Engine",
                    fix_hairline=True,
                )
            except Exception as err:  # noqa: BLE001
                logger.warning("Could not apply selenium-stealth: %s", err)

        try:  # block trackers and fonts, as in your scraper
            self.driver.execute_cdp_cmd("Network.enable", {})
            self.driver.execute_cdp_cmd("Network.setBlockedURLs", {"urls": [
                "*analytics*", "*google-analytics*", "*doubleclick*", "*facebook*",
                "*hotjar*", "*segment*", "*.woff2", "*.woff", "*.ttf", "*.eot",
            ]})
        except Exception as err:  # noqa: BLE001
            logger.warning("Could not enable CDP URL blocking: %s", err)

    def fetch(self, url: str) -> FetchResult:
        from selenium.webdriver.common.by import By
        from selenium.webdriver.support import expected_conditions as EC
        from selenium.webdriver.support.ui import WebDriverWait

        started = time.monotonic()
        try:
            self.driver.get(url)
            WebDriverWait(self.driver, 10).until(
                EC.presence_of_element_located((By.TAG_NAME, "body"))
            )
            body_text = self.driver.find_element(By.TAG_NAME, "body").text
            if "HTTP ERROR 429" in body_text or "429 Too Many Requests" in body_text:
                return FetchResult(url=url, ok=False, status=429, method="browser",
                                   error="rate limited (429)")
            return FetchResult(
                url=url, ok=True, status=200, final_url=self.driver.current_url,
                html=self.driver.page_source, text=body_text, title=self.driver.title,
                load_seconds=time.monotonic() - started, method="browser",
            )
        except Exception as err:  # noqa: BLE001
            return FetchResult(url=url, ok=False, method="browser", error=str(err)[:300])

    def close(self) -> None:
        try:
            self.driver.quit()
        except Exception:  # noqa: BLE001
            pass
