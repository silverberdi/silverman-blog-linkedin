"""US-115 campaign-level LinkedIn schedule repair tests."""

from __future__ import annotations

import json
from copy import deepcopy
from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from silverman_blog_linkedin.campaign_lifecycle import (
    ACTOR_WORKER,
    FLOW_A,
    STATE_DISTRIBUTION_SCHEDULED,
    read_campaign_metadata,
    write_campaign_metadata,
)
from silverman_blog_linkedin.linkedin_campaign_schedule_repair import (
    LINKEDIN_CAMPAIGN_REPAIR_FAILED_VARIANT_REQUIRES_RECOVERY,
    SUPERVISION_ACTION_REPAIR_CAMPAIGN_SCHEDULE,
    repair_linkedin_campaign_schedule,
)
from silverman_blog_linkedin.linkedin_publication_flow import (
    PUBLISH_STATE_FAILED,
    PUBLISH_STATE_PENDING,
    PUBLISH_STATE_PUBLISHED,
    PUBLISH_STATE_QUEUED,
)
from silverman_blog_linkedin.main import create_app
from tests.conftest import auth_header, create_full_layout, make_settings

CAMPAIGN_ID = "flow-a-2026-07-10-domain-first-is-not-anti-infrastructure"


def _base(tmp_path: Path) -> Path:
    create_full_layout(tmp_path)
    return tmp_path


def _campaign() -> dict:
    return {
        "campaign_id": CAMPAIGN_ID,
        "flow": FLOW_A,
        "state": STATE_DISTRIBUTION_SCHEDULED,
        "created_at": "2026-07-10T14:00:00Z",
        "updated_at": "2026-07-19T20:46:48Z",
        "source_public_url": (
            "https://silverman.pro/2026/07/10/"
            "domain-first-is-not-anti-infrastructure/"
        ),
        "variants": [
            {
                "variant": "executive-recruiter",
                "publish_state": PUBLISH_STATE_PUBLISHED,
                "scheduled_at_utc": "2026-07-17T18:33:39Z",
                "published_at": "2026-07-17T18:33:39Z",
                "linkedin_post_urn": "urn:li:share:first",
                "linkedin_publication": {
                    "provider": "linkedin_rest_posts",
                    "post_urn": "urn:li:share:first",
                    "published_at": "2026-07-17T18:33:39Z",
                    "http_status": 201,
                },
            },
            {
                "variant": "engineering-leadership",
                "publish_state": PUBLISH_STATE_PUBLISHED,
                "scheduled_at_utc": "2026-07-21T14:00:00Z",
                "published_at": "2026-07-21T14:00:03Z",
                "linkedin_post_urn": "urn:li:share:second",
                "linkedin_publication": {
                    "provider": "linkedin_rest_posts",
                    "post_urn": "urn:li:share:second",
                    "published_at": "2026-07-21T14:00:03Z",
                    "http_status": 201,
                },
            },
            {
                "variant": "technical-architect",
                "publish_state": PUBLISH_STATE_PENDING,
                "scheduled_at_utc": "2026-07-25T14:00:00Z",
                "operator_supervision": {
                    "last_action": "replan_cadence",
                    "auto_queue_eligible": False,
                    "reason": "cadence_conflict_replan",
                    "deferral_history": [],
                },
            },
            {
                "variant": "short-provocative",
                "publish_state": PUBLISH_STATE_PENDING,
                "scheduled_at_utc": "2026-08-17T15:02:00Z",
                "operator_supervision": {
                    "last_action": "defer",
                    "auto_queue_eligible": False,
                    "reason": "operator_deferred",
                    "deferral_history": [],
                },
            },
        ],
    }


def _write_campaign(base: Path, campaign: dict | None = None) -> None:
    write_campaign_metadata(base, CAMPAIGN_ID, campaign or _campaign())


def _by_variant(campaign: dict) -> dict[str, dict]:
    return {entry["variant"]: entry for entry in campaign["variants"]}


def test_campaign_schedule_repair_preview_does_not_mutate(tmp_path: Path):
    editorial_base = _base(tmp_path)
    _write_campaign(editorial_base)
    before = json.dumps(read_campaign_metadata(editorial_base, CAMPAIGN_ID), sort_keys=True)

    result = repair_linkedin_campaign_schedule(
        editorial_base,
        campaign_id=CAMPAIGN_ID,
        dry_run=True,
        operator_timezone="America/Bogota",
        now=datetime(2026, 8, 12, 13, 13, 0, tzinfo=timezone.utc),
    )

    assert result.status == "completed"
    assert result.metadata_written is False
    changed_or_confirmed = [
        row for row in result.targets if row.outcome in {"moved", "unchanged"}
    ]
    assert [row.variant_id for row in changed_or_confirmed] == [
        "technical-architect",
        "short-provocative",
    ]
    assert changed_or_confirmed[0].proposed_scheduled_at_utc == "2026-08-12T14:00:00Z"
    assert changed_or_confirmed[1].proposed_scheduled_at_utc == "2026-08-17T15:02:00Z"
    after = json.dumps(read_campaign_metadata(editorial_base, CAMPAIGN_ID), sort_keys=True)
    assert after == before


