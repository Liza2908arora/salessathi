import json
import threading
import time

import pytest
import requests

from leadsignal.analysis import llm
from leadsignal.web import app as web
from leadsignal.web.store import SqliteStore


@pytest.fixture
def portal_app(monkeypatch, fake_serper, tmp_path):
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


def test_enroll_login_logout_and_profile(portal_app):
    s = requests.Session()
    assert s.get(portal_app + "/api/auth/me").json() == {"account": None}
    assert s.get(portal_app + "/api/projects").status_code == 401

    bad = s.post(portal_app + "/api/auth/register", json={
        "account_type": "company", "company_name": "Acme", "email": "bad-email", "password": "123",
    })
    assert bad.status_code == 400

    r = s.post(portal_app + "/api/auth/register", json={
        "account_type": "company",
        "company_name": "PixelCraft Studio",
        "contact_name": "Aarav",
        "email": "hello@pixelcraft.in",
        "password": "secret123",
        "specialty": "Web Design & Redesign",
        "service_offer": "a modern mobile-friendly website",
        "action_keywords": "contact, portfolio",
        "default_city": "Mumbai",
        "country": "in",
    })
    assert r.status_code == 201
    acct = r.json()["account"]
    assert acct["company_name"] == "PixelCraft Studio"
    assert "password_hash" not in acct

    dup = requests.post(portal_app + "/api/auth/register", json={
        "company_name": "Other", "email": "HELLO@pixelcraft.in", "password": "secret123",
    })
    assert dup.status_code == 400

    assert s.get(portal_app + "/api/auth/me").json()["account"]["email"] == "hello@pixelcraft.in"

    upd = s.post(portal_app + "/api/auth/profile", json={
        "default_city": "Pune",
        "specialty": "Online Ordering & E-Commerce",
        "service_offer": "online ordering websites",
        "action_keywords": "order online, add to cart",
        "action_label": "online ordering",
    })
    assert upd.status_code == 200
    assert upd.json()["account"]["default_city"] == "Pune"
    assert upd.json()["account"]["specialty"] == "Online Ordering & E-Commerce"
    assert upd.json()["account"]["action_label"] == "online ordering"

    assert s.post(portal_app + "/api/auth/logout", json={}).status_code == 200
    assert s.get(portal_app + "/api/auth/me").json() == {"account": None}

    wrong = s.post(portal_app + "/api/auth/login", json={"email": "hello@pixelcraft.in", "password": "wrong"})
    assert wrong.status_code == 401

    ok = s.post(portal_app + "/api/auth/login", json={"email": "hello@pixelcraft.in", "password": "secret123"})
    assert ok.status_code == 200 and ok.json()["account"]["default_city"] == "Pune"


