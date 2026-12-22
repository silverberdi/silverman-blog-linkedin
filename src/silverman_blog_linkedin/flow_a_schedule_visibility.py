"""Read-only Flow A schedule-visibility aggregation for console month view (US-040B).

Aggregates editorial-calendar blog items and Flow A LinkedIn variant schedules
for a requested UTC month. Does not mutate files or call LinkedIn/DeepSeek/ComfyUI/Git.
"""

from __future__ import annotations

import calendar
import json
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from silverman_blog_linkedin.campaign_lifecycle import (
    FLOW_A,
    METADATA_CAMPAIGNS_RELATIVE,
    CampaignLifecycleError,
    read_campaign_metadata,
    validate_campaign_id,
)
from silverman_blog_linkedin.editorial_calendar_plan import (
    CALENDAR_FILE_NOT_FOUND,
    CALENDAR_RELATIVE_PATH,
    CALENDAR_SCHEMA_INVALID,
    calendar_fingerprint,
    load_calendar,
)
from silverman_blog_linkedin.editorial_calendar_schedule_update import (
    CALENDAR_SCHEDULE_UNSUPPORTED_STATE,
    EDITABLE_SCHEDULE_STATUSES,
    TERMINAL_SCHEDULE_STATUSES,
)
from silverman_blog_linkedin.linkedin_config import load_linkedin_publication_settings
from silverman_blog_linkedin.linkedin_publication_flow import (
    LINKEDIN_PUBLISH_BLOCKED_CADENCE,
    LINKEDIN_PUBLISH_BLOCKED_SEQUENCE,
    RECOVERY_CLASS_REMEDIATION,
    RECOVERY_CLASS_UNCERTAIN,
    RECOVERY_CONFIRMATION_POST_ABSENCE_VERIFIED,
    RECOVERY_CONFIRMATION_REMEDIATION_COMPLETED,
    SEQUENCE_BLOCK_REASON_EARLIER_AWAITING,
    classify_linkedin_recovery,
    project_cadence_conflict_at,
    project_sequence_conflict,
)
from silverman_blog_linkedin.linkedin_supervision_flow import (
    cancellation_phase_for_entry,
    is_reopen_eligible_variant,
)
from silverman_blog_linkedin.linkedin_variant_pending_supervision import (
    CAMPAIGN_FILE_INVALID,
    CAMPAIGN_FILE_PATH_OUTSIDE_SOURCE,
    CAMPAIGN_ID_FILENAME_MISMATCH,
    CAMPAIGN_ID_INVALID,
    CAMPAIGNS_DIRECTORY_INVALID,
    CAMPAIGNS_DIRECTORY_NOT_FOUND,
    CAMPAIGNS_SOURCE,
    CALENDAR_SOURCE,
    KNOWN_PUBLISH_STATES,
    LINKEDIN_PUBLISH_STATE_INVALID,
    LINKEDIN_VARIANT_INVALID,
    LINKEDIN_VARIANTS_INVALID,
    PUBLISH_STATE_FAILED,
    PUBLISH_STATE_PENDING,
    STATUS_OK,
    STATUS_PARTIAL,
    SupervisionIssue,
    _optional_http_status,
    _optional_str,
    _safe_artifact_identifier,
    _supervision_context,
)
from silverman_blog_linkedin.run_metadata import utc_now_iso
from silverman_blog_linkedin.x_publication_config import load_x_publication_settings
from silverman_blog_linkedin.x_publication_control import load_x_publication_control

CHANNEL_BLOG = "blog"
CHANNEL_LINKEDIN = "linkedin"
CHANNEL_X = "x"

# Operator-facing display vocabulary (does not invent new LinkedIn publish_state values).
DISPLAY_PLANNED = "planned"
DISPLAY_PENDING = "pending"
DISPLAY_QUEUED = "queued"
DISPLAY_PUBLISHED = "published"
DISPLAY_COMPLETED = "completed"  # Blog channel: calendar completed / published on blog (not LinkedIn API).
DISPLAY_DEFERRED = "deferred"
DISPLAY_CANCELLED = "cancelled"
DISPLAY_BLOCKED = "blocked"
DISPLAY_FAILED = "failed"

DISPLAY_STATES = frozenset(
    {
        DISPLAY_PLANNED,
        DISPLAY_PENDING,
        DISPLAY_QUEUED,
        DISPLAY_PUBLISHED,
        DISPLAY_COMPLETED,
        DISPLAY_DEFERRED,
        DISPLAY_CANCELLED,
        DISPLAY_BLOCKED,
        DISPLAY_FAILED,
    }
)

