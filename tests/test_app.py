import json
from pathlib import Path

import pytest

import app as bard

DATA = Path(__file__).resolve().parent.parent / "data"


@pytest.fixture
def client():
    return bard.app.test_client()


def test_page_loads(client):
    r = client.get("/")
    assert r.status_code == 200
    assert b"Bard" in r.data


@pytest.mark.parametrize("kind", bard.TYPES)
def test_each_type(client, kind):
    for _ in range(30):
        r = client.get(f"/api/line?types={kind}")
        line = r.get_json()
        assert line["type"] == kind
        assert line["text"]
        assert line["words"] or (line["meaning"] and line["de"] and line["source"])


def test_gentle_never_cheeky():
    cheeky = {w["w"] for col in bard.WORDS.values() for w in col if w.get("cheeky")}
    for _ in range(500):
        line = bard.generate_insult(cheeky=False)
        assert not {w["w"] for w in line["words"]} & cheeky


def test_bad_types_fall_back(client):
    assert client.get("/api/line?types=nonsense").get_json()["type"] in bard.TYPES


def test_data_complete():
    words = json.loads((DATA / "words.json").read_text(encoding="utf-8"))
    for col in words.values():
        for w in col:
            assert w["w"] and w["en"] and w["de"]
    quotes = json.loads((DATA / "quotes.json").read_text(encoding="utf-8"))
    for items in quotes.values():
        for q in items:
            assert q["text"] and q["source"] and q["meaning"] and q["de"], q