def test_run_records_history_and_pipeline_isolation(portal_app):
    s_a = requests.Session()
    s_b = requests.Session()

    s_a.post(portal_app + "/api/auth/register", json={
        "account_type": "company", "company_name": "Studio A",
        "email": "a@studio.test", "password": "password1",
    })
    s_b.post(portal_app + "/api/auth/register", json={
        "account_type": "freelancer", "company_name": "Freelancer B",
        "email": "b@studio.test", "password": "password2",
    })

    job_id = s_a.post(portal_app + "/api/run", json={
        "prompt": "dental clinics in Indore", "location": "Indore",
        "service": "online booking", "action_keywords": "book,appointment",
    }).json()["id"]

    job = None
    for _ in range(100):
        job = s_a.get(f"{portal_app}/api/jobs/{job_id}").json()
        if job["stage"] in ("done", "error"):
            break
        time.sleep(0.1)
    assert job and job["stage"] == "done" and job["leads"]

    lead = job["leads"][0]
    saved = s_a.post(portal_app + "/api/projects", json={**lead, "job_id": job_id})
    assert saved.status_code == 201
    proj_id = saved.json()["project"]["id"]

    upd = s_a.post(f"{portal_app}/api/projects/{proj_id}", json={"status": "contacted", "notes": "Called owner"})
    assert upd.status_code == 200
    assert upd.json()["project"]["status"] == "contacted"
    assert upd.json()["project"]["notes"] == "Called owner"

    data_a = s_a.get(portal_app + "/api/projects").json()
    assert len(data_a["projects"]) == 1
    assert len(data_a["runs"]) == 1 and data_a["runs"][0]["id"] == job_id

    # Dashboard & persisted run history + chart analytics
    dash = s_a.get(portal_app + "/api/dashboard").json()
    assert dash["runs_count"] == 1 and dash["projects_total"] == 1
    assert dash["by_status"]["contacted"] == 1
    assert len(dash["runs_series"]) == 1 and dash["runs_series"][0]["listed_count"] == len(job["leads"])
    ranged_dash = s_a.get(portal_app + "/api/dashboard?range=7d")
    assert ranged_dash.status_code == 200 and ranged_dash.json()["runs_count"] == 1
    assert s_a.get(portal_app + "/api/dashboard?range=invalid").status_code == 400
    assert len(dash["top_signals"]) >= 1 and dash["top_signals"][0]["count"] >= 1

    saved_run = s_a.get(f"{portal_app}/api/runs/{job_id}").json()
    assert saved_run["id"] == job_id and len(saved_run["leads"]) == len(job["leads"])
    assert saved_run["plan"]["niche"] == "dental clinics in Indore"

    # Export saved projects CSV
    csv_resp = s_a.get(portal_app + "/api/projects/csv")
    assert csv_resp.status_code == 200
    assert "attachment; filename=\"saved_projects.csv\"" in csv_resp.headers["Content-Disposition"]
    assert lead["name"] in csv_resp.text and "Called owner" in csv_resp.text

    # Tenant isolation: Freelancer B cannot read, update, or delete Studio A's project or run
    assert s_b.get(portal_app + "/api/projects").json()["projects"] == []
    assert s_b.get(f"{portal_app}/api/runs/{job_id}").status_code == 404
    assert s_b.post(f"{portal_app}/api/projects/{proj_id}", json={"status": "won"}).status_code == 404
    assert s_b.delete(f"{portal_app}/api/projects/{proj_id}").status_code == 404

    assert s_a.delete(f"{portal_app}/api/projects/{proj_id}").status_code == 200
    assert s_a.get(portal_app + "/api/projects").json()["projects"] == []


def test_dashboard_range_filters_runs_and_saved_projects(tmp_path):
    store = SqliteStore(tmp_path / "dashboard.db")
    account = store.create_account(
        account_type="company",
        company_name="Range Test",
        email="range@example.test",
        password="password1",
    )
    account_id = account["id"]
    store.record_run(account_id, "old-run", "old search", "", "", 1)
    store.record_run(account_id, "recent-run", "recent search", "", "", 1)
    old_project = store.save_project(account_id, {"name": "Old lead", "score": 4})
    store.save_project(account_id, {"name": "Recent lead", "score": 8})
    store.update_project(account_id, old_project["id"], status="won")
    with store._tx() as cur:
        cur.execute("UPDATE runs SET created_at = ? WHERE id = ?", ("2000-01-01T00:00:00+00:00", "old-run"))
        cur.execute(
            "UPDATE saved_projects SET created_at = ? WHERE id = ?",
            ("2000-01-01T00:00:00+00:00", old_project["id"]),
        )

    recent = store.dashboard_summary(account_id, days=30)
    all_time = store.dashboard_summary(account_id)
    assert recent["runs_count"] == 1
    assert recent["projects_total"] == 1
    assert recent["by_status"]["won"] == 0
    assert all_time["runs_count"] == 2
    assert all_time["projects_total"] == 2
    assert all_time["by_status"]["won"] == 1


def test_change_password_and_delete_account(portal_app):
    s = requests.Session()
    s.post(portal_app + "/api/auth/register", json={
        "account_type": "freelancer", "company_name": "Solo Dev",
        "email": "solo@dev.test", "password": "oldpassword",
    })

    bad = s.post(portal_app + "/api/auth/password", json={
        "current_password": "wrong", "new_password": "newpassword",
    })
    assert bad.status_code == 400

    ok = s.post(portal_app + "/api/auth/password", json={
        "current_password": "oldpassword", "new_password": "newpassword",
    })
    assert ok.status_code == 200

    s.post(portal_app + "/api/auth/logout", json={})
    assert s.post(portal_app + "/api/auth/login", json={"email": "solo@dev.test", "password": "oldpassword"}).status_code == 401
    assert s.post(portal_app + "/api/auth/login", json={"email": "solo@dev.test", "password": "newpassword"}).status_code == 200

    assert s.delete(portal_app + "/api/auth/account", json={"password": "wrong"}).status_code == 400
    assert s.delete(portal_app + "/api/auth/account", json={"password": "newpassword"}).status_code == 200
    assert s.get(portal_app + "/api/auth/me").json() == {"account": None}
    assert s.post(portal_app + "/api/auth/login", json={"email": "solo@dev.test", "password": "newpassword"}).status_code == 401


