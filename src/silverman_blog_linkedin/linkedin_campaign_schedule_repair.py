"""US-115: campaign-level LinkedIn schedule repair.

Repairs stale/deferred pending schedule metadata for one Flow A campaign without
publishing to LinkedIn. The worker remains the source of truth; dry-run is the
default operator path.
"""

from __future__ import annotations

from copy import deepcopy
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from silverman_blog_linkedin.campaign_lifecycle import (
    CAMPAIGN_METADATA_CONCURRENT_UPDATE,
    FLOW_A,
    campaign_metadata_content_fingerprint,
    normalize_scheduled_at_utc,
    read_campaign_metadata,
    write_campaign_metadata_cas,
)
from silverman_blog_linkedin.linkedin_distribution_schedule import AUDIENCE_SEQUENCE
from silverman_blog_linkedin.linkedin_publication_flow import (
    LINKEDIN_PUBLISH_CAMPAIGN_NOT_FOUND,
    LINKEDIN_PUBLISH_FLOW_NOT_ALLOWED,
    LINKEDIN_PUBLISH_INVALID_CAMPAIGN_STATE,
    LINKEDIN_PUBLISH_METADATA_WRITE_FAILED,
    PUBLICATION_ELIGIBLE_CAMPAIGN_STATES,
    PUBLISH_STATE_CANCELLED,
    PUBLISH_STATE_FAILED,
    PUBLISH_STATE_PENDING,
    PUBLISH_STATE_PUBLISHED,
    PUBLISH_STATE_QUEUED,
    _get_variant_metadata_map,
    _parse_utc,
)
from silverman_blog_linkedin.linkedin_schedule_feasibility import (
    LINKEDIN_SCHEDULE_NO_FEASIBLE_SLOT,
    find_feasible_slot_forward,
    iter_shift_forward_candidate_instants,
    resolve_schedule_operator_timezone,
)
from silverman_blog_linkedin.linkedin_supervision_flow import (
    SUPERVISION_ACTOR_OPERATOR,
    SUPERVISION_PHASE_POST_QUEUE,
    SUPERVISION_PHASE_PRE_QUEUE,
    _get_or_init_operator_supervision,
)
from silverman_blog_linkedin.local_day_density import local_day_key_for_utc
from silverman_blog_linkedin.run_metadata import utc_now_iso

__all__ = [
    "LINKEDIN_CAMPAIGN_REPAIR_NO_ELIGIBLE_VARIANTS",
    "LINKEDIN_CAMPAIGN_REPAIR_FAILED_VARIANT_REQUIRES_RECOVERY",
    "SUPERVISION_ACTION_REPAIR_CAMPAIGN_SCHEDULE",
    "LinkedInCampaignScheduleRepairResult",
    "CampaignRepairPlanRow",
    "repair_linkedin_campaign_schedule",
]

SUPERVISION_ACTION_REPAIR_CAMPAIGN_SCHEDULE = "repair_campaign_schedule"

LINKEDIN_CAMPAIGN_REPAIR_NO_ELIGIBLE_VARIANTS = (
    "linkedin_campaign_repair_no_eligible_variants"
)
LINKEDIN_CAMPAIGN_REPAIR_FAILED_VARIANT_REQUIRES_RECOVERY = (
    "linkedin_campaign_repair_failed_variant_requires_recovery"
)
LINKEDIN_CAMPAIGN_REPAIR_TARGET_INVALID = "linkedin_campaign_repair_target_invalid"

OUTCOME_MOVED = "moved"
OUTCOME_UNCHANGED = "unchanged"
OUTCOME_SKIPPED_PUBLISHED = "skipped_published"
OUTCOME_SKIPPED_CANCELLED = "skipped_cancelled"
OUTCOME_SKIPPED_FAILED = "skipped_failed_requires_recovery"
OUTCOME_FAILED = "failed"

_REPAIR_ELIGIBLE_STATES = frozenset({PUBLISH_STATE_PENDING, PUBLISH_STATE_QUEUED})


