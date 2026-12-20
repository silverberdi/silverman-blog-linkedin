from __future__ import annotations

from fastapi.testclient import TestClient

from silverman_blog_linkedin.main import create_app
from silverman_blog_linkedin.x_publication_control import (
    load_x_publication_control,
    save_x_publication_control,
)
from silverman_blog_linkedin.x_publication_control_store import (
    MemoryXPublicationControlStore,
    reset_x_publication_control_store_for_tests,
)


def setup_function() -> None:
    reset_x_publication_control_store_for_tests(MemoryXPublicationControlStore())


def teardown_function() -> None:
    reset_x_publication_control_store_for_tests(None)


def test_control_uses_disabled_environment_baseline_without_row(monkeypatch):
    monkeypatch.delenv("SILVERMAN_X_PUBLICATION_ENABLED", raising=False)
    snapshot = load_x_publication_control(environ={})
    assert snapshot.enabled is False
    assert snapshot.source == "environment"


def test_control_save_requires_confirmation_and_supports_versioning():
    snapshot, errors = save_x_publication_control(
        enabled=True,
        actor="tester",
        reason="quota recovered",
        expected_row_version=0,
        confirmation=None,
        environ={"SILVERMAN_X_PUBLICATION_ENABLED": "false"},
    )
    assert snapshot is None
    assert errors[0]["code"] == "x_enable_confirmation_required"

    snapshot, errors = save_x_publication_control(
        enabled=False,
        actor="tester",
        reason="pause",
        expected_row_version=0,
        confirmation=None,
    )
    assert errors == []
    assert snapshot is not None
    assert snapshot.row_version == 1
    assert snapshot.enabled is False

    snapshot, errors = save_x_publication_control(
        enabled=True,
        actor="tester",
        reason="resume",
        expected_row_version=0,
        confirmation="ENABLE_X_PUBLICATION",
    )
    assert snapshot is None
    assert errors[0]["code"] == "x_publication_control_concurrent_update"


def test_http_control_routes_require_auth_and_confirmation(tmp_path):
    from tests.conftest import make_settings

    client = TestClient(create_app(make_settings(tmp_path)))
    assert client.get("/x/publication-control").status_code == 401
    headers = {"Authorization": "Bearer test-secret-key"}
    response = client.get("/x/publication-control", headers=headers)
    assert response.status_code == 200
    assert response.json()["enabled"] is False

    response = client.put(
        "/x/publication-control",
        headers=headers,
        json={"enabled": True, "expected_row_version": 0},
    )
    assert response.status_code == 422
    assert response.json()["detail"][0]["code"] == "x_enable_confirmation_required"

    response = client.put(
        "/x/publication-control",
        headers={**headers, "X-Operator-Actor": "qa"},
        json={
            "enabled": False,
            "reason": "quota exhausted",
            "expected_row_version": 0,
        },
    )
    assert response.status_code == 200
    assert response.json()["updated_by"] == "qa"