def test_portal_spa_routes_serve_html(portal_app):
    for route in ("/", "/landing", "/login", "/register", "/onboarding", "/dashboard", "/finder", "/pipeline", "/growth", "/history", "/settings", "/terms", "/privacy", "/refund"):
        resp = requests.get(portal_app + route)
        assert resp.status_code == 200
        assert "Sales Saathi" in resp.text and 'id="root"' in resp.text

    logo = requests.get(portal_app + "/brand-mark.svg")
    assert logo.status_code == 200 and "<svg" in logo.text

    docs = requests.get(portal_app + "/openapi.json")
    assert docs.status_code == 200
    spec = docs.json()
    assert "/api/auth/register" in spec["paths"]
    assert "/api/projects" in spec["paths"]
    assert "/api/run" in spec["paths"]
    assert requests.get(portal_app + "/favicon.ico").status_code == 204


def test_postgres_dsn_builder_from_env(monkeypatch):
    from leadsignal.web.store import build_postgres_dsn_from_env

    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DB_HOST", raising=False)
    monkeypatch.delenv("DB_NAME", raising=False)
    assert build_postgres_dsn_from_env() is None

    monkeypatch.setenv("DB_HOST", "localhost")
    monkeypatch.setenv("DB_PORT", "5433")
    monkeypatch.setenv("DB_NAME", "broadnet_postgres")
    monkeypatch.setenv("DB_USER", "postgres")
    monkeypatch.setenv("DB_PASSWORD", "p@ss:123")
    assert build_postgres_dsn_from_env() == "postgresql://postgres:p%40ss%3A123@localhost:5433/broadnet_postgres"

    monkeypatch.setenv("DATABASE_URL", "postgresql://custom/db")
    assert build_postgres_dsn_from_env() == "postgresql://custom/db"


