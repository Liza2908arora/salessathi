import json

from leadsignal.analysis import llm, planner

PLAN_JSON = {
    "niche": "dental clinics", "location": "Indore", "service": "a website with online booking",
    "action_label": "online booking", "action_keywords": ["Book", "appointment", " "],
    "queries": ["dental clinics in Indore", "dentist Indore"], "mode": "maps",
}


def test_without_llm_uses_prompt_and_flags():
    plan = planner.plan_from_prompt("interior designers", location="Pune", service="a portfolio site",
                                    action_keywords=["Portfolio", "gallery"], use_llm=False)
    assert plan.queries == ["interior designers Pune"] and not plan.from_llm
    assert plan.action_keywords == ["portfolio", "gallery"]
    assert plan.action_label == "portfolio / gallery"
    assert plan.mode == "both"


def test_location_not_repeated_when_already_in_prompt():
    plan = planner.plan_from_prompt("dentists in Indore", location="Indore", use_llm=False)
    assert plan.queries == ["dentists in Indore"]


def test_llm_plan_is_parsed_and_cleaned(monkeypatch):
    reply = "Here you go:\n```json\n" + json.dumps(PLAN_JSON) + "\n```"
    monkeypatch.setattr(llm, "complete", lambda prompt, **kw: reply)
    plan = planner.plan_from_prompt("dental clinics in Indore, I build websites with online booking")
    assert plan.from_llm and plan.niche == "dental clinics" and plan.mode == "maps"
    assert plan.action_keywords == ["book", "appointment"]      # lowercased, blanks dropped
    assert plan.queries == ["dental clinics in Indore", "dentist Indore"]


def test_flags_override_llm(monkeypatch):
    monkeypatch.setattr(llm, "complete", lambda prompt, **kw: json.dumps(PLAN_JSON))
    plan = planner.plan_from_prompt("x", location="Bhopal", mode="search", action_keywords=["reserve"])
    assert plan.location == "Bhopal" and plan.mode == "search" and plan.action_keywords == ["reserve"]


def test_bad_llm_output_falls_back(monkeypatch):
    for reply in ("not json at all", "{broken", None, json.dumps(["list"])):
        monkeypatch.setattr(llm, "complete", lambda prompt, r=reply, **kw: r)
        plan = planner.plan_from_prompt("dentists in Indore")
        assert not plan.from_llm and plan.queries == ["dentists in Indore"]


def test_invalid_mode_becomes_both(monkeypatch):
    monkeypatch.setattr(llm, "complete", lambda prompt, **kw: json.dumps({**PLAN_JSON, "mode": "weird"}))
    assert planner.plan_from_prompt("x").mode == "both"


def test_build_config_is_generic():
    plan = planner.Plan(prompt="p", niche="bakeries", service="online ordering",
                        action_label="online ordering", action_keywords=["order online", "add to cart"])
    cfg = planner.build_config(plan)
    assert cfg["action_keywords"] == ["order online", "add to cart"]
    assert "no_action" in cfg["signals"] and "{feature}" in cfg["signals"]["no_action"]["reason"]
    assert cfg["service_pitched"] == "online ordering"


def test_build_config_without_keywords_has_no_action_signal():
    cfg = planner.build_config(planner.Plan(prompt="p", niche="x"))
    assert "no_action" not in cfg["signals"]
    assert {"no_website", "not_https", "no_mobile_viewport"} <= set(cfg["signals"])


def test_planner_passes_service_to_llm(monkeypatch):
    seen = {}

    def fake_complete(prompt, **kw):
        seen["prompt"] = prompt
        return json.dumps(PLAN_JSON)

    monkeypatch.setattr(llm, "complete", fake_complete)
    planner.plan_from_prompt("film studios in Mumbai", service="a modern portfolio website")
    assert "a modern portfolio website" in seen["prompt"]