BLOG_STATUS_PLANNED_LIKE = frozenset(
    {"planned", "scheduled", "due", "in_progress", "skipped"}
)
BLOG_STATUS_FAILED = "failed"
BLOG_STATUS_COMPLETED = "completed"

YEAR_MONTH_INVALID = "year_month_invalid"
SCHEDULE_EDIT_BLOCK_NOT_PENDING = "linkedin_supervision_variant_not_pending"

# US-087: not-yet-Live LinkedIn states eligible for cadence-conflict projection.
_CADENCE_CONFLICT_ELIGIBLE_PUBLISH_STATES = frozenset({"pending", "queued"})

# US-103: not-yet-Live LinkedIn states eligible for sequence-conflict projection.
_SEQUENCE_CONFLICT_ELIGIBLE_PUBLISH_STATES = frozenset({"pending", "queued"})


@dataclass(frozen=True)
class ScheduleVisibilityItem:
    item_id: str
    channel: str
    campaign_id: str | None
    variant_id: str | None
    title: str | None
    audience: str | None
    scheduled_at_utc: str | None
    publication_state: str
    source_state: str | None
    blocked: bool
    critical: bool
    linkedin_api_published: bool
    calendar_item_id: str | None = None
    schedule_editable: bool = False
    schedule_edit_block_reason: str | None = None
    # US-040J additive cancellation context (LinkedIn cancelled items; nullable).
    cancelled_at_utc: str | None = None
    cancellation_phase: str | None = None
    cancellation_reason: str | None = None
    reopen_eligible: bool | None = None
    # US-086 optional Live re-open verification (non-credential URN only).
    linkedin_post_urn: str | None = None
    # US-087 cadence-conflict projection (read-only; cadence-only at scheduled_at_utc).
    cadence_conflict: bool = False
    cadence_conflict_code: str | None = None
    cadence_earliest_feasible_at_utc: str | None = None
    # US-103 sequence-conflict projection (read-only; awaiting earlier sibling).
    sequence_conflict: bool = False
    sequence_conflict_code: str | None = None
    sequence_blocking_variant_id: str | None = None
    sequence_block_reason: str | None = None
    # US-114 recovery assistance for failed LinkedIn publications (secret-safe).
    failed_recovery: dict[str, Any] | None = None
    # US-117 X/Buffer context (secret-safe).
    x_post_id: str | None = None
    x_provider: str | None = None
    x_text: str | None = None
    x_source_public_url: str | None = None
    x_public_image_url: str | None = None
    x_buffer_post_id: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def _linkedin_post_urn_from_entry(entry: dict[str, Any]) -> str | None:
    """Return stored LinkedIn post URN when present (secret-safe identity only)."""
    urn = _optional_str(entry.get("linkedin_post_urn"))
    if urn:
        return urn
    evidence = entry.get("linkedin_publication")
    if isinstance(evidence, dict):
        return _optional_str(evidence.get("linkedin_post_urn")) or _optional_str(
            evidence.get("post_urn")
        )
    return None


def _campaign_public_url(campaign: dict[str, Any]) -> str | None:
    url = _optional_str(campaign.get("source_public_url"))
    if url:
        return url
    blog_publish = campaign.get("blog_publish")
    if isinstance(blog_publish, dict):
        return _optional_str(blog_publish.get("public_url"))
    return None


def _safe_read_artifact_text(
    base_path: Path,
    artifact_relative_path: str | None,
) -> tuple[str | None, str | None]:
    if not artifact_relative_path:
        return None, "artifact_relative_path_missing"
    candidate = (base_path / artifact_relative_path).resolve()
    base_resolved = base_path.resolve()
    try:
        candidate.relative_to(base_resolved)
    except ValueError:
        return None, "artifact_path_outside_base"
    if not candidate.is_file():
        return None, "artifact_file_missing"
    try:
        return candidate.read_text(encoding="utf-8"), None
    except UnicodeDecodeError:
        return None, "artifact_not_utf8"
    except OSError:
        return None, "artifact_read_failed"


def _failed_recovery_required_confirmation(
    classification: str | None,
) -> str | None:
    if classification == RECOVERY_CLASS_UNCERTAIN:
        return RECOVERY_CONFIRMATION_POST_ABSENCE_VERIFIED
    if classification == RECOVERY_CLASS_REMEDIATION:
        return RECOVERY_CONFIRMATION_REMEDIATION_COMPLETED
    return None


