import types as py_types

import pytest

from leadsignal.analysis import llm

genai = pytest.importorskip("google.genai")


def test_available_requires_gemini_or_google_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)
    assert not llm.available()

    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    assert llm.available()

    monkeypatch.delenv("GEMINI_API_KEY")
    monkeypatch.setenv("GOOGLE_API_KEY", "test-google-key")
    assert llm.available()


def test_complete_calls_gemini_and_uses_model_env(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.setenv("LEADSIGNAL_MODEL", "gemini-3.5-flash-lite")
    captured = {}

    class FakeModels:
        def generate_content(self, *, model, contents, config):
            captured["model"] = model
            captured["contents"] = contents
            captured["max_output_tokens"] = config.max_output_tokens
            return py_types.SimpleNamespace(text="  Hello from Gemini  ")

    class FakeClient:
        def __init__(self, *, api_key):
            captured["api_key"] = api_key
            self.models = FakeModels()

    monkeypatch.setattr(genai, "Client", FakeClient)

    result = llm.complete("Say hi", max_tokens=123)
    assert result == "Hello from Gemini"
    assert captured == {
        "api_key": "test-gemini-key",
        "model": "gemini-3.5-flash-lite",
        "contents": "Say hi",
        "max_output_tokens": 123,
    }


def test_complete_returns_none_on_error_or_empty_text(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")

    class ErrorModels:
        def generate_content(self, **kw):
            raise RuntimeError("429 quota exceeded")

    monkeypatch.setattr(genai, "Client", lambda **kw: py_types.SimpleNamespace(models=ErrorModels()))
    assert llm.complete("hi") is None

    class EmptyModels:
        def generate_content(self, **kw):
            return py_types.SimpleNamespace(text="   ")

    monkeypatch.setattr(genai, "Client", lambda **kw: py_types.SimpleNamespace(models=EmptyModels()))
    assert llm.complete("hi") is None


def test_complete_falls_back_to_next_free_model_on_503(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.delenv("LEADSIGNAL_MODEL", raising=False)
    tried = []

    class FallbackModels:
        def generate_content(self, *, model, contents, config):
            tried.append(model)
            if len(tried) == 1:
                raise RuntimeError("503 UNAVAILABLE")
            return py_types.SimpleNamespace(text="Fallback reply")

    monkeypatch.setattr(genai, "Client", lambda **kw: py_types.SimpleNamespace(models=FallbackModels()))
    assert llm.complete("hi") == "Fallback reply"
    assert len(tried) == 2 and tried[0] == "gemini-3.1-flash-lite"