def test_enterprise_onboarding_and_team_isolation(portal_app):
    # Unauthenticated access is blocked
    assert requests.get(portal_app + "/api/onboarding").status_code == 401
    assert requests.get(portal_app + "/api/onboarding/team").status_code == 401

    ent_session = requests.Session()
    r = ent_session.post(
        portal_app + "/api/auth/register",
        json={
            "account_type": "enterprise",
            "company_name": "Apex Global Solutions",
            "contact_name": "Rohan Mehta",
            "email": "rohan@apexglobal.io",
            "password": "secretpassword",
        },
    )
    assert r.status_code == 201
    acct = r.json()["account"]
    assert acct["account_type"] == "enterprise"
    assert acct["onboarding_completed"] is False
    assert acct["onboarding_step"] == 1

    # Initial onboarding state auto-seeds workspace owner as active admin
    state = ent_session.get(portal_app + "/api/onboarding").json()
    assert len(state["team"]) == 1
    owner_member = state["team"][0]
    assert owner_member["email"] == "rohan@apexglobal.io"
    assert owner_member["role"] == "admin"
    assert owner_member["status"] == "active"

    # Step 1-3 progressive onboarding save
    step_save = ent_session.post(
        portal_app + "/api/onboarding",
        json={
            "step": 3,
            "company_size": "201-500 employees",
            "industry": "SaaS / B2B Tech",
            "company_website": "https://apexglobal.io",
            "job_title": "VP Growth",
            "phone": "+91 98200 12345",
            "service_offer": "enterprise web modernization",
            "action_keywords": "book demo, schedule call",
            "action_label": "demo scheduling",
            "target_industries": "Hospitals, Clinics",
            "target_company_size": "Enterprise (200+ staff)",
            "monthly_lead_goal": 120,
            "outreach_tone": "executive",
            "default_city": "Bengaluru",
            "country": "in",
        },
    )
    assert step_save.status_code == 200
    saved_acct = step_save.json()["account"]
    assert saved_acct["onboarding_step"] == 3
    assert saved_acct["onboarding_completed"] is False
    assert saved_acct["outreach_tone"] == "executive"
    assert saved_acct["monthly_lead_goal"] == 120

    # Team invites + duplicate check + owner removal protection
    inv = ent_session.post(
        portal_app + "/api/onboarding/team",
        json={"name": "Meera Nair", "email": "meera@apexglobal.io", "role": "manager"},
    )
    assert inv.status_code == 201
    member_id = inv.json()["member"]["id"]
    assert len(inv.json()["team"]) == 2

    dup = ent_session.post(
        portal_app + "/api/onboarding/team",
        json={"name": "Meera", "email": "meera@apexglobal.io", "role": "member"},
    )
    assert dup.status_code == 400

    del_owner = ent_session.delete(portal_app + f"/api/onboarding/team/{owner_member['id']}")
    assert del_owner.status_code == 400

    # Complete onboarding at step 4
    done = ent_session.post(portal_app + "/api/onboarding", json={"step": 4, "completed": True})
    assert done.status_code == 200
    assert done.json()["account"]["onboarding_completed"] is True
    assert done.json()["account"]["onboarding_completed_at"]
    assert done.json()["checklist"]["percent"] == 100

    # Another workspace cannot access or delete Apex's team members
    other_session = requests.Session()
    assert (
        other_session.post(
            portal_app + "/api/auth/register",
            json={
                "account_type": "company",
                "company_name": "Beta Agency",
                "email": "beta@agency.in",
                "password": "secretpassword",
            },
        ).status_code
        == 201
    )
    assert other_session.delete(portal_app + f"/api/onboarding/team/{member_id}").status_code == 404
    assert len(other_session.get(portal_app + "/api/onboarding/team").json()["team"]) == 1

    # Skip onboarding marks completion cleanly for new accounts
    skipped = other_session.post(portal_app + "/api/onboarding/skip")
    assert skipped.status_code == 200
    assert skipped.json()["account"]["onboarding_completed"] is True

    # Owner can remove invited teammate
    assert ent_session.delete(portal_app + f"/api/onboarding/team/{member_id}").status_code == 200
    assert len(ent_session.get(portal_app + "/api/onboarding/team").json()["team"]) == 1


def test_realtime_dashboard_stream_and_live_snapshot(portal_app):
    assert requests.get(portal_app + "/api/dashboard/live").status_code == 401
    assert requests.get(portal_app + "/api/dashboard/stream?once=true").status_code == 401

    s = requests.Session()
    assert (
        s.post(
            portal_app + "/api/auth/register",
            json={
                "account_type": "company",
                "company_name": "LiveMetrics Studio",
                "email": "live@metrics.io",
                "password": "secretpassword",
            },
        ).status_code
        == 201
    )

    live = s.get(portal_app + "/api/dashboard/live?range=30d")
    assert live.status_code == 200
    body = live.json()
    assert body["kind"] == "live"
    assert body["summary"]["projects_total"] == 0
    assert body["active_jobs"] == []

    # Save a project and verify SSE snapshot emits updated metrics immediately
    assert s.post(portal_app + "/api/projects", json={"name": "Sunrise Bakery", "score": 8}).status_code == 201

    stream = s.get(portal_app + "/api/dashboard/stream?range=30d&once=true")
    assert stream.status_code == 200
    assert "text/event-stream" in stream.headers.get("content-type", "")
    assert "event: snapshot" in stream.text
    assert '"projects_total": 1' in stream.text