@dataclass
class CampaignRepairPlanRow:
    campaign_id: str
    variant_id: str
    publish_state: str | None = None
    previous_scheduled_at_utc: str | None = None
    proposed_scheduled_at_utc: str | None = None
    outcome: str = OUTCOME_FAILED
    reason: str | None = None
    errors: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class LinkedInCampaignScheduleRepairResult:
    status: str
    campaign_id: str
    dry_run: bool = True
    metadata_written: bool = False
    targets: list[CampaignRepairPlanRow] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    repair_action: str = SUPERVISION_ACTION_REPAIR_CAMPAIGN_SCHEDULE
    repaired_at_utc: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "status": self.status,
            "campaign_id": self.campaign_id,
            "dry_run": self.dry_run,
            "metadata_written": self.metadata_written,
            "targets": [row.to_dict() for row in self.targets],
            "errors": list(self.errors),
            "warnings": list(self.warnings),
            "repair_action": self.repair_action,
            "repaired_at_utc": self.repaired_at_utc,
        }


def _variant_sort_key(entry: dict[str, Any]) -> tuple[int, str]:
    variant = entry.get("variant")
    variant_id = variant if isinstance(variant, str) else ""
    try:
        order = AUDIENCE_SEQUENCE.index(variant_id)
    except ValueError:
        order = len(AUDIENCE_SEQUENCE)
    return order, variant_id


def _safe_normalized_schedule(entry: dict[str, Any]) -> str | None:
    raw = entry.get("scheduled_at_utc")
    if not isinstance(raw, str) or not raw.strip():
        return None
    try:
        return normalize_scheduled_at_utc(raw)
    except (TypeError, ValueError):
        return None


def _default_clock(entry: dict[str, Any], operator_timezone: str) -> tuple[int, int]:
    scheduled = _safe_normalized_schedule(entry)
    if scheduled:
        try:
            tz = ZoneInfo(operator_timezone)
            local = _parse_utc(scheduled).astimezone(tz)
            return local.hour, local.minute
        except (ZoneInfoNotFoundError, ValueError, TypeError, KeyError):
            pass
    return 8, 0


def _first_strategy_candidate_at_or_after(
    *,
    origin_utc: datetime,
    operator_timezone: str,
    default_hour: int,
    default_minute: int,
) -> datetime | None:
    try:
        return next(
            iter_shift_forward_candidate_instants(
                origin_utc=origin_utc,
                operator_timezone=operator_timezone,
                default_hour=default_hour,
                default_minute=default_minute,
            )
        )
    except (StopIteration, ZoneInfoNotFoundError, ValueError, TypeError, KeyError):
        return None


def _preferred_start_for_entry(
    entry: dict[str, Any],
    *,
    now: datetime,
    operator_timezone: str,
) -> datetime | None:
    default_hour, default_minute = _default_clock(entry, operator_timezone)
    scheduled = _safe_normalized_schedule(entry)
    if scheduled:
        scheduled_dt = _parse_utc(scheduled)
        if scheduled_dt > now:
            return scheduled_dt
    return _first_strategy_candidate_at_or_after(
        origin_utc=now,
        operator_timezone=operator_timezone,
        default_hour=default_hour,
        default_minute=default_minute,
    )


def _campaign_eligibility_errors(campaign: dict[str, Any] | None) -> list[str]:
    if campaign is None:
        return [LINKEDIN_PUBLISH_CAMPAIGN_NOT_FOUND]
    if campaign.get("flow") != FLOW_A:
        return [LINKEDIN_PUBLISH_FLOW_NOT_ALLOWED]
    if campaign.get("state") not in PUBLICATION_ELIGIBLE_CAMPAIGN_STATES:
        return [LINKEDIN_PUBLISH_INVALID_CAMPAIGN_STATE]
    return []