def _failed_recovery_context(
    base_path: Path,
    campaign: dict[str, Any],
    entry: dict[str, Any],
) -> dict[str, Any] | None:
    evidence = entry.get("linkedin_publication")
    if not isinstance(evidence, dict):
        evidence = {}
    last_error_code = _optional_str(evidence.get("last_error_code"))
    http_status = _optional_http_status(evidence.get("http_status"))
    recovery_classification = (
        classify_linkedin_recovery(last_error_code, http_status)
        if last_error_code
        else None
    )
    draft_content, draft_unavailable_reason = _safe_read_artifact_text(
        base_path,
        _optional_str(entry.get("artifact_relative_path")),
    )
    attempts = entry.get("linkedin_publication_attempts")
    attempt_count = len(attempts) if isinstance(attempts, list) else None
    return {
        "recovery_classification": recovery_classification,
        "required_confirmation": _failed_recovery_required_confirmation(
            recovery_classification
        ),
        "last_error_code": last_error_code,
        "http_status": http_status,
        "last_failed_at": _optional_str(evidence.get("last_failed_at")),
        "retryable": evidence.get("retryable") if isinstance(evidence.get("retryable"), bool) else None,
        "publication_attempt_count": attempt_count,
        "source_public_url": _campaign_public_url(campaign),
        "draft_content": draft_content,
        "draft_unavailable_reason": draft_unavailable_reason,
        "artifact_relative_path": _optional_str(entry.get("artifact_relative_path")),
        "derivative_content_sha256": _optional_str(
            entry.get("derivative_content_sha256")
        ),
    }


@dataclass(frozen=True)
class ScheduleVisibilityResult:
    status: str
    observed_at_utc: str
    read_only: bool
    year: int
    month: int
    from_utc: str
    to_utc: str
    linkedin_publication_enabled: bool
    items: list[ScheduleVisibilityItem] = field(default_factory=list)
    issues: list[SupervisionIssue] = field(default_factory=list)
    calendar_fingerprint: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "status": self.status,
            "observed_at_utc": self.observed_at_utc,
            "read_only": self.read_only,
            "year": self.year,
            "month": self.month,
            "from_utc": self.from_utc,
            "to_utc": self.to_utc,
            "linkedin_publication_enabled": self.linkedin_publication_enabled,
            "calendar_fingerprint": self.calendar_fingerprint,
            "items": [item.to_dict() for item in self.items],
            "issues": [item.to_dict() for item in self.issues],
        }


def _parse_utc(value: str | None) -> datetime | None:
    if not value or not isinstance(value, str):
        return None
    text = value.strip()
    if not text:
        return None
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def month_window_utc(year: int, month: int) -> tuple[datetime, datetime]:
    """Return inclusive-start / exclusive-end UTC bounds for a calendar month."""
    if year < 1 or year > 9999 or month < 1 or month > 12:
        raise ValueError(YEAR_MONTH_INVALID)
    start = datetime(year, month, 1, 0, 0, 0, tzinfo=timezone.utc)
    if month == 12:
        end = datetime(year + 1, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    else:
        end = datetime(year, month + 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    return start, end


def _in_month(scheduled_at_utc: str | None, start: datetime, end: datetime) -> bool:
    parsed = _parse_utc(scheduled_at_utc)
    if parsed is None:
        return False
    return start <= parsed < end


def _resolved_campaigns_directory(
    base_path: Path, issues: list[SupervisionIssue]
) -> Path | None:
    try:
        base_resolved = base_path.resolve(strict=True)
        candidate = base_path / METADATA_CAMPAIGNS_RELATIVE
        resolved = candidate.resolve(strict=True)
    except FileNotFoundError:
        issues.append(
            SupervisionIssue(CAMPAIGNS_SOURCE, None, CAMPAIGNS_DIRECTORY_NOT_FOUND)
        )
        return None
    except OSError:
        issues.append(
            SupervisionIssue(CAMPAIGNS_SOURCE, None, CAMPAIGNS_DIRECTORY_INVALID)
        )
        return None

    try:
        resolved.relative_to(base_resolved)
    except ValueError:
        issues.append(
            SupervisionIssue(CAMPAIGNS_SOURCE, None, CAMPAIGNS_DIRECTORY_INVALID)
        )
        return None
    if not resolved.is_dir():
        issues.append(
            SupervisionIssue(CAMPAIGNS_SOURCE, None, CAMPAIGNS_DIRECTORY_INVALID)
        )
        return None
    return resolved


def _direct_json_entries(
    directory: Path, issues: list[SupervisionIssue]
) -> list[Path]:
    try:
        entries = sorted(directory.iterdir(), key=lambda path: path.name)
    except OSError:
        issues.append(
            SupervisionIssue(CAMPAIGNS_SOURCE, None, CAMPAIGN_FILE_INVALID)
        )
        return []

    accepted: list[Path] = []
    for entry in entries:
        if entry.suffix != ".json":
            continue
        identifier = _safe_artifact_identifier(entry)
        try:
            resolved = entry.resolve(strict=True)
            resolved.relative_to(directory)
        except (FileNotFoundError, OSError, ValueError):
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE, identifier, CAMPAIGN_FILE_PATH_OUTSIDE_SOURCE
                )
            )
            continue
        if not resolved.is_file():
            issues.append(
                SupervisionIssue(CAMPAIGNS_SOURCE, identifier, CAMPAIGN_FILE_INVALID)
            )
            continue
        accepted.append(entry)
    return accepted


