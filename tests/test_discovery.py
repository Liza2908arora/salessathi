import pytest

from leadsignal.analysis.planner import Plan
from leadsignal.discovery import discover
from leadsignal.discovery.serper import SerperClient, SerperError


def make_plan(mode="both"):
    return Plan(prompt="dental clinics in Indore", niche="dental clinics", location="Indore",
                queries=["dental clinics in Indore"], mode=mode)


def test_client_sends_key_and_params(fake_serper):
    client = SerperClient(api_key="test-key", base_url=fake_serper.base_url, country="in")
    places = client.maps("dental clinics in Indore")
    assert len(places) == 5 and places[0]["title"] == "Old Clinic"
    call = fake_serper.calls[0]
    assert call["path"] == "/maps" and call["key"] == "test-key"
    assert call["json"]["q"] == "dental clinics in Indore" and call["json"]["gl"] == "in"
    organic = client.search("dental clinics in Indore")
    assert organic[1]["title"].startswith("Search Result Clinic")
    assert fake_serper.calls[1]["path"] == "/search" and client.calls == 2


def test_bad_key_gives_clear_error(fake_serper):
    client = SerperClient(api_key="wrong", base_url=fake_serper.base_url)
    with pytest.raises(SerperError, match="rejected the API key"):
        client.maps("anything")


def test_missing_key_gives_clear_error(monkeypatch):
    monkeypatch.delenv("SERPER_API_KEY", raising=False)
    with pytest.raises(SerperError, match="SERPER_API_KEY"):
        SerperClient()


def test_discover_dedupes_and_filters(fake_serper):
    client = SerperClient(api_key="test-key", base_url=fake_serper.base_url)
    found = discover.discover(make_plan(), client, limit=30)
    names = [b.name for b in found]
    assert sorted(names) == ["Good Clinic", "No Site Clinic", "Old Clinic", "Search Result Clinic", "Social Clinic"]
    assert names.count("Old Clinic") == 1                   # duplicate collapsed
    assert not any("Justdial" in n for n in names)          # directory dropped
    old = next(b for b in found if b.name == "Old Clinic")
    assert old.phone == "0731-000000" and old.address.startswith("1 MG Road") and old.city == "Indore"
    assert next(b for b in found if b.name == "No Site Clinic").website == ""
    assert client.calls <= 4                                # stops when a page is empty


def test_discover_modes_and_limit(fake_serper):
    client = SerperClient(api_key="test-key", base_url=fake_serper.base_url)
    only_search = discover.discover(make_plan("search"), client, limit=30)
    assert [b.name for b in only_search] == ["Search Result Clinic"]
    assert {c["path"] for c in fake_serper.calls} == {"/search"}
    limited = discover.discover(make_plan("maps"), client, limit=2)
    assert len(limited) == 2


@pytest.mark.parametrize("title,link,expected", [
    ("Acme Dental - Home | Indore", "https://acme.example.com/", "Acme Dental"),
    ("Home | Acme Dental", "https://acme.example.com/", "Acme Dental"),
    ("Welcome", "https://sunrise-clinic.example.com/", "Sunrise Clinic"),
    ("", "https://www.brightsmile.in/", "Brightsmile"),
])
def test_clean_name(title, link, expected):
    assert discover.clean_name(title, link) == expected


def test_dedupe_ignores_query_and_www():
    from leadsignal.models import Business
    a = Business("A", website="https://www.example.com/?utm_source=maps")
    b = Business("A again", website="http://example.com")
    assert discover.dedupe_key(a) == discover.dedupe_key(b)


def test_both_mode_includes_search_even_when_maps_fills_limit(fake_serper):
    client = SerperClient(api_key="test-key", base_url=fake_serper.base_url)
    found = discover.discover(make_plan("both"), client, limit=3)
    sources = {b.source for b in found}
    assert len(found) == 3
    assert sources == {"serper_maps", "serper_search"}
