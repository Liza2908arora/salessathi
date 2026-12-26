import csv
import os

import pytest
from conftest import GOOD, THIS_YEAR

from leadsignal import export, pipeline
from leadsignal.analysis import drafting, signals
from leadsignal.discovery import sources
from leadsignal.models import Business, FetchResult, Lead
from leadsignal.scraping.fetch import Fetcher

CFG_PATH = os.path.join(os.path.dirname(__file__), "..", "config", "clinics.yaml")


@pytest.fixture
def cfg():
    return pipeline.load_config(CFG_PATH)


def keys(sigs):
    return {s.key for s in sigs}


def test_bad_site_gets_expected_signals(site_base, cfg):
    with Fetcher(delay_seconds=0) as f:
        res = f.fetch(site_base + "/bad/")
    sigs, facts = signals.evaluate(Business("Old Clinic", website=site_base + "/bad/"), res, cfg)
    assert keys(sigs) == {"not_https", "no_mobile_viewport", "no_action",
                          "no_contact_form", "outdated_footer"}
    assert facts["year"] == 2015  # "Follow us on Facebook" must not count as booking


def test_good_site_only_flags_http(site_base, cfg):
    with Fetcher(delay_seconds=0) as f:
        res = f.fetch(site_base + "/good/")
    sigs, _ = signals.evaluate(Business("Good Clinic", website=site_base + "/good/"), res, cfg)
    assert keys(sigs) == {"not_https"}  # local test server is plain http


def test_robots_and_blocks_are_respected_not_evaded(site_base):
    with Fetcher(delay_seconds=0) as f:
        blocked = f.fetch(site_base + "/blocked/")
        forbidden = f.fetch(site_base + "/forbidden/")
        gone = f.fetch(site_base + "/gone/")
    assert not blocked.ok and "robots" in blocked.skipped_reason
    assert not forbidden.ok and "blocked" in forbidden.skipped_reason
    assert not gone.ok and gone.status == 404


def test_unreadable_pages_produce_no_signals(cfg):
    sigs, _ = signals.evaluate(Business("X", website="http://x.test"),
                               FetchResult(url="http://x.test", ok=False, error="timeout"), cfg)
    assert sigs == []


def test_social_only_counts_as_no_website(cfg):
    for site in ("", "https://www.instagram.com/someclinic", "facebook.com/x"):
        sigs, _ = signals.evaluate(Business("S", website=site), None, cfg)
        assert keys(sigs) == {"no_website"}
    assert not signals.is_social_only("https://myclinic.example.com", cfg["social_hosts"])


def test_slow_load_and_ssl_error(cfg):
    res = FetchResult(url="https://s.test", ok=True, final_url="https://s.test", ssl_error=True,
                      html=GOOD, text="x " * 100 + f"© {THIS_YEAR}", load_seconds=6.2)
    sigs, facts = signals.evaluate(Business("S", website="https://s.test"), res, cfg)
    assert {"not_https", "slow_load"} <= keys(sigs)
    assert facts["seconds"] == 6.2


@pytest.mark.parametrize("old_key,old_label,old_kw", [
    ("no_booking", "feature_label", "booking_keywords"),
    ("missing_feature", "feature_label", "feature_keywords"),
])
def test_older_config_names_still_work(site_base, cfg, old_key, old_label, old_kw):
    cfg["signals"][old_key] = cfg["signals"].pop("no_action")
    cfg[old_label] = cfg.pop("action_label")
    cfg[old_kw] = cfg.pop("action_keywords")
    with Fetcher(delay_seconds=0) as f:
        res = f.fetch(site_base + "/bad/")
    sigs, _ = signals.evaluate(Business("Old", website=site_base + "/bad/"), res, cfg)
    assert old_key in keys(sigs)