def test_slack_webhook_integrations_and_send_report(portal_app, monkeypatch):
    assert requests.get(portal_app + "/api/integrations").status_code == 401

    s = requests.Session()
    assert (
        s.post(
            portal_app + "/api/auth/register",
            json={
                "account_type": "enterprise",
                "company_name": "SignalCraft Labs",
                "email": "alerts@signalcraft.io",
                "password": "secretpassword",
            },
        ).status_code
        == 201
    )

    # Reject invalid webhook URL scheme
    bad = s.post(
        portal_app + "/api/integrations",
        json={"name": "Bad Hook", "channel_type": "slack", "target_url": "ftp://invalid.local/hook"},
    )
    assert bad.status_code == 400

    # Create Slack + signed custom webhook channel
    slack = s.post(
        portal_app + "/api/integrations",
        json={
            "name": "Founders Slack",
            "channel_type": "slack",
            "target_url": "https://hooks.slack.com/services/T000/B000/TEST",
            "events": ["run.completed", "lead.won"],
        },
    )
    assert slack.status_code == 201
    slack_id = slack.json()["channel"]["id"]

    hook = s.post(
        portal_app + "/api/integrations",
        json={
            "name": "CRM Webhook",
            "channel_type": "webhook",
            "target_url": "https://crm.example.com/hook",
            "secret": "topsecret123",
            "events": ["lead.won"],
        },
    )
    assert hook.status_code == 201
    hook_chan = hook.json()["channel"]
    assert hook_chan["has_secret"] is True
    assert "secret" not in hook_chan

    captured = []

    class _FakeResp:
        status_code = 200
        text = "ok"

    def _fake_post(url, data=None, headers=None, timeout=8):
        captured.append({"url": url, "data": data, "headers": headers or {}})
        return _FakeResp()

    monkeypatch.setattr("leadsignal.web.integrations.requests.post", _fake_post)

    # Test ping Slack channel & check Slack Block Kit payload + delivery log
    ping = s.post(portal_app + f"/api/integrations/{slack_id}/test")
    assert ping.status_code == 200
    assert ping.json()["delivery"]["status"] == "sent"
    assert len(captured) == 1
    assert "hooks.slack.com" in captured[0]["url"]
    assert b'"blocks"' in captured[0]["data"]

    # Send manual report to both enabled channels and verify HMAC signature on CRM webhook
    rep = s.post(
        portal_app + "/api/integrations/send-report",
        json={
            "title": "Mumbai Dental Leads",
            "leads": [
                {
                    "name": "Bright Smile Dental",
                    "city": "Mumbai",
                    "score": 9,
                    "website": "https://brightsmile.in",
                    "phone": "+91 98200 11223",
                    "reasons": ["No online booking found"],
                    "opener": "Quick idea for online booking.",
                }
            ],
        },
    )
    assert rep.status_code == 200
    assert rep.json()["sent"] == 2
    assert "Bright Smile Dental" in rep.json()["digest"]
    crm_calls = [c for c in captured if "crm.example.com" in c["url"]]
    assert len(crm_calls) == 1
    assert crm_calls[0]["headers"].get("X-SalesSaathi-Signature", "").startswith("sha256=")

    # Pause channel and confirm isolation against second workspace
    toggled = s.patch(portal_app + f"/api/integrations/{slack_id}", json={"enabled": False})
    assert toggled.status_code == 200
    assert toggled.json()["channel"]["enabled"] is False

    other = requests.Session()
    assert (
        other.post(
            portal_app + "/api/auth/register",
            json={
                "account_type": "company",
                "company_name": "Other Org",
                "email": "other@org.io",
                "password": "secretpassword",
            },
        ).status_code
        == 201
    )
    assert other.delete(portal_app + f"/api/integrations/{slack_id}").status_code == 404
    assert s.delete(portal_app + f"/api/integrations/{slack_id}").status_code == 200