def _plan_repair(
    base_path: Path,
    campaign: dict[str, Any],
    *,
    campaign_id: str,
    operator_timezone: str,
    environ: dict[str, str] | None,
    now: datetime,
) -> tuple[list[CampaignRepairPlanRow], bool]:
    try:
        tz = ZoneInfo(operator_timezone)
    except (ZoneInfoNotFoundError, ValueError, TypeError, KeyError):
        return (
            [
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id="campaign",
                    outcome=OUTCOME_FAILED,
                    errors=[LINKEDIN_SCHEDULE_NO_FEASIBLE_SLOT],
                )
            ],
            False,
        )

    rows: list[CampaignRepairPlanRow] = []
    planned_counts: dict[str, int] = {}
    previous_accepted: datetime | None = None
    all_feasible = True
    eligible_count = 0

    for entry in sorted(
        [e for e in campaign.get("variants") or [] if isinstance(e, dict)],
        key=_variant_sort_key,
    ):
        variant_id = entry.get("variant")
        if not isinstance(variant_id, str) or not variant_id.strip():
            rows.append(
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id="unknown",
                    outcome=OUTCOME_FAILED,
                    errors=[LINKEDIN_CAMPAIGN_REPAIR_TARGET_INVALID],
                )
            )
            all_feasible = False
            continue
        variant_id = variant_id.strip()
        publish_state = entry.get("publish_state")
        publish_state_str = publish_state if isinstance(publish_state, str) else None
        previous_schedule = _safe_normalized_schedule(entry)

        if publish_state == PUBLISH_STATE_PUBLISHED:
            rows.append(
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id=variant_id,
                    publish_state=publish_state_str,
                    previous_scheduled_at_utc=previous_schedule,
                    proposed_scheduled_at_utc=previous_schedule,
                    outcome=OUTCOME_SKIPPED_PUBLISHED,
                    reason="already_published",
                )
            )
            published_at = entry.get("published_at")
            if isinstance(published_at, str) and published_at.strip():
                try:
                    previous_accepted = _parse_utc(published_at)
                except (TypeError, ValueError):
                    pass
            continue

        if publish_state == PUBLISH_STATE_FAILED:
            rows.append(
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id=variant_id,
                    publish_state=publish_state_str,
                    previous_scheduled_at_utc=previous_schedule,
                    proposed_scheduled_at_utc=previous_schedule,
                    outcome=OUTCOME_SKIPPED_FAILED,
                    reason="failed_publication_requires_recovery",
                    errors=[LINKEDIN_CAMPAIGN_REPAIR_FAILED_VARIANT_REQUIRES_RECOVERY],
                )
            )
            continue

        if publish_state == PUBLISH_STATE_CANCELLED:
            rows.append(
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id=variant_id,
                    publish_state=publish_state_str,
                    previous_scheduled_at_utc=previous_schedule,
                    proposed_scheduled_at_utc=previous_schedule,
                    outcome=OUTCOME_SKIPPED_CANCELLED,
                    reason="cancelled_not_reopened_by_repair",
                )
            )
            continue

        if publish_state not in _REPAIR_ELIGIBLE_STATES:
            rows.append(
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id=variant_id,
                    publish_state=publish_state_str,
                    previous_scheduled_at_utc=previous_schedule,
                    outcome=OUTCOME_FAILED,
                    errors=[LINKEDIN_CAMPAIGN_REPAIR_TARGET_INVALID],
                )
            )
            all_feasible = False
            continue

        eligible_count += 1
        preferred = _preferred_start_for_entry(
            entry,
            now=now,
            operator_timezone=operator_timezone,
        )
        if preferred is None:
            rows.append(
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id=variant_id,
                    publish_state=publish_state_str,
                    previous_scheduled_at_utc=previous_schedule,
                    outcome=OUTCOME_FAILED,
                    errors=[LINKEDIN_SCHEDULE_NO_FEASIBLE_SLOT],
                )
            )
            all_feasible = False
            continue

        default_hour, default_minute = _default_clock(entry, operator_timezone)
        chosen = find_feasible_slot_forward(
            base_path,
            campaign,
            preferred_utc=preferred,
            operator_timezone=operator_timezone,
            campaign_id=campaign_id,
            planned_counts=planned_counts,
            previous_accepted_utc=previous_accepted,
            enforce_stagger=True,
            default_hour=default_hour,
            default_minute=default_minute,
            environ=environ,
        )
        if chosen is None:
            rows.append(
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id=variant_id,
                    publish_state=publish_state_str,
                    previous_scheduled_at_utc=previous_schedule,
                    outcome=OUTCOME_FAILED,
                    errors=[LINKEDIN_SCHEDULE_NO_FEASIBLE_SLOT],
                )
            )
            all_feasible = False
            continue

        proposed = chosen.strftime("%Y-%m-%dT%H:%M:%SZ")
        day_key = local_day_key_for_utc(chosen, tz)
        planned_counts[day_key] = planned_counts.get(day_key, 0) + 1
        previous_accepted = chosen
        rows.append(
            CampaignRepairPlanRow(
                campaign_id=campaign_id,
                variant_id=variant_id,
                publish_state=publish_state_str,
                previous_scheduled_at_utc=previous_schedule,
                proposed_scheduled_at_utc=proposed,
                outcome=OUTCOME_UNCHANGED
                if proposed == previous_schedule
                else OUTCOME_MOVED,
                reason="strategy_aligned_schedule",
            )
        )

    if eligible_count == 0:
        return (
            rows
            + [
                CampaignRepairPlanRow(
                    campaign_id=campaign_id,
                    variant_id="campaign",
                    outcome=OUTCOME_FAILED,
                    errors=[LINKEDIN_CAMPAIGN_REPAIR_NO_ELIGIBLE_VARIANTS],
                )
            ],
            False,
        )
    return rows, all_feasible