def test_signal_not_in_config_is_skipped(site_base, cfg):
    del cfg["signals"]["no_action"]
    with Fetcher(delay_seconds=0) as f:
        res = f.fetch(site_base + "/bad/")
    sigs, _ = signals.evaluate(Business("Old", website=site_base + "/bad/"), res, cfg)
    assert "no_action" not in keys(sigs)


def test_full_pipeline_ranks_and_exports(site_base, cfg, tmp_path):
    cfg["min_score"] = 4  # a good site on plain http alone (score 3) should not be listed
    businesses = [
        Business("Good Clinic", "Indore", website=site_base + "/good/", phone="111"),
        Business("Old Clinic", "Indore", website=site_base + "/bad/", phone="222"),
        Business("Social Clinic", "Indore", website="https://instagram.com/socialclinic"),
        Business("Blocked Clinic", "Indore", website=site_base + "/blocked/"),
        Business("Gone Clinic", "Indore", website=site_base + "/gone/"),
    ]
    with Fetcher(delay_seconds=0) as f:
        leads, stats = pipeline.run(businesses, cfg, f, top_n=10)

    assert [l.business.name for l in leads] == ["Old Clinic", "Social Clinic"]
    assert leads[0].score == 3 + 3 + 4 + 1 + 2
    assert stats["total"] == 5 and stats["listed"] == 2
    assert stats["skipped"] == 1 and stats["unreachable"] == 1 and stats["no_website"] == 1

    opener = leads[0].opener
    assert "Old Clinic" in opener and "Indore" in opener and "online booking" in opener

    paths = export.write_all(leads, str(tmp_path), "Weekly leads: clinics", stats)
    rows = list(csv.DictReader(open(paths["csv"], encoding="utf-8")))
    assert [r["business"] for r in rows] == ["Old Clinic", "Social Clinic"]
    assert rows[0]["rank"] == "1" and "No online booking" in rows[0]["why_now"]
    page = open(paths["html"], encoding="utf-8").read()
    assert "Old Clinic" in page and "Suggested opener" in page


def test_csv_round_trip(tmp_path):
    path = tmp_path / "b.csv"
    path.write_text("Name,City,Website,Phone\nA Clinic,Indore,a.example.com,123\n,Indore,x,y\n",
                    encoding="utf-8")
    items = sources.load_csv(str(path))
    assert len(items) == 1 and items[0].name == "A Clinic" and items[0].website == "a.example.com"
    out = tmp_path / "saved.csv"
    sources.save_csv(items, str(out))
    again = sources.load_csv(str(out))
    assert again[0].name == "A Clinic" and again[0].phone == "123"


def test_template_opener_without_service(cfg):
    cfg["service_pitched"] = ""
    lead = Lead(Business("A", "Indore"))
    lead.signals, lead.facts = signals.evaluate(lead.business, None, cfg)
    text = drafting.template_opener(lead, cfg)
    assert "Many are now adding" not in text and text.startswith("Hi A team")


def test_parallel_pipeline_runs_draft_progress_and_stays_threadsafe(site_base, cfg):
    businesses = [
        Business("Biz 1", "Indore", website=site_base + "/bad/"),
        Business("Biz 2", "Indore", website=site_base + "/good/"),
        Business("Biz 3", "Indore", website=site_base + "/bad/"),
        Business("Biz 4", "Indore", website="https://instagram.com/biz4"),
    ]
    check_ticks = []
    draft_ticks = []
    with Fetcher(delay_seconds=0) as f:
        leads, stats = pipeline.run(
            businesses,
            cfg,
            f,
            top_n=10,
            use_llm=False,
            on_progress=lambda d, t, n: check_ticks.append((d, t, n)),
            on_draft_progress=lambda d, t, n: draft_ticks.append((d, t, n)),
            max_workers=4,
        )
    assert stats["total"] == 4
    assert len(check_ticks) == 4 and sorted(d for d, _, _ in check_ticks) == [1, 2, 3, 4]
    assert len(draft_ticks) == len(leads) and draft_ticks[-1][0] == len(leads)