def test_campaign_schedule_repair_apply_releases_stale_pending_supervision(
    tmp_path: Path,
):
    editorial_base = _base(tmp_path)
    _write_campaign(editorial_base)

    result = repair_linkedin_campaign_schedule(
        editorial_base,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        operator_timezone="America/Bogota",
        actor="operator",
        source="authority_manager",
        reason="repair blocked sequence",
        now=datetime(2026, 8, 12, 13, 13, 0, tzinfo=timezone.utc),
    )

    assert result.status == "completed"
    assert result.metadata_written is True
    campaign = read_campaign_metadata(editorial_base, CAMPAIGN_ID)
    assert campaign is not None
    variants = _by_variant(campaign)
    assert variants["executive-recruiter"]["linkedin_post_urn"] == "urn:li:share:first"
    assert variants["engineering-leadership"]["publish_state"] == PUBLISH_STATE_PUBLISHED
    technical = variants["technical-architect"]
    short = variants["short-provocative"]
    assert technical["publish_state"] == PUBLISH_STATE_PENDING
    assert technical["scheduled_at_utc"] == "2026-08-12T14:00:00Z"
    assert technical["operator_supervision"]["last_action"] == (
        SUPERVISION_ACTION_REPAIR_CAMPAIGN_SCHEDULE
    )
    assert technical["operator_supervision"]["auto_queue_eligible"] is True
    assert technical["operator_supervision"]["deferral_history"][-1]["action"] == (
        SUPERVISION_ACTION_REPAIR_CAMPAIGN_SCHEDULE
    )
    assert short["scheduled_at_utc"] == "2026-08-17T15:02:00Z"
    assert short["operator_supervision"]["auto_queue_eligible"] is True


def test_campaign_schedule_repair_keeps_queued_publish_after_aligned(
    tmp_path: Path,
):
    editorial_base = _base(tmp_path)
    campaign = _campaign()
    variants = _by_variant(campaign)
    variants["technical-architect"]["publish_state"] = PUBLISH_STATE_QUEUED
    variants["technical-architect"]["publish_after_utc"] = "2026-07-25T14:00:00Z"
    _write_campaign(editorial_base, campaign)

    result = repair_linkedin_campaign_schedule(
        editorial_base,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        operator_timezone="America/Bogota",
        now=datetime(2026, 8, 12, 13, 13, 0, tzinfo=timezone.utc),
    )

    assert result.status == "completed"
    campaign = read_campaign_metadata(editorial_base, CAMPAIGN_ID)
    assert campaign is not None
    technical = _by_variant(campaign)["technical-architect"]
    assert technical["publish_state"] == PUBLISH_STATE_QUEUED
    assert technical["scheduled_at_utc"] == "2026-08-12T14:00:00Z"
    assert technical["publish_after_utc"] == "2026-08-12T14:00:00Z"


def test_campaign_schedule_repair_reports_failed_without_mutating_it(
    tmp_path: Path,
):
    editorial_base = _base(tmp_path)
    campaign = _campaign()
    variants = _by_variant(campaign)
    variants["technical-architect"]["publish_state"] = PUBLISH_STATE_FAILED
    variants["technical-architect"]["linkedin_publication"] = {
        "last_error_code": "linkedin_publish_api_error",
        "last_failed_at": "2026-07-25T14:00:03Z",
        "retryable": True,
        "http_status": 500,
    }
    before_failed = deepcopy(variants["technical-architect"])
    _write_campaign(editorial_base, campaign)

    result = repair_linkedin_campaign_schedule(
        editorial_base,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        operator_timezone="America/Bogota",
        now=datetime(2026, 8, 12, 13, 13, 0, tzinfo=timezone.utc),
    )

    assert result.status == "completed"
    failed_rows = [row for row in result.targets if row.outcome.startswith("skipped_failed")]
    assert failed_rows
    assert LINKEDIN_CAMPAIGN_REPAIR_FAILED_VARIANT_REQUIRES_RECOVERY in failed_rows[0].errors
    campaign_after = read_campaign_metadata(editorial_base, CAMPAIGN_ID)
    assert campaign_after is not None
    assert _by_variant(campaign_after)["technical-architect"] == before_failed


def test_campaign_schedule_repair_http_contract(tmp_path: Path):
    editorial_base = _base(tmp_path)
    _write_campaign(editorial_base)
    client = TestClient(create_app(make_settings(editorial_base)))

    response = client.post(
        "/repair-linkedin-campaign-schedule",
        headers=auth_header(),
        json={
            "campaign_id": CAMPAIGN_ID,
            "dry_run": True,
            "operator_timezone": "America/Bogota",
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["dry_run"] is True
    assert body["metadata_written"] is False
    assert body["targets"]
