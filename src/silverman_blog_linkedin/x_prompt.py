"""Prompt and lightweight quality checks for English X derivatives."""

from __future__ import annotations

import json
import re
from typing import Iterable

X_TEXT_GENERATION_FAILED = "x_text_generation_failed"
X_TEXT_LANGUAGE_INVALID = "x_text_language_invalid"
X_TEXT_QUALITY_INVALID = "x_text_quality_invalid"

_SPANISH_MARKERS = re.compile(
    r"\b(una|uno|para|con|por|que|los|las|del|como|cuando|esto|esta|"
    r"más|también|todavía|podría|mañana|artículo|decisión|equipo|técnica)\b",
    re.IGNORECASE,
)
_GENERIC_MARKERS = re.compile(
    r"\b(game[- ]changer|revolutionizing|unlock|seamlessly|robust|"
    r"future[- ]proof|here are \d+ reasons|great insights)\b",
    re.IGNORECASE,
)


def build_x_chat_messages(*, title: str, description: str, body: str, url: str) -> list[dict[str, str]]:
    system = (
        "You write four distinct X posts for a senior software architect. "
        "Output ONLY a valid JSON array of exactly four strings. English only. "
        "Each string must be <= 280 characters, contain the URL exactly once, "
        "and make one concrete claim, tension, trade-off, or consequence from the article. "
        "Use a direct practitioner voice. Avoid generic praise, engagement bait, hashtags, "
        "emojis, invented facts, Spanish, and LinkedIn language. Make the four angles distinct: "
        "principle, anti-pattern, practical move, and contrarian position."
    )
    user = json.dumps(
        {"title": title, "description": description, "article": body[:12000], "url": url},
        ensure_ascii=False,
    )
    return [{"role": "system", "content": system}, {"role": "user", "content": user}]


def parse_x_generation(content: str | None) -> list[str] | None:
    if not content:
        return None
    try:
        value = json.loads(content)
    except json.JSONDecodeError:
        return None
    if not isinstance(value, list) or len(value) != 4 or not all(isinstance(item, str) for item in value):
        return None
    return [re.sub(r"\s+", " ", item).strip() for item in value]


def validate_x_text_quality(texts: Iterable[str], public_url: str, max_chars: int = 280) -> str | None:
    values = list(texts)
    if len(values) != 4 or len({value.casefold() for value in values}) != 4:
        return X_TEXT_QUALITY_INVALID
    for text in values:
        words = re.findall(r"[A-Za-z']+", text)
        if not words or len(text) > max_chars or text.count(public_url) != 1:
            return X_TEXT_QUALITY_INVALID
        if _SPANISH_MARKERS.search(text) or _GENERIC_MARKERS.search(text):
            return X_TEXT_LANGUAGE_INVALID if _SPANISH_MARKERS.search(text) else X_TEXT_QUALITY_INVALID
        if len(words) < 8:
            return X_TEXT_QUALITY_INVALID
    return None