def _blog_schedule_editability(
    status: str | None,
) -> tuple[bool, str | None]:
    if status is None:
        return False, CALENDAR_SCHEDULE_UNSUPPORTED_STATE
    if status in TERMINAL_SCHEDULE_STATUSES:
        return False, CALENDAR_SCHEDULE_UNSUPPORTED_STATE
    if status in EDITABLE_SCHEDULE_STATUSES:
        return True, None
    return False, CALENDAR_SCHEDULE_UNSUPPORTED_STATE


def _linkedin_schedule_editability(publish_state: str) -> tuple[bool, str | None]:
    # US-084: Scheduled (pending) and Waiting to send (queued) are schedule-editable.
    if publish_state in (PUBLISH_STATE_PENDING, DISPLAY_QUEUED):
        return True, None
    return False, SCHEDULE_EDIT_BLOCK_NOT_PENDING


def _cadence_conflict_fields(
    campaign: dict[str, Any],
    *,
    publish_state: str,
    scheduled_at_utc: str | None,
    linkedin_api_published: bool,
) -> tuple[bool, str | None, str | None]:
    """US-087 additive cadence projection for schedule-visibility LinkedIn rows.

    Returns (cadence_conflict, cadence_conflict_code, cadence_earliest_feasible_at_utc).
    Live / cancelled / failed / missing schedule → false/null. Cadence-only.
    """
    if linkedin_api_published or publish_state not in _CADENCE_CONFLICT_ELIGIBLE_PUBLISH_STATES:
        return False, None, None
    evaluation_at = _parse_utc(scheduled_at_utc)
    if evaluation_at is None:
        return False, None, None
    projection = project_cadence_conflict_at(campaign, evaluation_at=evaluation_at)
    if not projection.cadence_conflict:
        return False, None, None
    code = projection.cadence_conflict_code or LINKEDIN_PUBLISH_BLOCKED_CADENCE
    return True, code, projection.cadence_earliest_feasible_at_utc


def _sequence_conflict_fields(
    campaign: dict[str, Any],
    *,
    variant_id: str,
    publish_state: str,
    linkedin_api_published: bool,
) -> tuple[bool, str | None, str | None, str | None]:
    """US-103 additive sequence projection for schedule-visibility LinkedIn rows.

    Returns (sequence_conflict, sequence_conflict_code,
    sequence_blocking_variant_id, sequence_block_reason).
    Live / cancelled / failed → false/null. Sequence-only (not cadence).
    """
    if linkedin_api_published or publish_state not in _SEQUENCE_CONFLICT_ELIGIBLE_PUBLISH_STATES:
        return False, None, None, None
    projection = project_sequence_conflict(campaign, variant_id)
    if not projection.sequence_conflict:
        return False, None, None, None
    code = projection.sequence_conflict_code or LINKEDIN_PUBLISH_BLOCKED_SEQUENCE
    reason = projection.sequence_block_reason or SEQUENCE_BLOCK_REASON_EARLIER_AWAITING
    return True, code, projection.sequence_blocking_variant_id, reason


def _map_blog_display_state(status: str | None) -> tuple[str, bool, bool]:
    """Return (publication_state, blocked, critical) for a calendar item."""
    if status == BLOG_STATUS_FAILED:
        return DISPLAY_FAILED, False, True
    if status == BLOG_STATUS_COMPLETED:
        # Distinct from LinkedIn DISPLAY_PUBLISHED (API evidence); blog channel stays
        # linkedin_api_published=false at item construction.
        return DISPLAY_COMPLETED, False, False
    if status in BLOG_STATUS_PLANNED_LIKE or status is None:
        return DISPLAY_PLANNED, False, False
    return DISPLAY_PLANNED, False, False


