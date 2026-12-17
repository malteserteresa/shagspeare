"""Shakespearean insult generator: a tiny Flask app.

GET /                 -> the page
GET /api/line?types=  -> one random line as JSON
                         types: comma-separated from gentle, quote, cheeky, compliment
"""
import json
import random
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

BASE = Path(__file__).parent
TYPES = ("gentle", "quote", "cheeky", "compliment")

WORDS = json.loads((BASE / "data" / "words.json").read_text(encoding="utf-8"))
QUOTES = json.loads((BASE / "data" / "quotes.json").read_text(encoding="utf-8"))

app = Flask(__name__, static_folder="static", static_url_path="/static")


def _pick(column: str, cheeky: bool) -> dict:
    """Pick a word from a column. Cheeky words only appear in cheeky mode."""
    pool = [w for w in WORDS[column] if cheeky or not w.get("cheeky")]
    return random.choice(pool)


def generate_insult(cheeky: bool = False) -> dict:
    """Build a classic three-column insult: Thou <adjective> <compound> <noun>!"""
    while True:
        words = [_pick(c, cheeky) for c in ("adjectives", "compounds", "nouns")]
        # In cheeky mode, make sure at least one word is actually cheeky.
        if not cheeky or any(w.get("cheeky") for w in words):
            break
    adj, comp, noun = words
    return {
        "type": "cheeky" if cheeky else "gentle",
        "text": f"Thou {adj['w']}, {comp['w']} {noun['w']}!",
        "source": "Built from Shakespeare's own words",
        "meaning": None,
        "de": None,
        "words": [{"w": w["w"], "en": w["en"], "de": w["de"]} for w in words],
    }


def random_line(types: list[str]) -> dict:
    kind = random.choice(types)
    if kind == "gentle":
        return generate_insult(cheeky=False)
    if kind == "cheeky" and random.random() < 0.5:
        return generate_insult(cheeky=True)
    line = dict(random.choice(QUOTES[kind]))
    line["type"] = kind
    line["words"] = None
    return line


def parse_types(raw: str | None) -> list[str]:
    if not raw:
        return list(TYPES)
    chosen = [t for t in (s.strip() for s in raw.split(",")) if t in TYPES]
    return chosen or list(TYPES)


@app.get("/")
def index():
    return send_from_directory(BASE / "static", "index.html")


@app.get("/api/line")
def api_line():
    return jsonify(random_line(parse_types(request.args.get("types"))))


@app.get("/healthz")
def healthz():
    return "ok"


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8095, debug=True)
