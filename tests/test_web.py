import json
import threading
import time

import pytest
import requests

from leadsignal.analysis import llm
from leadsignal.web import app as web


@pytest.fixture
def app(monkeypatch, fake_serper, tmp_path):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DB_HOST", raising=False)
    monkeypatch.delenv("DB_NAME", raising=False)
    monkeypatch.setenv("SERPER_API_KEY", "test-key")
    monkeypatch.setenv("SERPER_BASE_URL", fake_serper.base_url)
    monkeypatch.setenv("LEADSIGNAL_UA", "LeadSignalBot/0.2 (test; contact: me@example.com)")
    monkeypatch.setattr(llm, "available", lambda: False)
    server = web.make_server(0, str(tmp_path / "web"), delay=0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_address[1]}"
    server.shutdown()


def wait_done(base, job_id):
    for _ in range(100):
        job = requests.get(f"{base}/api/jobs/{job_id}").json()
        if job["stage"] in ("done", "error"):
            return job
        time.sleep(0.1)
    raise AssertionError("job did not finish")


BODY = {"prompt": "dental clinics in Indore", "location": "Indore", "service": "a website with online booking",
        "action_label": "online booking", "action_keywords": "book,appointment", "limit": 30, "top": 10}


def test_page_and_health(app):
    page = requests.get(app + "/")
    assert page.status_code == 200 and "Sales Saathi — Find your next client" in page.text
    health = requests.get(app + "/api/health").json()
    assert health["serper_key"] is True and health["max_limit"] == 50
    assert "test-key" not in json.dumps(health)


def test_plan_preview_is_free(app, fake_serper):
    plan = requests.post(app + "/api/plan", json=BODY).json()
    assert plan["queries"] == ["dental clinics in Indore"] and plan["action_keywords"] == ["book", "appointment"]
    assert fake_serper.calls == []


def test_empty_prompt_is_rejected(app):
    assert requests.post(app + "/api/plan", json={"prompt": " "}).status_code == 400
    assert requests.post(app + "/api/run", json={"prompt": ""}).status_code == 400


def test_run_end_to_end_and_downloads(app):
    job_id = requests.post(app + "/api/run", json=BODY).json()["id"]
    job = wait_done(app, job_id)
    assert job["stage"] == "done" and job["stats"]["listed"] == 5
    assert [l["name"] for l in job["leads"]][:2] == ["Old Clinic", "Search Result Clinic"]
    assert "No online booking found" in job["leads"][0]["reasons"][0]
    assert job["leads"][0]["opener"].startswith("Hi Old Clinic team")
    csv = requests.get(f"{app}/api/jobs/{job_id}/csv")
    assert csv.status_code == 200 and "Old Clinic" in csv.text and "attachment" in csv.headers["Content-Disposition"]
    html = requests.get(f"{app}/api/jobs/{job_id}/html")
    assert html.status_code == 200 and "Suggested opener" in html.text


def test_limit_is_capped(app, fake_serper):
    from leadsignal.web import app as w
    assert w._int(9999, 20, 1, w.MAX_LIMIT) == 50 and w._int("x", 20, 1, 50) == 20


def test_missing_serper_key_is_a_clear_error(app, monkeypatch):
    monkeypatch.delenv("SERPER_API_KEY")
    r = requests.post(app + "/api/run", json=BODY)
    assert r.status_code == 400 and "SERPER_API_KEY" in r.json()["error"]


def test_wrong_serper_key_shows_error_in_job(app, monkeypatch):
    monkeypatch.setenv("SERPER_API_KEY", "wrong")
    job = wait_done(app, requests.post(app + "/api/run", json=BODY).json()["id"])
    assert job["stage"] == "error" and "rejected the API key" in job["message"]


def test_other_hosts_are_refused(app):
    r = requests.get(app + "/api/health", headers={"Host": "evil.example.com"})
    assert r.status_code == 403
    r = requests.post(app + "/api/run", json=BODY, headers={"Host": "evil.example.com"})
    assert r.status_code == 403


def test_unknown_job_and_file(app):
    assert requests.get(app + "/api/jobs/nope").status_code == 404