def _map_linkedin_display_state(
    *,
    publish_state: str,
    last_action: str | None,
    auto_queue_eligible: bool | None,
    publication_enabled: bool,
) -> tuple[str, bool, bool, bool]:
    """Return (publication_state, blocked, critical, linkedin_api_published)."""
    if publish_state == "published":
        return DISPLAY_PUBLISHED, False, False, True
    if publish_state == "cancelled":
        return DISPLAY_CANCELLED, False, False, False
    if publish_state == PUBLISH_STATE_FAILED:
        return DISPLAY_FAILED, False, True, False
    if publish_state == "queued":
        blocked = not publication_enabled
        display = DISPLAY_BLOCKED if blocked else DISPLAY_QUEUED
        return display, blocked, blocked, False
    if publish_state == PUBLISH_STATE_PENDING:
        deferred = last_action == "defer" or auto_queue_eligible is False
        if deferred:
            return DISPLAY_DEFERRED, False, False, False
        blocked = not publication_enabled
        if blocked:
            return DISPLAY_BLOCKED, True, True, False
        return DISPLAY_PENDING, False, False, False
    return DISPLAY_PENDING, False, False, False


def _load_blog_items(
    base_path: Path,
    *,
    start: datetime,
    end: datetime,
    issues: list[SupervisionIssue],
) -> list[ScheduleVisibilityItem]:
    calendar_doc, errors = load_calendar(base_path)
    if calendar_doc is None:
        reason = errors[0] if errors else CALENDAR_SCHEMA_INVALID
        issues.append(SupervisionIssue(CALENDAR_SOURCE, "calendar_store", reason))
        return []

    raw_items = calendar_doc.get("items", [])
    if not isinstance(raw_items, list):
        issues.append(
            SupervisionIssue(CALENDAR_SOURCE, "calendar_store", CALENDAR_SCHEMA_INVALID)
        )
        return []

    items: list[ScheduleVisibilityItem] = []
    for entry in raw_items:
        if not isinstance(entry, dict):
            continue
        item_id = _optional_str(entry.get("item_id"))
        due_at = _optional_str(entry.get("due_at_utc"))
        if not item_id or not _in_month(due_at, start, end):
            continue
        status = _optional_str(entry.get("status"))
        publication_state, blocked, critical = _map_blog_display_state(status)
        title = _optional_str(entry.get("title"))
        schedule_editable, block_reason = _blog_schedule_editability(status)
        items.append(
            ScheduleVisibilityItem(
                item_id=f"blog:{item_id}",
                channel=CHANNEL_BLOG,
                campaign_id=_optional_str(entry.get("campaign_id")),
                variant_id=None,
                title=title,
                audience=_optional_str(entry.get("target_audience")),
                scheduled_at_utc=due_at,
                publication_state=publication_state,
                source_state=status,
                blocked=blocked,
                critical=critical,
                linkedin_api_published=False,
                calendar_item_id=item_id,
                schedule_editable=schedule_editable,
                schedule_edit_block_reason=block_reason,
            )
        )
    return items