def _apply_repair_to_entry(
    entry: dict[str, Any],
    *,
    row: CampaignRepairPlanRow,
    repaired_at: str,
    actor: str,
    source: str | None,
    reason: str | None,
) -> dict[str, Any]:
    updated = dict(entry)
    assert row.proposed_scheduled_at_utc is not None
    previous = row.previous_scheduled_at_utc
    publish_state = updated.get("publish_state")
    supervision = _get_or_init_operator_supervision(updated)
    history = supervision.get("deferral_history")
    if not isinstance(history, list):
        history = []
    audit: dict[str, Any] = {
        "action": SUPERVISION_ACTION_REPAIR_CAMPAIGN_SCHEDULE,
        "repaired_at_utc": repaired_at,
        "previous_scheduled_at_utc": previous,
        "new_scheduled_at_utc": row.proposed_scheduled_at_utc,
        "actor": actor,
        "outcome": row.outcome,
    }
    if source:
        audit["source"] = source
    if reason:
        audit["reason"] = reason
    history.append(audit)
    supervision["deferral_history"] = history
    supervision["last_action"] = SUPERVISION_ACTION_REPAIR_CAMPAIGN_SCHEDULE
    supervision["last_action_at_utc"] = repaired_at
    supervision["actor"] = actor
    if source:
        supervision["source"] = source
    if reason:
        supervision["reason"] = reason
    if publish_state == PUBLISH_STATE_QUEUED:
        supervision["phase"] = SUPERVISION_PHASE_POST_QUEUE
        updated["publish_after_utc"] = row.proposed_scheduled_at_utc
    else:
        supervision["phase"] = SUPERVISION_PHASE_PRE_QUEUE
        supervision["auto_queue_eligible"] = True
    updated["scheduled_at_utc"] = row.proposed_scheduled_at_utc
    updated["operator_supervision"] = supervision
    return updated


