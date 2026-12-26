"""
Optional LLM access (Google Gemini API — free tier via Google AI Studio).
Everything works without it: the planner falls back to your flags and the
opener falls back to a fact-only template.

Set GEMINI_API_KEY and install the extra:  uv sync --extra llm
Model: LEADSIGNAL_MODEL (default gemini-3.1-flash-lite).
"""
from __future__ import annotations

import logging
import os
import threading

DEFAULT_MODEL = "gemini-3.1-flash-lite"
FREE_FALLBACK_MODELS = ("gemini-3.1-flash-lite", "gemini-2.5-flash-lite", "gemini-2.5-flash")
logger = logging.getLogger("leadsignal")
_BAD_MODELS: set[str] = set()
_BAD_LOCK = threading.Lock()


def _api_key() -> str | None:
    return os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or None


def available() -> bool:
    if not _api_key():
        return False
    try:
        from google import genai  # noqa: F401
    except ImportError:
        return False
    return True


def _candidate_models(model: str | None) -> list[str]:
    if model:
        return [model]
    primary = os.environ.get("LEADSIGNAL_MODEL") or DEFAULT_MODEL
    candidates = [primary, *(m for m in FREE_FALLBACK_MODELS if m != primary)]
    with _BAD_LOCK:
        filtered = [m for m in candidates if m not in _BAD_MODELS]
    return filtered or [primary]


def complete(prompt: str, max_tokens: int = 400, model: str | None = None) -> str | None:
    """Return the model's text, or None if the LLM is unavailable or all calls fail."""
    if not available():
        return None
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=_api_key())
    for model_name in _candidate_models(model):
        try:
            resp = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(max_output_tokens=max_tokens),
            )
            text = (resp.text or "").strip()
            if text:
                return text
        except Exception as err:  # noqa: BLE001
            err_msg = str(err)
            if "404" in err_msg or "NOT_FOUND" in err_msg.upper():
                with _BAD_LOCK:
                    _BAD_MODELS.add(model_name)
            logger.warning("Gemini call failed (%s): %s", model_name, err)
    return None
