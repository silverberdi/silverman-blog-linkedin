import json

from silverman_blog_linkedin.x_prompt import (
    X_TEXT_LANGUAGE_INVALID,
    X_TEXT_QUALITY_INVALID,
    build_x_chat_messages,
    parse_x_generation,
    validate_x_text_quality,
)


URL = "https://silverman.pro/article/"


def test_x_prompt_requires_english_concrete_distinct_angles():
    messages = build_x_chat_messages(
        title="Make boundaries explicit",
        description="Ownership is the hidden cost of an unclear architecture boundary.",
        body="A long article about ownership and failure modes.",
        url=URL,
    )
    assert "English only" in messages[0]["content"]
    assert "four distinct" in messages[0]["content"]
    assert URL in messages[1]["content"]


def test_x_generation_parser_requires_exactly_four_strings():
    assert parse_x_generation(json.dumps(["one", "two", "three", "four"])) == [
        "one", "two", "three", "four"
    ]
    assert parse_x_generation(json.dumps(["one", "two"])) is None
    assert parse_x_generation("not json") is None


def test_x_quality_rejects_spanglish_and_generic_copy():
    spanish = [
        f"Una decisión técnica para equipos. {URL}",
        f"This is a concrete architecture trade-off worth naming clearly. {URL}",
        f"A practical test for ownership is to name the failure mode before choosing tools. {URL}",
        f"The strongest design move is making one constraint and one owner visible. {URL}",
    ]
    assert validate_x_text_quality(spanish, URL) == X_TEXT_LANGUAGE_INVALID

    generic = [
        f"This is a game-changer for every team and unlocks better outcomes quickly. {URL}",
        f"A practical test for ownership is to name the failure mode before choosing tools. {URL}",
        f"The strongest design move is making one constraint and one owner visible. {URL}",
        f"A clear boundary reduces ambiguity and makes the next decision easier. {URL}",
    ]
    assert validate_x_text_quality(generic, URL) == X_TEXT_QUALITY_INVALID