def repair_linkedin_campaign_schedule(
    base_path: Path,
    *,
    campaign_id: str,
    dry_run: bool = True,
    operator_timezone: str | None = None,
    actor: str | None = None,
    source: str | None = None,
    reason: str | None = None,
    environ: dict[str, str] | None = None,
    now: datetime | None = None,
) -> LinkedInCampaignScheduleRepairResult:
    normalized_campaign_id = campaign_id.strip()
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    else:
        current = current.astimezone(timezone.utc)
    resolved_actor = (
        actor.strip()
        if isinstance(actor, str) and actor.strip()
        else SUPERVISION_ACTOR_OPERATOR
    )
    resolved_source = source.strip() if isinstance(source, str) and source.strip() else None
    resolved_reason = reason.strip() if isinstance(reason, str) and reason.strip() else None
    tz_name = resolve_schedule_operator_timezone(
        operator_timezone=operator_timezone, environ=environ
    )

    campaign = read_campaign_metadata(base_path, normalized_campaign_id)
    eligibility_errors = _campaign_eligibility_errors(campaign)
    if eligibility_errors:
        return LinkedInCampaignScheduleRepairResult(
            status="failed",
            campaign_id=normalized_campaign_id,
            dry_run=dry_run,
            errors=eligibility_errors,
        )
    assert campaign is not None

    rows, all_feasible = _plan_repair(
        base_path,
        campaign,
        campaign_id=normalized_campaign_id,
        operator_timezone=tz_name,
        environ=environ,
        now=current,
    )
    move_rows = [
        row
        for row in rows
        if row.outcome in {OUTCOME_MOVED, OUTCOME_UNCHANGED}
        and row.proposed_scheduled_at_utc
        and row.publish_state in _REPAIR_ELIGIBLE_STATES
    ]
    failed_rows = [row for row in rows if row.outcome == OUTCOME_FAILED]
    if not all_feasible or failed_rows:
        return LinkedInCampaignScheduleRepairResult(
            status="failed",
            campaign_id=normalized_campaign_id,
            dry_run=dry_run,
            targets=rows,
            errors=[
                err
                for row in failed_rows
                for err in row.errors
            ]
            or [LINKEDIN_SCHEDULE_NO_FEASIBLE_SLOT],
        )

    if dry_run:
        return LinkedInCampaignScheduleRepairResult(
            status="completed",
            campaign_id=normalized_campaign_id,
            dry_run=True,
            targets=rows,
            metadata_written=False,
        )

    expected_fp = campaign_metadata_content_fingerprint(
        base_path, normalized_campaign_id
    )
    latest = read_campaign_metadata(base_path, normalized_campaign_id)
    if latest is None:
        return LinkedInCampaignScheduleRepairResult(
            status="failed",
            campaign_id=normalized_campaign_id,
            dry_run=False,
            targets=rows,
            errors=[LINKEDIN_PUBLISH_CAMPAIGN_NOT_FOUND],
        )
    latest_errors = _campaign_eligibility_errors(latest)
    if latest_errors:
        return LinkedInCampaignScheduleRepairResult(
            status="failed",
            campaign_id=normalized_campaign_id,
            dry_run=False,
            targets=rows,
            errors=latest_errors,
        )

    working = deepcopy(latest)
    metadata_map = _get_variant_metadata_map(working)
    repaired_at = utc_now_iso()
    by_variant = {row.variant_id: row for row in move_rows}
    for variant_id, row in by_variant.items():
        entry = metadata_map.get(variant_id)
        if entry is None or entry.get("publish_state") not in _REPAIR_ELIGIBLE_STATES:
            return LinkedInCampaignScheduleRepairResult(
                status="failed",
                campaign_id=normalized_campaign_id,
                dry_run=False,
                targets=rows,
                errors=[LINKEDIN_CAMPAIGN_REPAIR_TARGET_INVALID],
            )
        metadata_map[variant_id] = _apply_repair_to_entry(
            entry,
            row=row,
            repaired_at=repaired_at,
            actor=resolved_actor,
            source=resolved_source,
            reason=resolved_reason,
        )
    working["variants"] = list(metadata_map.values())
    write_result = write_campaign_metadata_cas(
        base_path,
        normalized_campaign_id,
        working,
        expected_fingerprint=expected_fp,
    )
    if not write_result.written:
        return LinkedInCampaignScheduleRepairResult(
            status="failed",
            campaign_id=normalized_campaign_id,
            dry_run=False,
            targets=rows,
            errors=[
                CAMPAIGN_METADATA_CONCURRENT_UPDATE
                if write_result.error_code == CAMPAIGN_METADATA_CONCURRENT_UPDATE
                else LINKEDIN_PUBLISH_METADATA_WRITE_FAILED
            ],
        )

    return LinkedInCampaignScheduleRepairResult(
        status="completed",
        campaign_id=normalized_campaign_id,
        dry_run=False,
        targets=rows,
        metadata_written=True,
        repaired_at_utc=repaired_at,
    )
