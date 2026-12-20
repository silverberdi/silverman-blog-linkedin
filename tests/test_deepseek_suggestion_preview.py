"""Bounded, non-mutating DeepSeek suggestion preview API tests."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from silverman_blog_linkedin.deepseek_client import DeepSeekGenerationResult
from silverman_blog_linkedin.main import create_app
from tests.conftest import auth_header, make_settings


def _client(base: Path) -> TestClient:
    return TestClient(create_app(make_settings(base)))


def test_preview_requires_auth(tmp_path: Path) -> None:
    response = _client(tmp_path).post(
        "/authority-manager/ai/suggestion-preview",
        json={"request": "¿Qué riesgo operativo debo revisar?"},
    )
    assert response.status_code == 401


def test_preview_fails_closed_without_deepseek_key(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DEEPSEEK_API_KEY", raising=False)
    response = _client(tmp_path).post(
        "/authority-manager/ai/suggestion-preview",
        headers=auth_header(),
        json={"request": "¿Qué riesgo operativo debo revisar?"},
    )
    assert response.status_code == 200
    assert response.json() == {
        "status": "failed",
        "preview_only": True,
        "suggestion": None,
        "error_code": "deepseek_api_key_missing",
        "safe_action": None,
    }


def test_preview_is_non_mutating_and_excludes_unmeasured_schedule_data(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DEEPSEEK_API_KEY", "test-deepseek-key")
    captured: list[list[dict[str, str]]] = []

    def fake_generate(settings, messages):
        captured.append(messages)
        return DeepSeekGenerationResult(content="Revisa la fuente medida del periodo.", error_code=None)

    monkeypatch.setattr("silverman_blog_linkedin.main.generate_linkedin_draft_content", fake_generate)
    response = _client(tmp_path).post(
        "/authority-manager/ai/suggestion-preview",
        headers=auth_header(),
        json={
            "request": "Sugiere el siguiente paso.",
            "safe_action": "Revisar métricas",
            "evidence": [
                {
                    "id": "measured",
                    "label": "Interacciones medidas",
                    "state": "configured",
                    "value": 12,
                    "unit": "",
                    "source": "manual",
                },
                {
                    "id": "scheduled",
                    "label": "Publicaciones programadas",
                    "state": "manual_pending",
                    "value": 4,
                    "unit": "",
                    "source": "agenda",
                },
            ],
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "suggestion_ready"
    assert payload["preview_only"] is True
    assert payload["suggestion"] == "Revisa la fuente medida del periodo."
    assert [item["id"] for item in payload["evidence"]] == ["measured"]
    assert "Publicaciones programadas" not in captured[0][1]["content"]
    assert not list(tmp_path.rglob("*"))