def _linkedin_rows_from_campaign(
    base_path: Path,
    campaign: dict[str, Any],
    *,
    campaign_id: str,
    start: datetime,
    end: datetime,
    publication_enabled: bool,
    issues: list[SupervisionIssue],
) -> list[ScheduleVisibilityItem]:
    variants_raw = campaign.get("variants")
    if variants_raw is None:
        return []
    if not isinstance(variants_raw, list):
        issues.append(
            SupervisionIssue(CAMPAIGNS_SOURCE, campaign_id, LINKEDIN_VARIANTS_INVALID)
        )
        return []

    rows: list[ScheduleVisibilityItem] = []
    for index, entry in enumerate(variants_raw):
        if not isinstance(entry, dict):
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE,
                    f"{campaign_id}#{index}",
                    LINKEDIN_VARIANT_INVALID,
                )
            )
            continue

        variant_id = entry.get("variant")
        if not isinstance(variant_id, str) or not variant_id.strip():
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE,
                    f"{campaign_id}#{index}",
                    LINKEDIN_VARIANT_INVALID,
                )
            )
            continue

        publish_state = entry.get("publish_state")
        if publish_state is None:
            continue
        if not isinstance(publish_state, str) or publish_state not in KNOWN_PUBLISH_STATES:
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE,
                    f"{campaign_id}:{variant_id}",
                    LINKEDIN_PUBLISH_STATE_INVALID,
                )
            )
            continue

        scheduled_at = _optional_str(entry.get("scheduled_at_utc"))
        if not _in_month(scheduled_at, start, end):
            continue

        last_action, auto_queue_eligible, _reason = _supervision_context(entry)
        (
            publication_state,
            blocked,
            critical,
            linkedin_api_published,
        ) = _map_linkedin_display_state(
            publish_state=publish_state,
            last_action=last_action,
            auto_queue_eligible=auto_queue_eligible,
            publication_enabled=publication_enabled,
        )

        # Surface failed publish evidence as critical without inventing success.
        if publish_state == PUBLISH_STATE_FAILED:
            evidence = entry.get("linkedin_publication")
            if isinstance(evidence, dict):
                _ = _optional_http_status(evidence.get("http_status"))

        # The campaign metadata is the identity-bearing source for the article
        # title. Variant artifacts can be stale or copied from another source;
        # letting them win makes the calendar appear to belong to a different
        # row even when campaign_id is correct.
        title = (
            _optional_str(campaign.get("title"))
            or _optional_str(campaign.get("article_title"))
            or _optional_str(entry.get("article_title"))
            or _optional_str(campaign.get("public_slug"))
            or _optional_str(entry.get("audience"))
            or variant_id
        )
        schedule_editable, block_reason = _linkedin_schedule_editability(publish_state)
        cancelled_at_utc: str | None = None
        cancellation_phase: str | None = None
        cancellation_reason: str | None = None
        reopen_eligible: bool | None = None
        if publish_state == "cancelled":
            cancellation_phase = cancellation_phase_for_entry(entry)
            supervision = entry.get("operator_supervision")
            if isinstance(supervision, dict):
                cancellation = supervision.get("cancellation")
                if isinstance(cancellation, dict):
                    cancelled_at_utc = _optional_str(cancellation.get("cancelled_at_utc"))
                    cancellation_reason = _optional_str(cancellation.get("reason"))
            reopen_eligible = is_reopen_eligible_variant(entry)
        linkedin_post_urn = (
            _linkedin_post_urn_from_entry(entry) if linkedin_api_published else None
        )
        (
            cadence_conflict,
            cadence_conflict_code,
            cadence_earliest_feasible_at_utc,
        ) = _cadence_conflict_fields(
            campaign,
            publish_state=publish_state,
            scheduled_at_utc=scheduled_at,
            linkedin_api_published=linkedin_api_published,
        )
        (
            sequence_conflict,
            sequence_conflict_code,
            sequence_blocking_variant_id,
            sequence_block_reason,
        ) = _sequence_conflict_fields(
            campaign,
            variant_id=variant_id,
            publish_state=publish_state,
            linkedin_api_published=linkedin_api_published,
        )
        failed_recovery = (
            _failed_recovery_context(base_path, campaign, entry)
            if publish_state == PUBLISH_STATE_FAILED
            else None
        )
        rows.append(
            ScheduleVisibilityItem(
                item_id=f"linkedin:{campaign_id}:{variant_id}",
                channel=CHANNEL_LINKEDIN,
                campaign_id=campaign_id,
                variant_id=variant_id,
                title=title,
                audience=_optional_str(entry.get("audience")),
                scheduled_at_utc=scheduled_at,
                publication_state=publication_state,
                source_state=publish_state,
                blocked=blocked,
                critical=critical,
                linkedin_api_published=linkedin_api_published,
                calendar_item_id=None,
                schedule_editable=schedule_editable,
                schedule_edit_block_reason=block_reason,
                cancelled_at_utc=cancelled_at_utc,
                cancellation_phase=cancellation_phase,
                cancellation_reason=cancellation_reason,
                reopen_eligible=reopen_eligible,
                linkedin_post_urn=linkedin_post_urn,
                cadence_conflict=cadence_conflict,
                cadence_conflict_code=cadence_conflict_code,
                cadence_earliest_feasible_at_utc=cadence_earliest_feasible_at_utc,
                sequence_conflict=sequence_conflict,
                sequence_conflict_code=sequence_conflict_code,
                sequence_blocking_variant_id=sequence_blocking_variant_id,
                sequence_block_reason=sequence_block_reason,
                failed_recovery=failed_recovery,
            )
        )
    return rows


