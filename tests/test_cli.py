import csv
import glob
import json
import os

import pytest

from leadsignal.__main__ import main
from leadsignal.analysis import llm

UA = "LeadSignalBot/0.2 (test; contact: me@example.com)"
CLINIC_CFG = os.path.join(os.path.dirname(__file__), "..", "config", "clinics.yaml")


@pytest.fixture(autouse=True)
def env(monkeypatch, fake_serper):
    monkeypatch.setenv("SERPER_API_KEY", "test-key")
    monkeypatch.setenv("SERPER_BASE_URL", fake_serper.base_url)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)


def read_rows(out):
    path = glob.glob(os.path.join(out, "weekly_leads_*.csv"))[0]
    return list(csv.DictReader(open(path, encoding="utf-8")))


def run(out, *extra):
    return main(["dental clinics in Indore", "--service", "a website with online booking",
                 "--action-keywords", "book,appointment", "--action-label", "online booking", "--location", "Indore",
                 "--delay", "0", "--user-agent", UA, "--out", str(out), *extra])


def test_prompt_to_weekly_list_without_llm(tmp_path, capsys):
    out = tmp_path / "out"
    assert run(out) == 0
    rows = read_rows(out)
    assert [r["business"] for r in rows] == ["Old Clinic", "Search Result Clinic", "No Site Clinic",
                                             "Social Clinic", "Good Clinic"]
    assert "No online booking found" in rows[0]["why_now"]
    assert "Hi Old Clinic team" in rows[0]["suggested_opener"]
    assert glob.glob(os.path.join(out, "weekly_leads_*.html"))
    text = capsys.readouterr().out
    assert "no LLM" in text and "Serper requests" in text and "5 leads listed" in text
    assert os.path.exists(out / "discovered.csv")


def test_rerun_from_saved_csv_uses_no_serper_credits(tmp_path, fake_serper):
    out = tmp_path / "out"
    assert run(out) == 0
    calls_before = len(fake_serper.calls)
    out2 = tmp_path / "out2"
    code = main(["--input", str(out / "discovered.csv"), "--niche", CLINIC_CFG, "--delay", "0",
                 "--user-agent", UA, "--out", str(out2)])
    assert code == 0 and len(fake_serper.calls) == calls_before
    assert [r["business"] for r in read_rows(out2)][0] == "Old Clinic"


def test_plan_only_uses_no_credits(tmp_path, fake_serper, capsys):
    assert run(tmp_path / "out", "--plan-only") == 0
    assert fake_serper.calls == []
    assert "dental clinics" in capsys.readouterr().out


def test_bad_serper_key_exits_cleanly(tmp_path, monkeypatch, capsys):
    monkeypatch.setenv("SERPER_API_KEY", "wrong")
    assert run(tmp_path / "out") == 1
    assert "rejected the API key" in capsys.readouterr().err


def test_missing_serper_key_exits_cleanly(tmp_path, monkeypatch, capsys):
    monkeypatch.delenv("SERPER_API_KEY")
    assert run(tmp_path / "out") == 1
    assert "SERPER_API_KEY" in capsys.readouterr().err


def test_single_sentence_prompt_with_llm(tmp_path, monkeypatch, capsys):
    plan = {"niche": "dental clinics", "location": "Indore", "service": "a website with online booking",
            "action_label": "online booking", "action_keywords": ["book", "appointment"],
            "queries": ["dental clinics in Indore"], "mode": "both"}

    def fake_complete(prompt, **kw):
        if "Return ONLY a JSON object" in prompt:
            return json.dumps(plan)
        return "I could not find online booking on your homepage. Would a quick idea help?"

    monkeypatch.setattr(llm, "available", lambda: True)
    monkeypatch.setattr(llm, "complete", fake_complete)
    out = tmp_path / "out"
    code = main(["dental clinics in Indore, I build websites with online booking", "--delay", "0",
                 "--user-agent", UA, "--out", str(out)])
    assert code == 0
    rows = read_rows(out)
    assert rows[0]["business"] == "Old Clinic"
    assert rows[0]["suggested_opener"].startswith("I could not find online booking")
    assert "Plan (LLM)" in capsys.readouterr().out


def test_prompt_and_input_together_is_an_error(tmp_path):
    with pytest.raises(SystemExit):
        main(["some prompt", "--input", "x.csv"])
