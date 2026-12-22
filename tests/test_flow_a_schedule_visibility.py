"""Behavioral tests for US-040B Flow A schedule-visibility read aggregation."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from silverman_blog_linkedin.flow_a_schedule_visibility import (
    DISPLAY_BLOCKED,
    DISPLAY_COMPLETED,
    DISPLAY_DEFERRED,
    DISPLAY_FAILED,
    DISPLAY_PENDING,
    DISPLAY_PLANNED,
    DISPLAY_PUBLISHED,
    DISPLAY_QUEUED,
    get_flow_a_schedule_visibility,
)
from silverman_blog_linkedin.main import create_app
from tests.conftest import auth_header, make_settings, write_and_seed_calendar

CAMPAIGN_ID = "flow-a-2026-07-18-schedule-visibility"
SCHEDULE_API = "/flow-a/schedule-visibility"
PENDING_API = "/flow-a/linkedin-variants/pending-supervision"


@pytest.fixture
def schedule_base(tmp_path: Path) -> Path:
    base = tmp_path / "editorial"
    for relative in (
        "metadata/campaigns",
        "editorial-calendar",
        "blog-posts/ready",
        "linkedin-posts/generated",
    ):
        (base / relative).mkdir(parents=True, exist_ok=True)
    return base


def _write_json(path: Path, payload: object) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return path


def _variant(
    variant_id: str,
    *,
    publish_state: str = "pending",
    audience: str = "senior practitioners",
    scheduled_at_utc: str = "2026-07-20T14:00:00Z",
    **extra: object,
) -> dict:
    return {
        "variant": variant_id,
        "audience": audience,
        "publish_state": publish_state,
        "scheduled_at_utc": scheduled_at_utc,
        **extra,
    }


def _write_campaign(
    base: Path,
    campaign_id: str = CAMPAIGN_ID,
    *,
    variants: list[dict] | None = None,
    flow: str = "flow_a",
) -> Path:
    payload = {
        "campaign_id": campaign_id,
        "flow": flow,
        "state": "distribution_scheduled",
        "updated_at": "2026-07-18T10:00:00Z",
        "source_file_status": {
            "location": "processed",
            "execution_state": "idle",
            "recovery_classification": "no_action",
        },
        "variants": [] if variants is None else variants,
    }
    return _write_json(base / "metadata/campaigns" / f"{campaign_id}.json", payload)


def _write_calendar(base: Path, items: list[dict]) -> Path:
    return write_and_seed_calendar(
        base,
        {
            "schema_version": "1",
            "updated_at_utc": "2026-07-18T09:00:00Z",
            "items": items,
        },
    )


def _calendar_item(
    item_id: str,
    *,
    campaign_id: str | None = CAMPAIGN_ID,
    due_at_utc: str = "2026-07-19T11:00:00Z",
    status: str = "scheduled",
    title: str | None = None,
) -> dict:
    item = {
        "item_id": item_id,
        "title": title or f"Item {item_id}",
        "status": status,
        "due_at_utc": due_at_utc,
        "source_folder": "blog-posts/ready",
        "source_relative_path": f"blog-posts/ready/{item_id}.md",
        "flow_type": "flow_a_ready_blog_post",
        "content_mode": "user_provided_approved_blog",
        "target_audience": "executive-recruiter",
        "topic_theme": "architecture",
    }
    if campaign_id is not None:
        item["campaign_id"] = campaign_id
    return item


def _snapshot_tree(base: Path) -> dict[str, tuple[bytes, int]]:
    return {
        str(path.relative_to(base)): (path.read_bytes(), path.stat().st_mtime_ns)
        for path in sorted(base.rglob("*"))
        if path.is_file()
    }


def test_auth_rejection_without_api_key(schedule_base: Path):
    client = TestClient(create_app(make_settings(schedule_base)))
    response = client.get(SCHEDULE_API, params={"year": 2026, "month": 7})
    assert response.status_code == 401


def test_happy_path_blog_and_linkedin_items(schedule_base: Path):
    _write_calendar(
        schedule_base,
        [
            _calendar_item(
                "blog-july-19",
                due_at_utc="2026-07-19T11:00:00Z",
                status="planned",
            ),
            _calendar_item(
                "blog-completed",
                due_at_utc="2026-07-22T09:00:00Z",
                status="completed",
                title="Completed handoff post",
            ),
        ],
    )
    _write_campaign(
        schedule_base,
        variants=[
            _variant("engineering-leadership", publish_state="pending"),
            _variant(
                "executive-recruiter",
                publish_state="queued",
                scheduled_at_utc="2026-07-21T16:00:00Z",
            ),
            _variant(
                "published-variant",
                publish_state="published",
                scheduled_at_utc="2026-07-10T12:00:00Z",
                linkedin_post_urn="urn:li:share:schedule-visibility-published",
            ),
            _variant(
                "failed-variant",
                publish_state="failed",
                scheduled_at_utc="2026-07-15T08:00:00Z",
                linkedin_publication={
                    "last_error_code": "linkedin_http_error",
                    "http_status": 503,
                },
            ),
            _variant(
                "deferred-variant",
                publish_state="pending",
                scheduled_at_utc="2026-07-25T10:00:00Z",
                operator_supervision={
                    "last_action": "defer",
                    "auto_queue_eligible": False,
                    "reason": "operator defer",
                },
            ),
            _variant(
                "outside-month",
                publish_state="pending",
                scheduled_at_utc="2026-08-01T10:00:00Z",
            ),
        ],
    )

    result = get_flow_a_schedule_visibility(
        schedule_base, year=2026, month=7, environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"}
    )
    assert result.status == "ok"
    assert result.read_only is True
    assert result.year == 2026
    assert result.month == 7

    by_id = {item.item_id: item for item in result.items}
    assert "blog:blog-july-19" in by_id
    blog = by_id["blog:blog-july-19"]
    assert blog.channel == "blog"
    assert blog.publication_state == DISPLAY_PLANNED
    assert blog.linkedin_api_published is False
    assert blog.scheduled_at_utc == "2026-07-19T11:00:00Z"

    completed = by_id["blog:blog-completed"]
    assert completed.publication_state == DISPLAY_COMPLETED
    assert completed.source_state == "completed"
    assert completed.linkedin_api_published is False
    assert completed.title == "Completed handoff post"
    assert "not LinkedIn API published" not in (completed.title or "")
    assert "blog handoff completed" not in (completed.title or "")

    pending = by_id["linkedin:flow-a-2026-07-18-schedule-visibility:engineering-leadership"]
    assert pending.publication_state == DISPLAY_PENDING
    assert pending.linkedin_api_published is False

    queued = by_id["linkedin:flow-a-2026-07-18-schedule-visibility:executive-recruiter"]
    assert queued.publication_state == DISPLAY_QUEUED
    assert queued.linkedin_api_published is False

    published = by_id["linkedin:flow-a-2026-07-18-schedule-visibility:published-variant"]
    assert published.publication_state == DISPLAY_PUBLISHED
    assert published.linkedin_api_published is True
    assert published.linkedin_post_urn == "urn:li:share:schedule-visibility-published"

    failed = by_id["linkedin:flow-a-2026-07-18-schedule-visibility:failed-variant"]
    assert failed.publication_state == DISPLAY_FAILED
    assert failed.critical is True
    assert failed.linkedin_api_published is False

    deferred = by_id["linkedin:flow-a-2026-07-18-schedule-visibility:deferred-variant"]
    assert deferred.publication_state == DISPLAY_DEFERRED

    assert "linkedin:flow-a-2026-07-18-schedule-visibility:outside-month" not in by_id


def test_empty_calendar_still_returns_linkedin_items(schedule_base: Path):
    _write_campaign(
        schedule_base,
        variants=[_variant("engineering-leadership")],
    )
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    assert result.status == "ok"
    assert result.issues == []
    assert len(result.items) == 1
    assert result.items[0].channel == "linkedin"


def test_linkedin_items_prefer_article_title_over_audience(schedule_base: Path):
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "engineering-leadership",
                audience="engineering managers",
                article_title="Search Without Authorization Can Be Unsafe",
            )
        ],
    )

    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )

    item = result.items[0]
    assert item.channel == "linkedin"
    assert item.title == "Search Without Authorization Can Be Unsafe"
    assert item.audience == "engineering managers"


def test_linkedin_items_use_campaign_title_when_variant_title_is_stale(schedule_base: Path):
    campaign = _write_campaign(
        schedule_base,
        variants=[_variant("engineering-leadership", article_title="Stale source title")],
    )
    payload = json.loads(campaign.read_text(encoding="utf-8"))
    payload["title"] = "Authoritative campaign title"
    campaign.write_text(json.dumps(payload), encoding="utf-8")

    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )

    assert result.items[0].title == "Authoritative campaign title"


def test_month_windowing_excludes_other_months(schedule_base: Path):
    _write_calendar(
        schedule_base,
        [
            _calendar_item("in-month", due_at_utc="2026-07-31T23:00:00Z"),
            _calendar_item("next-month", due_at_utc="2026-08-01T00:00:00Z"),
            _calendar_item("prev-month", due_at_utc="2026-06-30T23:59:59Z"),
        ],
    )
    _write_campaign(schedule_base, variants=[])
    result = get_flow_a_schedule_visibility(schedule_base, year=2026, month=7)
    ids = {item.calendar_item_id for item in result.items if item.channel == "blog"}
    assert ids == {"in-month"}


def test_enablement_off_maps_pending_to_blocked_without_published_claim(
    schedule_base: Path,
):
    _write_campaign(
        schedule_base,
        variants=[_variant("engineering-leadership", publish_state="pending")],
    )
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "false"},
    )
    assert len(result.items) == 1
    item = result.items[0]
    assert item.publication_state == DISPLAY_BLOCKED
    assert item.blocked is True
    assert item.linkedin_api_published is False


def test_schedule_visibility_uses_separate_linkedin_and_x_enablement_flags(
    schedule_base: Path,
):
    _write_campaign(
        schedule_base,
        variants=[_variant("engineering-leadership", publish_state="pending")],
    )
    campaign_path = schedule_base / "metadata/campaigns" / f"{CAMPAIGN_ID}.json"
    campaign = json.loads(campaign_path.read_text(encoding="utf-8"))
    campaign["x_distribution"] = {
        "provider": "buffer",
        "posts": [
            {
                "x_post_id": "angle-01-principle",
                "angle": "principio",
                "text": "Texto X https://silverman.pro/post/",
                "source_public_url": "https://silverman.pro/post/",
                "public_image_url": "https://silverman.pro/assets/images/x/post.png",
                "scheduled_at_utc": "2026-07-20T15:00:00Z",
                "publish_state": "scheduled",
                "provider": "buffer",
            }
        ],
    }
    campaign_path.write_text(json.dumps(campaign, indent=2) + "\n", encoding="utf-8")

    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={
            "SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true",
            "SILVERMAN_X_PUBLICATION_ENABLED": "false",
        },
    )

    by_channel = {item.channel: item for item in result.items}
    assert by_channel["linkedin"].publication_state == DISPLAY_PENDING
    assert by_channel["linkedin"].blocked is False
    assert by_channel["x"].publication_state == DISPLAY_BLOCKED
    assert by_channel["x"].blocked is True


def test_schedule_visibility_http_uses_x_publication_environment(
    schedule_base: Path, monkeypatch: pytest.MonkeyPatch
):
    _write_campaign(schedule_base, variants=[])
    campaign_path = schedule_base / "metadata/campaigns" / f"{CAMPAIGN_ID}.json"
    campaign = json.loads(campaign_path.read_text(encoding="utf-8"))
    campaign["x_distribution"] = {
        "provider": "buffer",
        "posts": [
            {
                "x_post_id": "angle-01-principle",
                "angle": "principio",
                "text": "Texto X https://silverman.pro/post/",
                "source_public_url": "https://silverman.pro/post/",
                "public_image_url": "https://silverman.pro/assets/images/x/post.png",
                "scheduled_at_utc": "2026-07-20T15:00:00Z",
                "publish_state": "scheduled",
                "provider": "buffer",
            }
        ],
    }
    campaign_path.write_text(json.dumps(campaign, indent=2) + "\n", encoding="utf-8")
    monkeypatch.setenv("SILVERMAN_X_PUBLICATION_ENABLED", "true")
    monkeypatch.setenv("SILVERMAN_BUFFER_API_KEY", "secret-buffer-key")
    monkeypatch.setenv("SILVERMAN_BUFFER_X_CHANNEL_ID", "x-channel")

    client = TestClient(create_app(make_settings(schedule_base)))
    response = client.get(
        SCHEDULE_API,
        params={"year": 2026, "month": 7},
        headers=auth_header(),
    )

    assert response.status_code == 200
    body = response.json()
    x_item = next(item for item in body["items"] if item["channel"] == "x")
    assert x_item["publication_state"] == DISPLAY_PENDING
    assert x_item["blocked"] is False
    assert "secret-buffer-key" not in json.dumps(body)


def test_read_does_not_mutate_files(schedule_base: Path):
    _write_calendar(
        schedule_base,
        [_calendar_item("blog-july-19")],
    )
    _write_campaign(
        schedule_base,
        variants=[_variant("engineering-leadership")],
    )
    before = _snapshot_tree(schedule_base)
    first = get_flow_a_schedule_visibility(schedule_base, year=2026, month=7)
    after_first = _snapshot_tree(schedule_base)
    second = get_flow_a_schedule_visibility(schedule_base, year=2026, month=7)
    after_second = _snapshot_tree(schedule_base)
    assert before == after_first == after_second
    assert first.to_dict()["items"] == second.to_dict()["items"]


def test_http_happy_path_and_pending_supervision_unchanged(
    schedule_base: Path, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setenv("SILVERMAN_LINKEDIN_PUBLICATION_ENABLED", "true")
    _write_calendar(
        schedule_base,
        [
            _calendar_item("blog-july-19"),
            _calendar_item(
                "blog-completed",
                due_at_utc="2026-07-22T09:00:00Z",
                status="completed",
                title="Completed handoff post",
            ),
        ],
    )
    _write_campaign(
        schedule_base,
        variants=[
            _variant("engineering-leadership", publish_state="pending"),
            _variant(
                "queued-variant",
                publish_state="queued",
                scheduled_at_utc="2026-07-22T12:00:00Z",
            ),
        ],
    )
    client = TestClient(create_app(make_settings(schedule_base)))
    headers = auth_header()

    schedule = client.get(
        SCHEDULE_API, params={"year": 2026, "month": 7}, headers=headers
    )
    assert schedule.status_code == 200
    body = schedule.json()
    assert body["read_only"] is True
    assert body["year"] == 2026
    assert body["month"] == 7
    channels = {item["channel"] for item in body["items"]}
    assert channels == {"blog", "linkedin"}
    states = {item["publication_state"] for item in body["items"]}
    assert DISPLAY_PLANNED in states
    assert DISPLAY_COMPLETED in states
    assert DISPLAY_PENDING in states
    assert DISPLAY_QUEUED in states

    pending = client.get(PENDING_API, headers=headers)
    assert pending.status_code == 200
    pending_body = pending.json()
    assert len(pending_body["variants"]) == 1
    assert pending_body["variants"][0]["publish_state"] == "pending"
    assert pending_body["variants"][0]["variant_id"] == "engineering-leadership"


def test_schedule_editable_hints_and_fingerprint(schedule_base: Path):
    _write_calendar(
        schedule_base,
        [
            _calendar_item(
                "blog-editable",
                due_at_utc="2026-07-19T11:00:00Z",
                status="scheduled",
            ),
            _calendar_item(
                "blog-completed",
                due_at_utc="2026-07-22T09:00:00Z",
                status="completed",
            ),
        ],
    )
    _write_campaign(
        schedule_base,
        variants=[
            _variant("engineering-leadership", publish_state="pending"),
            _variant(
                "queued-variant",
                publish_state="queued",
                scheduled_at_utc="2026-07-21T16:00:00Z",
            ),
            _variant(
                "published-variant",
                publish_state="published",
                scheduled_at_utc="2026-07-10T12:00:00Z",
            ),
        ],
    )
    before = _snapshot_tree(schedule_base)
    result = get_flow_a_schedule_visibility(schedule_base, year=2026, month=7)
    after = _snapshot_tree(schedule_base)
    assert before == after
    assert result.calendar_fingerprint is not None
    assert len(result.calendar_fingerprint) == 64

    by_id = {item.item_id: item for item in result.items}
    assert by_id["blog:blog-editable"].schedule_editable is True
    assert by_id["blog:blog-editable"].schedule_edit_block_reason is None
    assert by_id["blog:blog-completed"].schedule_editable is False
    assert by_id["blog:blog-completed"].schedule_edit_block_reason == (
        "calendar_schedule_unsupported_state"
    )
    pending = by_id[f"linkedin:{CAMPAIGN_ID}:engineering-leadership"]
    assert pending.schedule_editable is True
    queued = by_id[f"linkedin:{CAMPAIGN_ID}:queued-variant"]
    assert queued.schedule_editable is True
    assert queued.schedule_edit_block_reason is None
    published = by_id[f"linkedin:{CAMPAIGN_ID}:published-variant"]
    assert published.schedule_editable is False
    # US-040B baseline fields remain present.
    assert pending.channel == "linkedin"
    assert pending.linkedin_api_published is False
    assert published.linkedin_api_published is True


def test_failed_linkedin_item_exposes_recovery_context(schedule_base: Path):
    _write_calendar(schedule_base, [])
    artifact = (
        schedule_base
        / "linkedin-posts/generated"
        / CAMPAIGN_ID
        / "technical-architect.md"
    )
    artifact.parent.mkdir(parents=True, exist_ok=True)
    artifact.write_text("Exact failed LinkedIn draft body\n", encoding="utf-8")
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "technical-architect",
                publish_state="failed",
                scheduled_at_utc="2026-07-30T14:00:00Z",
                artifact_relative_path=(
                    "linkedin-posts/generated/"
                    f"{CAMPAIGN_ID}/technical-architect.md"
                ),
                derivative_content_sha256="abc123",
                linkedin_publication={
                    "last_error_code": "linkedin_publish_api_error",
                    "http_status": None,
                    "last_failed_at": "2026-07-30T14:00:01Z",
                    "retryable": True,
                },
                linkedin_publication_attempts=[
                    {
                        "attempt_number": 1,
                        "outcome": "failed",
                    }
                ],
            ),
        ],
    )

    before = _snapshot_tree(schedule_base)
    result = get_flow_a_schedule_visibility(schedule_base, year=2026, month=7)
    after = _snapshot_tree(schedule_base)
    assert before == after

    item = result.items[0]
    assert item.publication_state == DISPLAY_FAILED
    assert item.schedule_editable is False
    assert item.failed_recovery is not None
    recovery = item.failed_recovery
    assert recovery["draft_content"] == "Exact failed LinkedIn draft body\n"
    assert recovery["last_error_code"] == "linkedin_publish_api_error"
    assert recovery["http_status"] is None
    assert recovery["recovery_classification"] == "uncertain"
    assert recovery["required_confirmation"] == "linkedin_post_absence_verified"
    assert recovery["publication_attempt_count"] == 1


def test_schedule_visibility_exposes_cancellation_context_and_reopen_eligible(
    schedule_base: Path,
):
    """US-040J: cancelled LinkedIn items include cancellation fields + reopen_eligible."""
    _write_calendar(schedule_base, [])
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "cancelled-pre-queue",
                publish_state="cancelled",
                scheduled_at_utc="2026-07-22T14:00:00Z",
                operator_supervision={
                    "last_action": "cancel",
                    "auto_queue_eligible": False,
                    "cancellation": {
                        "cancelled_at_utc": "2026-07-18T12:00:00Z",
                        "phase": "pre_queue",
                        "reason": "operator_choice",
                    },
                },
            ),
            _variant(
                "cancelled-recovery",
                publish_state="cancelled",
                scheduled_at_utc="2026-07-23T14:00:00Z",
                operator_supervision={
                    "last_action": "cancel",
                    "auto_queue_eligible": False,
                    "cancellation": {
                        "cancelled_at_utc": "2026-07-18T13:00:00Z",
                        "phase": "recovery",
                        "reason": "retry_budget_exhausted",
                    },
                },
                linkedin_recovery_history=[
                    {"action": "recovery_cancelled", "attempt_number": 3},
                ],
            ),
            _variant(
                "still-pending",
                publish_state="pending",
                scheduled_at_utc="2026-07-24T14:00:00Z",
            ),
        ],
    )

    result = get_flow_a_schedule_visibility(schedule_base, year=2026, month=7)
    by_id = {item.item_id: item for item in result.items}

    pre = by_id[f"linkedin:{CAMPAIGN_ID}:cancelled-pre-queue"]
    assert pre.publication_state == "cancelled"
    assert pre.cancelled_at_utc == "2026-07-18T12:00:00Z"
    assert pre.cancellation_phase == "pre_queue"
    assert pre.cancellation_reason == "operator_choice"
    assert pre.reopen_eligible is True
    assert pre.linkedin_api_published is False

    recovery = by_id[f"linkedin:{CAMPAIGN_ID}:cancelled-recovery"]
    assert recovery.publication_state == "cancelled"
    assert recovery.cancellation_phase == "recovery"
    assert recovery.reopen_eligible is False

    pending = by_id[f"linkedin:{CAMPAIGN_ID}:still-pending"]
    assert pending.reopen_eligible is None
    assert pending.cancelled_at_utc is None
    assert pending.cancellation_phase is None
    assert pending.cancellation_reason is None


def test_schedule_visibility_projects_cadence_conflict_true_and_false(
    schedule_base: Path,
):
    """US-087: cadence_conflict true only when scheduled_at hits US-020 72h gate."""
    from silverman_blog_linkedin.linkedin_publication_flow import (
        CADENCE_MINIMUM_INTERVAL,
        LINKEDIN_PUBLISH_BLOCKED_CADENCE,
    )

    _write_calendar(schedule_base, [])
    published_at = "2026-07-20T12:00:00Z"
    # published + 72h = 2026-07-23T12:00:00Z; conflict when scheduled_at is earlier.
    conflict_at = "2026-07-21T12:00:00Z"
    feasible_at = "2026-07-23T12:00:00Z"

    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "already-live",
                publish_state="published",
                scheduled_at_utc="2026-07-20T12:00:00Z",
                published_at=published_at,
                linkedin_post_urn="urn:li:share:cadence-test",
            ),
            _variant(
                "conflicted-pending",
                publish_state="pending",
                scheduled_at_utc=conflict_at,
            ),
            _variant(
                "feasible-pending",
                publish_state="pending",
                scheduled_at_utc=feasible_at,
            ),
            _variant(
                "conflicted-queued",
                publish_state="queued",
                scheduled_at_utc=conflict_at,
            ),
        ],
    )

    before = _snapshot_tree(schedule_base)
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    after = _snapshot_tree(schedule_base)
    assert before == after

    by_id = {item.item_id: item for item in result.items}
    conflicted = by_id[f"linkedin:{CAMPAIGN_ID}:conflicted-pending"]
    assert conflicted.cadence_conflict is True
    assert conflicted.cadence_conflict_code == LINKEDIN_PUBLISH_BLOCKED_CADENCE
    assert conflicted.cadence_earliest_feasible_at_utc == "2026-07-23T12:00:00Z"
    assert conflicted.publication_state == DISPLAY_PENDING

    feasible = by_id[f"linkedin:{CAMPAIGN_ID}:feasible-pending"]
    assert feasible.cadence_conflict is False
    assert feasible.cadence_conflict_code is None
    assert feasible.cadence_earliest_feasible_at_utc is None

    queued = by_id[f"linkedin:{CAMPAIGN_ID}:conflicted-queued"]
    assert queued.cadence_conflict is True
    assert queued.cadence_conflict_code == LINKEDIN_PUBLISH_BLOCKED_CADENCE

    live = by_id[f"linkedin:{CAMPAIGN_ID}:already-live"]
    assert live.linkedin_api_published is True
    assert live.cadence_conflict is False
    assert live.cadence_conflict_code is None
    assert live.cadence_earliest_feasible_at_utc is None

    # Interval constant shared with US-020 (no second engine).
    assert CADENCE_MINIMUM_INTERVAL.total_seconds() == 72 * 3600


def test_schedule_visibility_cadence_conflict_negatives_live_cancelled_failed_blog(
    schedule_base: Path,
):
    """US-087: Live / cancelled / failed / blog never get cadence_conflict true."""
    _write_calendar(
        schedule_base,
        [
            _calendar_item(
                "blog-planned",
                due_at_utc="2026-07-21T14:00:00Z",
                status="planned",
                title="Blog item",
            ),
        ],
    )
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "published-sibling",
                publish_state="published",
                scheduled_at_utc="2026-07-20T12:00:00Z",
                published_at="2026-07-20T12:00:00Z",
                linkedin_post_urn="urn:li:share:neg",
            ),
            _variant(
                "cancelled-near",
                publish_state="cancelled",
                scheduled_at_utc="2026-07-21T12:00:00Z",
            ),
            _variant(
                "failed-near",
                publish_state="failed",
                scheduled_at_utc="2026-07-21T13:00:00Z",
            ),
            _variant(
                "live-item",
                publish_state="published",
                scheduled_at_utc="2026-07-21T14:00:00Z",
                published_at="2026-07-21T14:00:00Z",
                linkedin_post_urn="urn:li:share:live2",
            ),
        ],
    )

    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    by_id = {item.item_id: item for item in result.items}

    for item_id in (
        f"linkedin:{CAMPAIGN_ID}:cancelled-near",
        f"linkedin:{CAMPAIGN_ID}:failed-near",
        f"linkedin:{CAMPAIGN_ID}:live-item",
        "blog:blog-planned",
    ):
        item = by_id[item_id]
        assert item.cadence_conflict is False, item_id
        assert item.cadence_conflict_code is None, item_id
        assert item.cadence_earliest_feasible_at_utc is None, item_id


def test_schedule_visibility_evidence_invalid_alone_is_not_cadence_conflict(
    schedule_base: Path,
):
    """US-087: published sibling with unparsable published_at ≠ cadence conflict."""
    _write_calendar(schedule_base, [])
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "bad-evidence",
                publish_state="published",
                scheduled_at_utc="2026-07-20T12:00:00Z",
                published_at="not-a-timestamp",
                linkedin_post_urn="urn:li:share:bad",
            ),
            _variant(
                "pending-near",
                publish_state="pending",
                scheduled_at_utc="2026-07-21T12:00:00Z",
            ),
        ],
    )
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    pending = next(i for i in result.items if i.variant_id == "pending-near")
    assert pending.cadence_conflict is False
    assert pending.cadence_conflict_code is None


def test_schedule_visibility_http_exposes_cadence_fields(
    schedule_base: Path, monkeypatch: pytest.MonkeyPatch
):
    """US-087: authenticated schedule-visibility JSON includes additive fields."""
    from silverman_blog_linkedin.linkedin_publication_flow import (
        LINKEDIN_PUBLISH_BLOCKED_CADENCE,
    )

    monkeypatch.setenv("SILVERMAN_LINKEDIN_PUBLICATION_ENABLED", "true")
    _write_calendar(schedule_base, [])
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "live",
                publish_state="published",
                scheduled_at_utc="2026-07-20T12:00:00Z",
                published_at="2026-07-20T12:00:00Z",
                linkedin_post_urn="urn:li:share:http",
            ),
            _variant(
                "conflicted",
                publish_state="pending",
                scheduled_at_utc="2026-07-21T12:00:00Z",
            ),
        ],
    )
    client = TestClient(create_app(make_settings(schedule_base)))
    response = client.get(
        SCHEDULE_API,
        params={"year": 2026, "month": 7},
        headers=auth_header(),
    )
    assert response.status_code == 200
    body = response.json()
    assert body["read_only"] is True
    conflicted = next(i for i in body["items"] if i["variant_id"] == "conflicted")
    assert conflicted["cadence_conflict"] is True
    assert conflicted["cadence_conflict_code"] == LINKEDIN_PUBLISH_BLOCKED_CADENCE
    assert conflicted["cadence_earliest_feasible_at_utc"] == "2026-07-23T12:00:00Z"


def test_schedule_visibility_projects_sequence_conflict_true_and_false(
    schedule_base: Path,
):
    """US-103: sequence_conflict when earlier sibling awaits publication."""
    from silverman_blog_linkedin.linkedin_publication_flow import (
        LINKEDIN_PUBLISH_BLOCKED_SEQUENCE,
        SEQUENCE_BLOCK_REASON_EARLIER_AWAITING,
    )

    _write_calendar(schedule_base, [])
    # Canonical order: technical-architect before short-provocative.
    due_later = "2026-07-21T12:00:00Z"
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "technical-architect",
                publish_state="pending",
                scheduled_at_utc="2026-07-20T12:00:00Z",
            ),
            _variant(
                "short-provocative",
                publish_state="pending",
                scheduled_at_utc=due_later,
            ),
            _variant(
                "engineering-leadership",
                publish_state="published",
                scheduled_at_utc="2026-07-18T12:00:00Z",
                published_at="2026-07-10T12:00:00Z",
                linkedin_post_urn="urn:li:share:seq-clear-earlier",
            ),
        ],
    )

    before = _snapshot_tree(schedule_base)
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    after = _snapshot_tree(schedule_base)
    assert before == after

    by_id = {item.item_id: item for item in result.items}
    blocked = by_id[f"linkedin:{CAMPAIGN_ID}:short-provocative"]
    assert blocked.sequence_conflict is True
    assert blocked.sequence_conflict_code == LINKEDIN_PUBLISH_BLOCKED_SEQUENCE
    assert blocked.sequence_blocking_variant_id == "technical-architect"
    assert blocked.sequence_block_reason == SEQUENCE_BLOCK_REASON_EARLIER_AWAITING
    assert blocked.publication_state == DISPLAY_PENDING
    # Cadence fields remain independently false (no recent published sibling within 72h).
    assert blocked.cadence_conflict is False

    earlier = by_id[f"linkedin:{CAMPAIGN_ID}:technical-architect"]
    assert earlier.sequence_conflict is False
    assert earlier.sequence_conflict_code is None
    assert earlier.sequence_blocking_variant_id is None
    assert earlier.sequence_block_reason is None

    clear = by_id[f"linkedin:{CAMPAIGN_ID}:engineering-leadership"]
    assert clear.linkedin_api_published is True
    assert clear.sequence_conflict is False


def test_schedule_visibility_sequence_conflict_queued_blocker_and_due_follower(
    schedule_base: Path,
):
    """US-103: queued earlier sibling blocks later due pending; id named."""
    from silverman_blog_linkedin.linkedin_publication_flow import (
        LINKEDIN_PUBLISH_BLOCKED_SEQUENCE,
        SEQUENCE_BLOCK_REASON_EARLIER_AWAITING,
    )

    _write_calendar(schedule_base, [])
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "technical-architect",
                publish_state="queued",
                scheduled_at_utc="2026-07-20T12:00:00Z",
            ),
            _variant(
                "short-provocative",
                publish_state="pending",
                scheduled_at_utc="2026-07-15T12:00:00Z",  # due / past
            ),
        ],
    )
    before = _snapshot_tree(schedule_base)
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    assert before == _snapshot_tree(schedule_base)

    blocked = next(i for i in result.items if i.variant_id == "short-provocative")
    assert blocked.sequence_conflict is True
    assert blocked.sequence_conflict_code == LINKEDIN_PUBLISH_BLOCKED_SEQUENCE
    assert blocked.sequence_blocking_variant_id == "technical-architect"
    assert blocked.sequence_block_reason == SEQUENCE_BLOCK_REASON_EARLIER_AWAITING


def test_schedule_visibility_sequence_clear_when_earlier_published_failed_cancelled(
    schedule_base: Path,
):
    """US-103: published/failed/cancelled earlier siblings do not sequence-block."""
    _write_calendar(schedule_base, [])
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "executive-recruiter",
                publish_state="published",
                scheduled_at_utc="2026-07-10T12:00:00Z",
                published_at="2026-07-10T12:00:00Z",
                linkedin_post_urn="urn:li:share:seq-pub",
            ),
            _variant(
                "engineering-leadership",
                publish_state="failed",
                scheduled_at_utc="2026-07-12T12:00:00Z",
            ),
            _variant(
                "technical-architect",
                publish_state="cancelled",
                scheduled_at_utc="2026-07-14T12:00:00Z",
            ),
            _variant(
                "short-provocative",
                publish_state="pending",
                scheduled_at_utc="2026-07-21T12:00:00Z",
            ),
        ],
    )
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    follower = next(i for i in result.items if i.variant_id == "short-provocative")
    assert follower.sequence_conflict is False
    assert follower.sequence_conflict_code is None
    assert follower.sequence_blocking_variant_id is None
    assert follower.sequence_block_reason is None


def test_schedule_visibility_sequence_conflict_negatives_live_cancelled_failed_blog(
    schedule_base: Path,
):
    """US-103: Live / cancelled / failed / blog never get sequence_conflict true."""
    _write_calendar(
        schedule_base,
        [
            _calendar_item(
                "blog-planned",
                due_at_utc="2026-07-21T14:00:00Z",
                status="planned",
                title="Blog item",
            ),
        ],
    )
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "technical-architect",
                publish_state="pending",
                scheduled_at_utc="2026-07-20T12:00:00Z",
            ),
            _variant(
                "cancelled-near",
                publish_state="cancelled",
                scheduled_at_utc="2026-07-21T12:00:00Z",
            ),
            _variant(
                "failed-near",
                publish_state="failed",
                scheduled_at_utc="2026-07-21T13:00:00Z",
            ),
            _variant(
                "live-item",
                publish_state="published",
                scheduled_at_utc="2026-07-21T14:00:00Z",
                published_at="2026-07-21T14:00:00Z",
                linkedin_post_urn="urn:li:share:seq-live",
            ),
        ],
    )
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    by_id = {item.item_id: item for item in result.items}
    for item_id in (
        f"linkedin:{CAMPAIGN_ID}:cancelled-near",
        f"linkedin:{CAMPAIGN_ID}:failed-near",
        f"linkedin:{CAMPAIGN_ID}:live-item",
        "blog:blog-planned",
    ):
        item = by_id[item_id]
        assert item.sequence_conflict is False, item_id
        assert item.sequence_conflict_code is None, item_id
        assert item.sequence_blocking_variant_id is None, item_id
        assert item.sequence_block_reason is None, item_id


def test_schedule_visibility_cadence_alone_is_not_sequence_conflict(
    schedule_base: Path,
):
    """US-103: cadence-infeasible alone must not set sequence_conflict."""
    from silverman_blog_linkedin.linkedin_publication_flow import (
        LINKEDIN_PUBLISH_BLOCKED_CADENCE,
    )

    _write_calendar(schedule_base, [])
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "already-live",
                publish_state="published",
                scheduled_at_utc="2026-07-20T12:00:00Z",
                published_at="2026-07-20T12:00:00Z",
                linkedin_post_urn="urn:li:share:cadence-only",
            ),
            _variant(
                "conflicted-pending",
                publish_state="pending",
                scheduled_at_utc="2026-07-21T12:00:00Z",
            ),
        ],
    )
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    pending = next(i for i in result.items if i.variant_id == "conflicted-pending")
    assert pending.cadence_conflict is True
    assert pending.cadence_conflict_code == LINKEDIN_PUBLISH_BLOCKED_CADENCE
    assert pending.sequence_conflict is False
    assert pending.sequence_conflict_code is None


def test_schedule_visibility_sequence_and_cadence_may_both_be_true(
    schedule_base: Path,
):
    """US-103: sequence and cadence projections are independent."""
    from silverman_blog_linkedin.linkedin_publication_flow import (
        LINKEDIN_PUBLISH_BLOCKED_CADENCE,
        LINKEDIN_PUBLISH_BLOCKED_SEQUENCE,
    )

    _write_calendar(schedule_base, [])
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "engineering-leadership",
                publish_state="published",
                scheduled_at_utc="2026-07-20T12:00:00Z",
                published_at="2026-07-20T12:00:00Z",
                linkedin_post_urn="urn:li:share:both",
            ),
            _variant(
                "technical-architect",
                publish_state="pending",
                scheduled_at_utc="2026-07-21T10:00:00Z",
            ),
            _variant(
                "short-provocative",
                publish_state="pending",
                scheduled_at_utc="2026-07-21T12:00:00Z",
            ),
        ],
    )
    result = get_flow_a_schedule_visibility(
        schedule_base,
        year=2026,
        month=7,
        environ={"SILVERMAN_LINKEDIN_PUBLICATION_ENABLED": "true"},
    )
    follower = next(i for i in result.items if i.variant_id == "short-provocative")
    assert follower.sequence_conflict is True
    assert follower.sequence_conflict_code == LINKEDIN_PUBLISH_BLOCKED_SEQUENCE
    assert follower.sequence_blocking_variant_id == "technical-architect"
    assert follower.cadence_conflict is True
    assert follower.cadence_conflict_code == LINKEDIN_PUBLISH_BLOCKED_CADENCE


def test_schedule_visibility_http_exposes_sequence_fields(
    schedule_base: Path, monkeypatch: pytest.MonkeyPatch
):
    """US-103: authenticated schedule-visibility JSON includes additive fields."""
    from silverman_blog_linkedin.linkedin_publication_flow import (
        LINKEDIN_PUBLISH_BLOCKED_SEQUENCE,
        SEQUENCE_BLOCK_REASON_EARLIER_AWAITING,
    )

    monkeypatch.setenv("SILVERMAN_LINKEDIN_PUBLICATION_ENABLED", "true")
    _write_calendar(schedule_base, [])
    _write_campaign(
        schedule_base,
        variants=[
            _variant(
                "technical-architect",
                publish_state="pending",
                scheduled_at_utc="2026-07-20T12:00:00Z",
            ),
            _variant(
                "short-provocative",
                publish_state="pending",
                scheduled_at_utc="2026-07-21T12:00:00Z",
            ),
        ],
    )
    client = TestClient(create_app(make_settings(schedule_base)))
    response = client.get(
        SCHEDULE_API,
        params={"year": 2026, "month": 7},
        headers=auth_header(),
    )
    assert response.status_code == 200
    body = response.json()
    assert body["read_only"] is True
    blocked = next(i for i in body["items"] if i["variant_id"] == "short-provocative")
    assert blocked["sequence_conflict"] is True
    assert blocked["sequence_conflict_code"] == LINKEDIN_PUBLISH_BLOCKED_SEQUENCE
    assert blocked["sequence_blocking_variant_id"] == "technical-architect"
    assert blocked["sequence_block_reason"] == SEQUENCE_BLOCK_REASON_EARLIER_AWAITING