def _load_linkedin_items(
    base_path: Path,
    *,
    start: datetime,
    end: datetime,
    publication_enabled: bool,
    issues: list[SupervisionIssue],
) -> list[ScheduleVisibilityItem]:
    directory = _resolved_campaigns_directory(base_path, issues)
    if directory is None:
        return []

    rows: list[ScheduleVisibilityItem] = []
    for path in _direct_json_entries(directory, issues):
        artifact_identifier = _safe_artifact_identifier(path)
        filename_id = path.stem
        try:
            validate_campaign_id(filename_id)
        except CampaignLifecycleError:
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE, artifact_identifier, CAMPAIGN_ID_INVALID
                )
            )
            continue

        try:
            raw = path.read_text(encoding="utf-8")
            parsed = json.loads(raw)
        except (OSError, json.JSONDecodeError, UnicodeDecodeError):
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE, artifact_identifier, CAMPAIGN_FILE_INVALID
                )
            )
            continue
        if not isinstance(parsed, dict):
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE, artifact_identifier, CAMPAIGN_FILE_INVALID
                )
            )
            continue

        campaign = read_campaign_metadata(base_path, filename_id)
        if not isinstance(campaign, dict):
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE, artifact_identifier, CAMPAIGN_FILE_INVALID
                )
            )
            continue

        persisted_id = campaign.get("campaign_id")
        try:
            if not isinstance(persisted_id, str):
                raise CampaignLifecycleError("", error_code=CAMPAIGN_ID_INVALID)
            validate_campaign_id(persisted_id)
        except CampaignLifecycleError:
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE, artifact_identifier, CAMPAIGN_ID_INVALID
                )
            )
            continue
        if persisted_id != filename_id:
            issues.append(
                SupervisionIssue(
                    CAMPAIGNS_SOURCE,
                    artifact_identifier,
                    CAMPAIGN_ID_FILENAME_MISMATCH,
                )
            )
            continue
        if campaign.get("flow") != FLOW_A:
            continue

        rows.extend(
            _linkedin_rows_from_campaign(
                base_path,
                campaign,
                campaign_id=persisted_id,
                start=start,
                end=end,
                publication_enabled=publication_enabled,
                issues=issues,
            )
        )
    return rows


def _map_x_display_state(
    *,
    publish_state: str,
    publication_enabled: bool,
) -> tuple[str, bool, bool]:
    if publish_state == "published":
        return DISPLAY_PUBLISHED, False, False
    if publish_state == "cancelled":
        return DISPLAY_CANCELLED, False, False
    if publish_state == "failed":
        return DISPLAY_FAILED, False, True
    if publish_state == "scheduled":
        if not publication_enabled:
            return DISPLAY_BLOCKED, True, True
        return DISPLAY_PENDING, False, False
    return DISPLAY_PENDING, False, False


def _x_rows_from_campaign(
    campaign: dict[str, Any],
    *,
    campaign_id: str,
    start: datetime,
    end: datetime,
    publication_enabled: bool,
) -> list[ScheduleVisibilityItem]:
    distribution = campaign.get("x_distribution")
    posts = distribution.get("posts") if isinstance(distribution, dict) else None
    if not isinstance(posts, list):
        return []
    rows: list[ScheduleVisibilityItem] = []
    for entry in posts:
        if not isinstance(entry, dict):
            continue
        x_post_id = _optional_str(entry.get("x_post_id"))
        scheduled_at = _optional_str(entry.get("scheduled_at_utc"))
        if not x_post_id or not _in_month(scheduled_at, start, end):
            continue
        publish_state = _optional_str(entry.get("publish_state")) or "scheduled"
        publication_state, blocked, critical = _map_x_display_state(
            publish_state=publish_state,
            publication_enabled=publication_enabled,
        )
        rows.append(
            ScheduleVisibilityItem(
                item_id=f"x:{campaign_id}:{x_post_id}",
                channel=CHANNEL_X,
                campaign_id=campaign_id,
                variant_id=x_post_id,
                title=_optional_str(campaign.get("public_slug")) or x_post_id,
                audience=_optional_str(entry.get("angle")),
                scheduled_at_utc=scheduled_at,
                publication_state=publication_state,
                source_state=publish_state,
                blocked=blocked,
                critical=critical,
                linkedin_api_published=False,
                schedule_editable=publish_state in {"scheduled", "failed"},
                schedule_edit_block_reason=(
                    None
                    if publish_state in {"scheduled", "failed"}
                    else "x_post_not_schedule_editable"
                ),
                x_post_id=x_post_id,
                x_provider=_optional_str(entry.get("provider")),
                x_text=_optional_str(entry.get("text")),
                x_source_public_url=_optional_str(entry.get("source_public_url")),
                x_public_image_url=_optional_str(entry.get("public_image_url")),
                x_buffer_post_id=_optional_str(entry.get("buffer_post_id")),
            )
        )
    return rows


