"""Contract tests for the read-only derivative queue API (US-127)."""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from silverman_blog_linkedin.derivative_generation_queue import (
    DerivativeFailureClass,
    DerivativeQueueItem,
    DerivativeQueueState,
    DerivativeQueueStore,
)
from silverman_blog_linkedin.main import create_app
from tests.conftest import auth_header, create_full_layout, make_settings


def _client(base: Path) -> TestClient:
    return TestClient(create_app(make_settings(base)))


def _seed(base: Path) -> None:
    store = DerivativeQueueStore(base / ".silverman" / "derivative_queue.json")
    store.upsert(
        DerivativeQueueItem(
            queue_id="queue-1",
            article_id="article-1",
            campaign_id="campaign-1",
            derivative_kind="linkedin",
            artifact_id="artifact-1",
            state=DerivativeQueueState.RETRYABLE_FAILED,
            failure_class=DerivativeFailureClass.TIMEOUT,
            attempts=1,
            diagnostics="provider timed out",
        )
    )
    store.upsert(
        DerivativeQueueItem(
            queue_id="queue-2",
            article_id="article-1",
            campaign_id="campaign-1",
            derivative_kind="x",
            artifact_id="artifact-2",
            state=DerivativeQueueState.COMPLETED,
        )
    )


def test_derivative_queue_requires_auth(tmp_path: Path) -> None:
    base = tmp_path / "operator"
    create_full_layout(base)
    response = _client(base).get("/flow-a/derivative-queue")
    assert response.status_code == 401


def test_derivative_queue_list_and_state_filter(tmp_path: Path) -> None:
    base = tmp_path / "operator"
    create_full_layout(base)
    _seed(base)
    client = _client(base)

    response = client.get("/flow-a/derivative-queue", headers=auth_header())
    assert response.status_code == 200
    assert response.json()["count"] == 2
    assert response.json()["items"][0]["queue_id"] == "queue-1"
    assert response.json()["items"][0]["failure_class"] == "timeout"

    filtered = client.get(
        "/flow-a/derivative-queue?state=completed", headers=auth_header()
    )
    assert filtered.status_code == 200
    assert [item["queue_id"] for item in filtered.json()["items"]] == ["queue-2"]


def test_derivative_queue_detail_and_validation(tmp_path: Path) -> None:
    base = tmp_path / "operator"
    create_full_layout(base)
    _seed(base)
    client = _client(base)

    detail = client.get("/flow-a/derivative-queue/queue-1", headers=auth_header())
    assert detail.status_code == 200
    assert detail.json()["item"]["state"] == "retryable_failed"
    assert detail.json()["item"]["diagnostics"] == "provider timed out"

    missing = client.get("/flow-a/derivative-queue/missing", headers=auth_header())
    assert missing.status_code == 404

    invalid = client.get(
        "/flow-a/derivative-queue?state=bogus", headers=auth_header()
    )
    assert invalid.status_code == 422


def test_derivative_queue_actions_are_dry_run_by_default_and_commit_explicitly(
    tmp_path: Path,
) -> None:
    base = tmp_path / "operator"
    create_full_layout(base)
    _seed(base)
    client = _client(base)

    preview = client.post(
        "/flow-a/derivative-queue/queue-1/retry", headers=auth_header()
    )
    assert preview.status_code == 200
    assert preview.json()["status"] == "preview"
    assert preview.json()["item"]["state"] == "pending"
    assert client.get(
        "/flow-a/derivative-queue/queue-1", headers=auth_header()
    ).json()["item"]["state"] == "retryable_failed"

    committed = client.post(
        "/flow-a/derivative-queue/queue-1/retry?dry_run=false",
        headers=auth_header(),
    )
    assert committed.status_code == 200
    assert committed.json()["status"] == "committed"
    assert client.get(
        "/flow-a/derivative-queue/queue-1", headers=auth_header()
    ).json()["item"]["state"] == "pending"

    not_eligible = client.post(
        "/flow-a/derivative-queue/queue-2/retry?dry_run=false",
        headers=auth_header(),
    )
    assert not_eligible.status_code == 409