def test_growth_plans_quotas_and_campaign_orders(portal_app):
    assert requests.get(portal_app + "/api/growth").status_code == 401

    s = requests.Session()
    reg = s.post(
        portal_app + "/api/auth/register",
        json={
            "account_type": "company",
            "company_name": "Velocity Agency",
            "email": "growth@velocity.io",
            "password": "secretpassword",
            "service_offer": "a website with online booking",
            "default_city": "Pune",
        },
    )
    assert reg.status_code == 201
    acct = reg.json()["account"]
    assert acct["plan_tier"] == "starter"

    hub = s.get(portal_app + "/api/growth")
    assert hub.status_code == 200
    body = hub.json()
    assert body["subscription"]["plan_tier"] == "starter"
    assert body["subscription"]["credits_limit"] == 250
    assert len(body["plans"]) == 3
    assert len(body["addons"]) == 4

    # Preview marketing & ad strategy blueprint
    bp = s.post(
        portal_app + "/api/growth/preview-blueprint",
        json={
            "niche": "dental clinics",
            "location": "Pune",
            "service_offer": "online booking website",
            "channels": ["Meta Ads", "Google Search"],
            "use_llm": False,
        },
    )
    assert bp.status_code == 200
    blueprint = bp.json()["blueprint"]
    assert "Dental Clinics" in blueprint["headline"]
    assert len(blueprint["ad_angles"]) == 3
    assert len(blueprint["outreach_sequence"]) == 3

    # Book an add-on campaign order & verify persistence + tenant isolation
    ord_resp = s.post(
        portal_app + "/api/growth/orders",
        json={
            "package_id": "ads_launch",
            "target_niche": "dental clinics",
            "target_location": "Pune",
            "monthly_ad_budget": "$800/mo",
            "channels": ["Meta Ads", "Google Search"],
            "goal": "Book 15 clinic calls",
        },
    )
    assert ord_resp.status_code == 201
    order = ord_resp.json()["order"]
    assert order["package_id"] == "ads_launch"
    assert order["status"] == "requested"
    assert order["deliverable"]["ad_angles"]

    other = requests.Session()
    assert (
        other.post(
            portal_app + "/api/auth/register",
            json={
                "account_type": "freelancer",
                "company_name": "Other User",
                "email": "other@velocity.io",
                "password": "secretpassword",
            },
        ).status_code
        == 201
    )
    assert other.patch(portal_app + f"/api/growth/orders/{order['id']}", json={"status": "cancelled"}).status_code == 404

    upd = s.patch(portal_app + f"/api/growth/orders/{order['id']}", json={"status": "cancelled"})
    assert upd.status_code == 200
    assert upd.json()["order"]["status"] == "cancelled"

    # Simulate exhausted starter credits and verify 402 quota guard + plan upgrade recovery
    # Insert a run record in the current month using 250 credits via direct store or multiple runs:
    # We test /api/growth/plan upgrade directly and also verify /api/run blocks when credits_used >= limit.
    plan_up = s.post(portal_app + "/api/growth/plan", json={"plan_tier": "growth"})
    assert plan_up.status_code == 200
    assert plan_up.json()["subscription"]["plan_tier"] == "growth"
    assert plan_up.json()["subscription"]["credits_limit"] == 1200