def _load_x_items(
    base_path: Path,
    *,
    start: datetime,
    end: datetime,
    publication_enabled: bool,
    issues: list[SupervisionIssue],
) -> list[ScheduleVisibilityItem]:
    directory = _resolved_campaigns_directory(base_path, issues)
    if directory is None:
        return []
    rows: list[ScheduleVisibilityItem] = []
    for path in _direct_json_entries(directory, issues):
        filename_id = path.stem
        try:
            validate_campaign_id(filename_id)
        except CampaignLifecycleError:
            continue
        campaign = read_campaign_metadata(base_path, filename_id)
        if not isinstance(campaign, dict) or campaign.get("flow") != FLOW_A:
            continue
        persisted_id = campaign.get("campaign_id")
        if not isinstance(persisted_id, str) or persisted_id != filename_id:
            continue
        rows.extend(
            _x_rows_from_campaign(
                campaign,
                campaign_id=persisted_id,
                start=start,
                end=end,
                publication_enabled=publication_enabled,
            )
        )
    return rows


def get_flow_a_schedule_visibility(
    base_path: Path,
    *,
    year: int | None = None,
    month: int | None = None,
    environ: dict[str, str] | None = None,
) -> ScheduleVisibilityResult:
    """Aggregate blog + LinkedIn schedule items for a UTC month (read-only)."""
    observed = utc_now_iso()
    now = _parse_utc(observed) or datetime.now(timezone.utc)
    resolved_year = int(year) if year is not None else now.year
    resolved_month = int(month) if month is not None else now.month

    issues: list[SupervisionIssue] = []
    try:
        start, end = month_window_utc(resolved_year, resolved_month)
    except ValueError:
        issues.append(
            SupervisionIssue(CALENDAR_SOURCE, None, YEAR_MONTH_INVALID)
        )
        # Fall back to current UTC month so the response remains usable.
        start, end = month_window_utc(now.year, now.month)
        resolved_year, resolved_month = now.year, now.month

    publication = load_linkedin_publication_settings(environ=environ)
    enabled = publication.settings.publication_enabled
    x_publication = load_x_publication_settings(environ=environ)
    x_control = load_x_publication_control(environ=environ)
    x_enabled = (
        x_publication.settings.publication_enabled
        and not x_publication.errors
        and x_control.enabled
    )

    blog_items = _load_blog_items(
        base_path, start=start, end=end, issues=issues
    )
    linkedin_items = _load_linkedin_items(
        base_path,
        start=start,
        end=end,
        publication_enabled=enabled,
        issues=issues,
    )
    x_items = _load_x_items(
        base_path,
        start=start,
        end=end,
        publication_enabled=x_enabled,
        issues=issues,
    )

    fingerprint: str | None = None
    calendar_path = base_path / CALENDAR_RELATIVE_PATH
    if calendar_path.is_file():
        # Only expose fingerprint when the calendar file is present and readable.
        # Missing/invalid calendars already surface issues via _load_blog_items.
        fingerprint = calendar_fingerprint(base_path)

    items = blog_items + linkedin_items + x_items
    items.sort(
        key=lambda item: (
            item.scheduled_at_utc or "",
            item.channel,
            item.campaign_id or "",
            item.variant_id or item.calendar_item_id or "",
        )
    )
    issues = sorted(
        set(issues),
        key=lambda item: (item.source, item.identifier or "", item.reason),
    )

    # last day of month for inclusive display metadata (window end is exclusive)
    last_day = calendar.monthrange(resolved_year, resolved_month)[1]
    to_inclusive = datetime(
        resolved_year, resolved_month, last_day, 23, 59, 59, tzinfo=timezone.utc
    )

    return ScheduleVisibilityResult(
        status=STATUS_PARTIAL if issues else STATUS_OK,
        observed_at_utc=observed,
        read_only=True,
        year=resolved_year,
        month=resolved_month,
        from_utc=start.strftime("%Y-%m-%dT%H:%M:%SZ"),
        to_utc=to_inclusive.strftime("%Y-%m-%dT%H:%M:%SZ"),
        linkedin_publication_enabled=enabled,
        items=items,
        issues=issues,
        calendar_fingerprint=fingerprint,
    )