def test_monthly_credit_quota_blocks_run_until_upgrade(tmp_path, monkeypatch, fake_serper):
    from leadsignal.web import app as web

    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DB_HOST", raising=False)
    monkeypatch.delenv("DB_NAME", raising=False)
    monkeypatch.setenv("SERPER_API_KEY", "test-key")
    monkeypatch.setenv("SERPER_BASE_URL", fake_serper.base_url)
    monkeypatch.setattr(llm, "available", lambda: False)

    server = web.make_server(0, str(tmp_path / "quota_web"), delay=0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        s = requests.Session()
        acct = s.post(
            base + "/api/auth/register",
            json={
                "account_type": "freelancer",
                "company_name": "Quota Tester",
                "email": "quota@test.io",
                "password": "secretpassword",
            },
        ).json()["account"]
        server.store.record_run(acct["id"], "run-cap", "clinics", "clinics", "Pune", 250, serper_requests=10)

        blocked = s.post(base + "/api/run", json={"prompt": "dental clinics in Pune"})
        assert blocked.status_code == 402
        assert "credit limit reached" in blocked.json()["error"].lower()

        upgraded = s.post(base + "/api/growth/plan", json={"plan_tier": "growth"})
        assert upgraded.status_code == 200
        allowed = s.post(base + "/api/run", json={"prompt": "dental clinics in Pune"})
        assert allowed.status_code == 200
    finally:
        server.shutdown()


def test_shareable_agency_audit_links_and_public_views(portal_app):
    assert requests.get(portal_app + "/api/audits").status_code == 401
    assert requests.get(portal_app + "/api/public/audits/missing-token").status_code == 404

    s = requests.Session()
    reg = s.post(
        portal_app + "/api/auth/register",
        json={
            "account_type": "company",
            "company_name": "GrowthSpark Digital",
            "contact_name": "Neha Kapoor",
            "email": "neha@growthspark.in",
            "password": "secretpassword",
            "service_offer": "a mobile-first website with online booking",
        },
    )
    assert reg.status_code == 201

    created = s.post(
        portal_app + "/api/audits",
        json={
            "name": "Apex Dental Care",
            "city": "Pune",
            "website": "https://apexdental.example",
            "phone": "+91 98200 12345",
            "score": 8,
            "reasons": ["No online booking found", "Missing mobile viewport"],
            "opener": "Quick idea to help Apex Dental capture after-hours bookings.",
        },
    )
    assert created.status_code == 201
    audit = created.json()["audit"]
    token = audit["token"]
    assert audit["share_path"] == f"/audit/{token}"
    assert audit["agency"]["company_name"] == "GrowthSpark Digital"
    assert audit["views"] == 0

    # Public SPA route serves HTML for the shareable audit link
    spa = requests.get(portal_app + audit["share_path"])
    assert spa.status_code == 200 and 'id="root"' in spa.text

    # Unauthenticated prospect can view the public audit and view counter increments
    pub1 = requests.get(portal_app + f"/api/public/audits/{token}")
    assert pub1.status_code == 200
    assert pub1.json()["audit"]["views"] == 1
    assert pub1.json()["audit"]["name"] == "Apex Dental Care"
    assert "password_hash" not in str(pub1.json())

    pub2 = requests.get(portal_app + f"/api/public/audits/{token}")
    assert pub2.status_code == 200
    assert pub2.json()["audit"]["views"] == 2

    # Tenant isolation: another workspace cannot delete GrowthSpark's audit
    other = requests.Session()
    assert (
        other.post(
            portal_app + "/api/auth/register",
            json={
                "account_type": "freelancer",
                "company_name": "Other Studio",
                "email": "other@studio.in",
                "password": "secretpassword",
            },
        ).status_code
        == 201
    )
    assert other.delete(portal_app + f"/api/audits/{audit['id']}").status_code == 404
    assert len(s.get(portal_app + "/api/audits").json()["audits"]) == 1

    # Owner can revoke/delete the audit link
    assert s.delete(portal_app + f"/api/audits/{audit['id']}").status_code == 200
    assert requests.get(portal_app + f"/api/public/audits/{token}").status_code == 404


def test_call_script_voice_addon_and_payment_checkouts(tmp_path, monkeypatch):
    import hashlib
    import hmac as hmac_lib
    from http.server import BaseHTTPRequestHandler, HTTPServer
    from leadsignal.web import app as web

    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DB_HOST", raising=False)
    monkeypatch.delenv("DB_NAME", raising=False)
    monkeypatch.setattr(llm, "available", lambda: False)

    # Fake Razorpay + Stripe local API server
    class FakeGatewayHandler(BaseHTTPRequestHandler):
        def log_message(self, *_args):
            return

        def do_POST(self):
            length = int(self.headers.get("Content-Length", "0"))
            _body = self.rfile.read(length)
            if self.path.endswith("/orders"):
                payload = {"id": "order_rzp_test_123", "amount": 671500, "currency": "INR"}
            else:
                payload = {
                    "id": "cs_test_abc123",
                    "url": "https://checkout.stripe.test/pay/cs_test_abc123",
                    "payment_status": "unpaid",
                }
            data = json.dumps(payload).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            payload = {
                "id": "cs_test_abc123",
                "payment_status": "paid",
                "payment_intent": "pi_test_999",
                "client_reference_id": FakeGatewayHandler.last_tx_id,
            }
            data = json.dumps(payload).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

    FakeGatewayHandler.last_tx_id = ""
    gw = HTTPServer(("127.0.0.1", 0), FakeGatewayHandler)
    threading.Thread(target=gw.serve_forever, daemon=True).start()
    gw_base = f"http://127.0.0.1:{gw.server_address[1]}"

    server = web.make_server(0, str(tmp_path / "pay_web"), delay=0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        s = requests.Session()
        reg = s.post(
            base + "/api/auth/register",
            json={
                "account_type": "company",
                "company_name": "PitchCraft Agency",
                "contact_name": "Rohan",
                "email": "rohan@pitchcraft.io",
                "password": "secretpassword",
                "service_offer": "a fast website with online booking",
            },
        )
        assert reg.status_code == 201

        # 1. Verify Voice AI addon exists & AI Call Script card works on starter vs growth
        growth_hub = s.get(base + "/api/growth").json()
        assert any(a["id"] == "voice_pitch" for a in growth_hub["addons"])

        cs_resp = s.post(
            base + "/api/growth/call-script",
            json={
                "name": "BrightSmile Dental",
                "city": "Pune",
                "website": "https://brightsmile.example",
                "reasons": ["No online booking found"],
            },
        )
        assert cs_resp.status_code == 200
        cs_data = cs_resp.json()
        assert cs_data["ai_unlocked"] is False
        assert "BrightSmile Dental" in cs_data["script"]["hook_30s"]
        assert len(cs_data["script"]["objections"]) == 3

        # 2. Unconfigured gateways report live_mode=False and return 503 on checkout
        monkeypatch.delenv("RAZORPAY_KEY_ID", raising=False)
        monkeypatch.delenv("RAZORPAY_KEY_SECRET", raising=False)
        monkeypatch.delenv("STRIPE_SECRET_KEY", raising=False)
        cfg0 = s.get(base + "/api/payments/config").json()
        assert cfg0["live_mode"] is False

        unconf = s.post(
            base + "/api/payments/checkout",
            json={"item_type": "plan", "item_id": "growth", "provider": "razorpay"},
        )
        assert unconf.status_code == 503

        # 3. Configure Razorpay + Stripe fake bases and verify full checkout + signature validation
        monkeypatch.setenv("RAZORPAY_KEY_ID", "rzp_test_key")
        monkeypatch.setenv("RAZORPAY_KEY_SECRET", "rzp_test_secret")
        monkeypatch.setenv("RAZORPAY_BASE_URL", gw_base)
        monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_key")
        monkeypatch.setenv("STRIPE_BASE_URL", gw_base)

        cfg1 = s.get(base + "/api/payments/config").json()
        assert cfg1["razorpay_enabled"] is True
        assert cfg1["stripe_enabled"] is True
        assert cfg1["live_mode"] is True

        # Razorpay plan checkout + invalid signature rejection + valid HMAC verification
        rzp_co = s.post(
            base + "/api/payments/checkout",
            json={"item_type": "plan", "item_id": "growth", "billing_cycle": "monthly", "provider": "razorpay"},
        )
        assert rzp_co.status_code == 200
        rzp_payload = rzp_co.json()
        tx_id = rzp_payload["transaction"]["id"]
        assert rzp_payload["razorpay"]["order_id"] == "order_rzp_test_123"

        bad_sig = s.post(
            base + "/api/payments/razorpay/verify",
            json={
                "transaction_id": tx_id,
                "razorpay_order_id": "order_rzp_test_123",
                "razorpay_payment_id": "pay_rzp_789",
                "razorpay_signature": "bad-signature",
            },
        )
        assert bad_sig.status_code == 400

        valid_sig = hmac_lib.new(
            b"rzp_test_secret",
            b"order_rzp_test_123|pay_rzp_789",
            hashlib.sha256,
        ).hexdigest()
        good_rzp = s.post(
            base + "/api/payments/razorpay/verify",
            json={
                "transaction_id": tx_id,
                "razorpay_order_id": "order_rzp_test_123",
                "razorpay_payment_id": "pay_rzp_789",
                "razorpay_signature": valid_sig,
            },
        )
        assert good_rzp.status_code == 200
        assert good_rzp.json()["verified"] is True
        assert good_rzp.json()["subscription"]["plan_tier"] == "growth"

        # Now call-script endpoint shows ai_unlocked=True on Growth Pro
        cs_pro = s.post(base + "/api/growth/call-script", json={"name": "BrightSmile Dental"})
        assert cs_pro.status_code == 200 and cs_pro.json()["ai_unlocked"] is True

        # Stripe Voice AI add-on checkout + session verification
        st_co = s.post(
            base + "/api/payments/checkout",
            json={
                "item_type": "addon",
                "item_id": "voice_pitch",
                "provider": "stripe",
                "target_niche": "dental clinics",
                "target_location": "Pune",
            },
        )
        assert st_co.status_code == 200
        st_data = st_co.json()
        FakeGatewayHandler.last_tx_id = st_data["transaction"]["id"]
        assert st_data["checkout_url"].startswith("https://checkout.stripe.test/")

        st_ver = s.post(base + "/api/payments/stripe/verify", json={"session_id": "cs_test_abc123"})
        assert st_ver.status_code == 200
        assert st_ver.json()["verified"] is True
        assert st_ver.json()["order"]["package_id"] == "voice_pitch"
        assert len(st_ver.json()["transactions"]) >= 2
    finally:
        server.shutdown()
        gw.shutdown()
