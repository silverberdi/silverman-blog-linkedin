"""FastAPI application and HTTP routes."""

from __future__ import annotations

import hashlib
import html
import logging
import os
import re
import secrets
from datetime import datetime
from typing import Any, Literal
from urllib.parse import urlparse

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse
from starlette.responses import Response
from pydantic import BaseModel, ConfigDict, ValidationInfo, field_validator, model_validator

from silverman_blog_linkedin import SERVICE_NAME, __version__
from silverman_blog_linkedin.auth import require_api_key
from silverman_blog_linkedin.authority_manager_article_upload import (
    MODE_PROCESS_NOW,
    MODE_READY_ONLY,
    build_preview,
    commit_upload,
    multiple_files_rejected_result,
)
from silverman_blog_linkedin.article_editorial_management import (
    delete_article,
    get_campaign_action_capabilities,
    get_article_detail,
    get_article_projection,
    schedule_article,
    update_article_content,
)
from silverman_blog_linkedin.blog_publish_flow import publish_blog_post
from silverman_blog_linkedin.operator_google_auth import (
    OIDC_PENDING_COOKIE,
    OPERATOR_SESSION_COOKIE,
    HttpxGoogleTokenExchanger,
    build_google_authorize_url,
    build_ui_auth_redirect,
    create_oidc_pending_cookie_value,
    create_operator_session_cookie_value,
    email_from_userinfo,
    generate_pkce_pair,
    is_allowlisted_email,
    parse_oidc_pending_cookie,
    parse_operator_session_cookie,
    subject_from_userinfo,
)
from silverman_blog_linkedin.campaign_lifecycle import (
    CampaignLifecycleError,
    validate_campaign_id,
)
from silverman_blog_linkedin.config import Settings, load_settings
from silverman_blog_linkedin.deepseek_client import generate_linkedin_draft_content
from silverman_blog_linkedin.deepseek_config import load_deepseek_settings
from silverman_blog_linkedin.derivative_generation_queue import (
    DerivativeQueueState,
    DerivativeQueueStore,
)
from silverman_blog_linkedin.draft_writer import (
    check_review_dir_ready,
    validate_source_path_shape,
    write_draft_file,
)
from silverman_blog_linkedin.editorial_calendar_flow_a_execute import (
    execute_due_editorial_calendar_flow_a,
)
from silverman_blog_linkedin.editorial_calendar_plan import (
    get_editorial_calendar_status,
    plan_editorial_calendar_due,
    validate_canonical_utc_timestamp,
)
from silverman_blog_linkedin.editorial_calendar_schedule_update import (
    update_editorial_calendar_item_schedule,
)
from silverman_blog_linkedin.flow_b_calendar_gap_detect import (
    detect_next_week_calendar_gaps,
)
from silverman_blog_linkedin.flow_b_calendar_gap_trigger import (
    run_flow_b_gap_trigger,
)
from silverman_blog_linkedin.flow_b_blog_draft_approval import (
    ERROR_DRAFT_ALREADY_REJECTED,
    ERROR_DRAFT_ID_INVALID,
    ERROR_DRAFT_NOT_APPROVABLE,
    ERROR_DRAFT_NOT_FOUND,
    ERROR_DRAFT_NOT_REJECTABLE,
    ERROR_IMAGE_NOT_FOUND,
    ERROR_PATH_TRAVERSAL,
    ERROR_SIDECAR_INVALID,
    ERROR_SIDECAR_WRITE_FAILED,
    STATUS_APPROVED,
    STATUS_REJECTED,
    DraftDecisionResult,
    PendingDraftDetail,
    approve_pending_approval_draft,
    get_pending_approval_draft,
    list_pending_approval_drafts,
    reject_pending_approval_draft,
    resolve_pending_approval_image_path,
)
from silverman_blog_linkedin.flow_b_blog_draft_promotion import (
    ERROR_APPROVAL_METADATA_MISSING,
    ERROR_DRAFT_NOT_APPROVED,
    ERROR_DRAFT_PAIR_INCOMPLETE,
    ERROR_DRAFT_REJECTED,
    ERROR_PROMOTE_MOVE_FAILED,
    ERROR_READY_COLLISION,
    ERROR_SIDECAR_WRITE_FAILED as ERROR_PROMOTE_SIDECAR_WRITE_FAILED,
    STATUS_PROMOTED,
    DraftPromoteResult,
    promote_pending_approval_draft,
)
from silverman_blog_linkedin.flow_b_blog_draft_generation import (
    ERROR_ANTI_AI_BLOCKED as DRAFT_ERROR_ANTI_AI_BLOCKED,
    ERROR_CANON_MISSING as DRAFT_ERROR_CANON_MISSING,
    ERROR_CANON_SECTION_MISSING as DRAFT_ERROR_CANON_SECTION_MISSING,
    ERROR_CONFIG_INVALID as DRAFT_ERROR_CONFIG_INVALID,
    ERROR_SETTINGS_UNAVAILABLE as DRAFT_ERROR_SETTINGS_UNAVAILABLE,
    ERROR_TOPIC_INVALID as DRAFT_ERROR_TOPIC_INVALID,
    ERROR_TOPICS_DUPLICATE as DRAFT_ERROR_TOPICS_DUPLICATE,
    ERROR_TOPICS_EMPTY as DRAFT_ERROR_TOPICS_EMPTY,
    STATUS_DRAFTS_GENERATED,
    STATUS_DRAFTS_PARTIAL,
    generate_flow_b_blog_drafts,
    validate_draft_request_fields,
)
from silverman_blog_linkedin.flow_b_topic_discovery import (
    ERROR_CANON_MISSING,
    ERROR_CANON_SECTION_MISSING,
    ERROR_CONFIG_INVALID,
    ERROR_DISCOVERY_FAILED,
    ERROR_NOT_OBJECTIVE_ALIGNED,
    ERROR_SETTINGS_UNAVAILABLE,
    STATUS_DISCOVERY_FAILED,
    STATUS_TOPICS_DISCOVERED,
    discover_flow_b_topics,
    validate_discovery_request_fields,
)
from silverman_blog_linkedin.editorial_content_backlog import (
    ALLOWED_FORMATS,
    ALLOWED_PRIORITIES,
    ALLOWED_STATUSES,
    ERROR_ITEM_NOT_FOUND,
    ERROR_STORE_NOT_CONFIGURED,
    ERROR_STORE_UNAVAILABLE,
    create_backlog_item,
    get_backlog_item,
    list_backlog_items,
    reorder_backlog_items,
    update_backlog_item,
)
from silverman_blog_linkedin.editorial_content_backlog_store import (
    DEFAULT_LIST_LIMIT,
    MAX_LIST_LIMIT,
)
from silverman_blog_linkedin.flow_b_gap_operator_settings import (
    ALLOWED_GAP_SCAN_MODES,
    ALLOWED_WEEKDAYS,
    ERROR_SETTINGS_STORE_NOT_CONFIGURED,
    ERROR_SETTINGS_STORE_UNAVAILABLE,
    is_valid_hh_mm,
    is_valid_iana_timezone,
    load_gap_operator_settings,
    save_gap_operator_settings,
)
from silverman_blog_linkedin.flow_a_ready_path_completion import (
    complete_flow_a_ready_path,
)
from silverman_blog_linkedin.flow_a_incomplete_campaign_recovery import (
    REASON_CAMPAIGN_NOT_FOUND,
    REASON_INVALID_CAMPAIGN_ID,
    REASON_MALFORMED_CAMPAIGN,
    REASON_NOT_FLOW_A,
    STOP_AFTER_STAGE_VALUES,
    cancel_incomplete_campaign_recovery,
    inspect_incomplete_campaign_recovery,
    repair_incomplete_campaign_recovery,
    resume_incomplete_campaign_recovery,
)
from silverman_blog_linkedin.flow_a_operational_alerts import (
    ORCHESTRATION_REASON_CODES,
    evaluate_flow_a_operational_alerts,
    report_orchestration_failure,
)
from silverman_blog_linkedin.flow_a_operational_status import (
    get_flow_a_campaign_index,
    get_flow_a_operational_status,
)
from silverman_blog_linkedin.flow_a_schedule_visibility import (
    get_flow_a_schedule_visibility,
)
from silverman_blog_linkedin.linkedin_variant_pending_supervision import (
    DECOMMISSIONED_CONSOLE_ASSETS_PREFIX,
    DECOMMISSIONED_CONSOLE_PATH,
    decommissioned_console_html,
    decommissioned_console_json,
    get_pending_linkedin_variant_supervision,
)
from silverman_blog_linkedin.file_reader import (
    derive_filename,
    normalize_relative_path,
    read_blog_post_file,
)
from silverman_blog_linkedin.github_pages_publish import DEFAULT_SITE_URL, ENV_REPO_PATH
from silverman_blog_linkedin.linkedin_distribution_schedule import (
    schedule_linkedin_distribution,
)
from silverman_blog_linkedin.linkedin_oauth_flow import (
    build_authorize_result,
    build_oauth_status,
    handle_oauth_callback,
)
from silverman_blog_linkedin.linkedin_publication_flow import (
    cancel_linkedin_publication,
    publish_linkedin_due_variants,
    queue_linkedin_publication,
)
from silverman_blog_linkedin.linkedin_campaign_schedule_repair import (
    repair_linkedin_campaign_schedule,
)
from silverman_blog_linkedin.linkedin_preview_repair import repair_linkedin_preview
from silverman_blog_linkedin.linkedin_cadence_replan import (
    replan_linkedin_cadence_conflicts,
)
from silverman_blog_linkedin.linkedin_supervision_flow import (
    correct_linkedin_variant,
    defer_linkedin_variant,
    reopen_linkedin_variant,
)
from silverman_blog_linkedin.linkedin_package_flow import generate_linkedin_package
from silverman_blog_linkedin.linkedin_preview_validation import (
    validate_linkedin_article_preview,
)
from silverman_blog_linkedin.linkedin_prompt import build_chat_messages
from silverman_blog_linkedin.paths import validate_folders
from silverman_blog_linkedin.ready_scan import ScanResult, scan_ready_folder
from silverman_blog_linkedin.run_metadata import (
    PROVIDER_DEEPSEEK,
    build_generate_linkedin_draft_metadata_payload,
    build_generate_linkedin_draft_response,
    build_process_file_metadata_payload,
    build_process_file_response,
    build_process_ready_response,
    build_run_metadata_payload,
    build_write_linkedin_draft_metadata_payload,
    build_write_linkedin_draft_response,
    check_metadata_runs_ready,
    generate_run_id,
    utc_now_iso,
    write_run_metadata,
)
from silverman_blog_linkedin.x_publication_flow import (
    cancel_x_post,
    generate_x_distribution,
    get_x_publication_health,
    publish_x_due_posts,
    reschedule_x_post,
    update_x_post_text,
)
from silverman_blog_linkedin.x_publication_control import (
    load_x_publication_control,
    save_x_publication_control,
)

logger = logging.getLogger(__name__)

_EMPTY_SCAN = ScanResult(
    valid_files=[],
    invalid_files=[],
    ignored_files=[],
    candidate_count=0,
    valid_count=0,
    invalid_count=0,
    ignored_count=0,
)


class ProcessFileRequest(BaseModel):
    relative_path: str

    @field_validator("relative_path")
    @classmethod
    def validate_relative_path(cls, value: str) -> str:
        normalized = normalize_relative_path(value)
        if not normalized:
            raise ValueError("relative_path must not be empty")
        return normalized


class WriteLinkedinDraftRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    source_relative_path: str
    draft_content: str
    source_content_sha256: str | None = None
    title: str | None = None
    slug_hint: str | None = None

    @field_validator("source_relative_path")
    @classmethod
    def validate_source_relative_path(cls, value: str) -> str:
        normalized = normalize_relative_path(value)
        if not normalized:
            raise ValueError("source_relative_path must not be empty")
        return normalized

    @field_validator("draft_content")
    @classmethod
    def validate_draft_content(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("draft_content must not be empty or whitespace-only")
        return value


class GenerateLinkedinDraftRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    source_relative_path: str
    markdown_content: str
    source_content_sha256: str | None = None
    title: str | None = None
    slug_hint: str | None = None
    tone: str | None = None
    audience: str | None = None
    variant: str | None = None
    source_public_url: str | None = None
    topic_theme: str | None = None

    @field_validator("source_relative_path")
    @classmethod
    def validate_source_relative_path(cls, value: str) -> str:
        normalized = normalize_relative_path(value)
        if not normalized:
            raise ValueError("source_relative_path must not be empty")
        return normalized

    @field_validator("markdown_content")
    @classmethod
    def validate_markdown_content(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("markdown_content must not be empty or whitespace-only")
        return value

    @field_validator("source_public_url")
    @classmethod
    def validate_source_public_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("source_public_url must not be empty or whitespace-only")
        parsed = urlparse(stripped)
        if parsed.scheme not in ("http", "https"):
            raise ValueError("source_public_url must use http or https scheme")
        if not parsed.netloc:
            raise ValueError("source_public_url must have a valid host")
        return stripped

    @field_validator("topic_theme")
    @classmethod
    def validate_topic_theme(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("topic_theme must not be empty or whitespace-only")
        return stripped


class SuggestionEvidenceItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    label: str
    state: Literal[
        "configured",
        "not_configured",
        "missing_permission",
        "api_unavailable",
        "manual_pending",
        "no_evidence",
        "measured_zero",
    ]
    value: float | None = None
    unit: str = ""
    source: str = ""


class DeepSeekSuggestionPreviewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    request: str
    evidence: list[SuggestionEvidenceItem] = []
    safe_action: str | None = None

    @field_validator("request")
    @classmethod
    def validate_request(cls, value: str) -> str:
        value = value.strip()
        if not value or len(value) > 500:
            raise ValueError("request must contain 1-500 non-whitespace characters")
        return value

    @field_validator("evidence")
    @classmethod
    def validate_evidence(cls, value: list[SuggestionEvidenceItem]) -> list[SuggestionEvidenceItem]:
        if len(value) > 20:
            raise ValueError("evidence must contain at most 20 items")
        return value

class GenerateLinkedInPackageRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str | None = None
    source_relative_path: str | None = None
    variants: list[str] | None = None
    topic_theme: str | None = None
    site_url: str | None = None

    @field_validator("source_relative_path")
    @classmethod
    def validate_source_relative_path(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = normalize_relative_path(value)
        if not normalized:
            raise ValueError("source_relative_path must not be empty")
        return normalized

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("topic_theme")
    @classmethod
    def validate_topic_theme(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("topic_theme must not be empty or whitespace-only")
        return stripped

    @field_validator("site_url")
    @classmethod
    def validate_site_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip().rstrip("/")
        if not stripped:
            raise ValueError("site_url must not be empty or whitespace-only")
        parsed = urlparse(stripped)
        if parsed.scheme not in ("http", "https"):
            raise ValueError("site_url must use http or https scheme")
        if not parsed.netloc:
            raise ValueError("site_url must have a valid host")
        return stripped

    @model_validator(mode="after")
    def validate_exactly_one_identifier(self) -> GenerateLinkedInPackageRequest:
        has_campaign = self.campaign_id is not None
        has_source = self.source_relative_path is not None
        if has_campaign == has_source:
            raise ValueError(
                "provide exactly one of campaign_id or source_relative_path"
            )
        return self


class ScheduleLinkedInDistributionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str | None = None
    source_relative_path: str | None = None
    strategy: str | None = None
    start_at_utc: str | None = None
    timezone: str | None = None
    dry_run: bool = False

    @field_validator("source_relative_path")
    @classmethod
    def validate_source_relative_path(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = normalize_relative_path(value)
        if not normalized:
            raise ValueError("source_relative_path must not be empty")
        return normalized

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("strategy")
    @classmethod
    def validate_strategy(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("strategy must not be empty or whitespace-only")
        return stripped

    @field_validator("start_at_utc")
    @classmethod
    def validate_start_at_utc(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("start_at_utc must not be empty or whitespace-only")
        return stripped

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("timezone must not be empty or whitespace-only")
        return stripped

    @model_validator(mode="after")
    def validate_exactly_one_identifier(self) -> ScheduleLinkedInDistributionRequest:
        has_campaign = self.campaign_id is not None
        has_source = self.source_relative_path is not None
        if has_campaign == has_source:
            raise ValueError(
                "provide exactly one of campaign_id or source_relative_path"
            )
        return self


class QueueLinkedInPublicationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    variant: str
    dry_run: bool = True
    safety_delay_minutes: int | None = None
    publish_after_utc: str | None = None
    # US-022 failed-state recovery only; any other value is rejected with 422.
    recovery_confirmation: (
        Literal["remediation_completed", "linkedin_post_absence_verified"] | None
    ) = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("variant")
    @classmethod
    def validate_variant(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("variant must not be empty")
        return stripped

    @field_validator("publish_after_utc")
    @classmethod
    def validate_publish_after_utc(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("publish_after_utc must not be empty or whitespace-only")
        return stripped

    @field_validator("safety_delay_minutes")
    @classmethod
    def validate_safety_delay_minutes(cls, value: int | None) -> int | None:
        if value is None:
            return None
        if value < 0:
            raise ValueError("safety_delay_minutes must be >= 0")
        return value


class PublishLinkedInDueVariantsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str | None = None
    variant: str | None = None
    dry_run: bool = True
    publish_now: bool = False
    auto_queue_pending: bool = False

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("variant")
    @classmethod
    def validate_variant(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("variant must not be empty")
        return stripped

    @model_validator(mode="after")
    def validate_variant_requires_campaign(
        self,
    ) -> PublishLinkedInDueVariantsRequest:
        if self.variant is not None and self.campaign_id is None:
            raise ValueError("variant requires campaign_id")
        return self


class GenerateXDistributionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    dry_run: bool = True
    start_at_utc: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("start_at_utc")
    @classmethod
    def validate_start_at_utc(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("start_at_utc must not be empty")
        return validate_canonical_utc_timestamp(stripped)


class PublishXDuePostsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str | None = None
    x_post_id: str | None = None
    dry_run: bool = True
    publish_now: bool = False

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("x_post_id")
    @classmethod
    def validate_x_post_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("x_post_id must not be empty")
        if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", stripped):
            raise ValueError("x_post_id must be a safe token")
        return stripped

    @model_validator(mode="after")
    def validate_post_requires_campaign(self) -> PublishXDuePostsRequest:
        if self.x_post_id is not None and self.campaign_id is None:
            raise ValueError("x_post_id requires campaign_id")
        return self


class XPublicationControlPutRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    enabled: bool
    confirmation: str | None = None
    reason: str | None = None
    expected_row_version: int | None = None

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class RescheduleXPostRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    x_post_id: str
    new_scheduled_at_utc: str
    dry_run: bool = True
    reason: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("x_post_id")
    @classmethod
    def validate_x_post_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("x_post_id must not be empty")
        if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", stripped):
            raise ValueError("x_post_id must be a safe token")
        return stripped

    @field_validator("new_scheduled_at_utc")
    @classmethod
    def validate_new_scheduled_at_utc(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("new_scheduled_at_utc must not be empty")
        return validate_canonical_utc_timestamp(stripped)


class UpdateXPostTextRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    x_post_id: str
    text: str
    dry_run: bool = True
    reason: str | None = None

    @field_validator("campaign_id", "x_post_id")
    @classmethod
    def validate_safe_token(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("identifier must not be empty")
        if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", stripped):
            raise ValueError("identifier must be a safe token")
        return stripped

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("text must not be empty")
        return stripped


class CancelXPostRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    x_post_id: str
    dry_run: bool = True
    reason: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("x_post_id")
    @classmethod
    def validate_x_post_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("x_post_id must not be empty")
        if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", stripped):
            raise ValueError("x_post_id must be a safe token")
        return stripped


class CancelLinkedInPublicationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    variant: str
    dry_run: bool = True
    reason: str | None = None
    idempotency_key: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("variant")
    @classmethod
    def validate_variant(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("variant must not be empty")
        return stripped

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("idempotency_key")
    @classmethod
    def validate_idempotency_key(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("idempotency_key must not be empty or whitespace-only")
        return stripped


class CorrectLinkedInVariantRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    variant: str
    draft_content: str
    dry_run: bool = True
    reason: str | None = None
    idempotency_key: str | None = None
    auto_queue_eligible: bool | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("variant")
    @classmethod
    def validate_variant(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("variant must not be empty")
        return stripped

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("idempotency_key")
    @classmethod
    def validate_idempotency_key(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("idempotency_key must not be empty or whitespace-only")
        return stripped


class DeferLinkedInVariantRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    variant: str
    new_scheduled_at_utc: str
    dry_run: bool = True
    reason: str | None = None
    idempotency_key: str | None = None
    actor: str | None = None
    source: str | None = None
    operator_timezone: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("variant")
    @classmethod
    def validate_variant(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("variant must not be empty")
        return stripped

    @field_validator("new_scheduled_at_utc")
    @classmethod
    def validate_new_scheduled_at_utc(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("new_scheduled_at_utc must not be empty or whitespace-only")
        return stripped

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("actor")
    @classmethod
    def validate_actor(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("source")
    @classmethod
    def validate_source(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("idempotency_key")
    @classmethod
    def validate_idempotency_key(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("idempotency_key must not be empty or whitespace-only")
        return stripped

    @field_validator("operator_timezone")
    @classmethod
    def validate_operator_timezone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class ReplanCadenceConflictTarget(BaseModel):
    """Explicit replan target filter (US-089)."""

    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    variant_id: str

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("variant_id")
    @classmethod
    def validate_variant_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("variant_id must not be empty")
        return stripped


class ReplanLinkedInCadenceConflictsRequest(BaseModel):
    """US-089: replan cadence-infeasible pending/queued LinkedIn variants."""

    model_config = ConfigDict(extra="forbid")

    dry_run: bool = True
    campaign_id: str | None = None
    targets: list[ReplanCadenceConflictTarget] | None = None
    operator_timezone: str | None = None
    actor: str | None = None
    source: str | None = None
    reason: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("actor")
    @classmethod
    def validate_actor(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("source")
    @classmethod
    def validate_source(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("operator_timezone")
    @classmethod
    def validate_operator_timezone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class RepairLinkedInCampaignScheduleRequest(BaseModel):
    """US-115: repair one blocked Flow A LinkedIn campaign schedule."""

    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    dry_run: bool = True
    operator_timezone: str | None = None
    actor: str | None = None
    source: str | None = None
    reason: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("operator_timezone", "actor", "source", "reason")
    @classmethod
    def validate_optional_string(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class RepairLinkedInPreviewRequest(BaseModel):
    """Repair preview metadata for not-yet-published LinkedIn variants."""

    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    dry_run: bool = False

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped


class ReopenLinkedInVariantRequest(BaseModel):
    """US-040J: reopen eligible cancelled variant with a new future schedule."""

    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    variant: str
    new_scheduled_at_utc: str
    dry_run: bool = True
    reason: str | None = None
    idempotency_key: str | None = None
    actor: str | None = None
    source: str | None = None
    operator_timezone: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("variant")
    @classmethod
    def validate_variant(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("variant must not be empty")
        return stripped

    @field_validator("new_scheduled_at_utc")
    @classmethod
    def validate_new_scheduled_at_utc(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("new_scheduled_at_utc must not be empty or whitespace-only")
        return stripped

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("actor")
    @classmethod
    def validate_actor(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("source")
    @classmethod
    def validate_source(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("idempotency_key")
    @classmethod
    def validate_idempotency_key(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("idempotency_key must not be empty or whitespace-only")
        return stripped

    @field_validator("operator_timezone")
    @classmethod
    def validate_operator_timezone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class ValidateLinkedInArticlePreviewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    dry_run: bool = True

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped


class PublishBlogPostRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    source_relative_path: str
    site_url: str | None = None
    public_slug: str | None = None
    git_publication: bool = False
    live_site_confirmation: bool = False

    @field_validator("source_relative_path")
    @classmethod
    def validate_source_relative_path(cls, value: str) -> str:
        normalized = normalize_relative_path(value)
        if not normalized:
            raise ValueError("source_relative_path must not be empty")
        return normalized

    @field_validator("site_url")
    @classmethod
    def validate_site_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip().rstrip("/")
        if not stripped:
            raise ValueError("site_url must not be empty or whitespace-only")
        parsed = urlparse(stripped)
        if parsed.scheme not in ("http", "https"):
            raise ValueError("site_url must use http or https scheme")
        if not parsed.netloc:
            raise ValueError("site_url must have a valid host")
        return stripped

    @field_validator("public_slug")
    @classmethod
    def validate_public_slug(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("public_slug must not be empty or whitespace-only")
        return stripped


class PlanEditorialCalendarDueRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    now_utc: str | None = None

    @field_validator("now_utc")
    @classmethod
    def validate_now_utc(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return validate_canonical_utc_timestamp(value)


class UpdateEditorialCalendarItemScheduleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    item_id: str
    new_due_at_utc: str
    dry_run: bool = True
    reason: str | None = None
    idempotency_key: str | None = None
    actor: str | None = None
    source: str | None = None
    expected_calendar_fingerprint: str | None = None
    operator_timezone: str | None = None

    @field_validator("item_id")
    @classmethod
    def validate_item_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("item_id must not be empty")
        return stripped

    @field_validator("new_due_at_utc")
    @classmethod
    def validate_new_due_at_utc(cls, value: str) -> str:
        return validate_canonical_utc_timestamp(value)

    @field_validator("reason", "actor", "source", "operator_timezone")
    @classmethod
    def validate_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("idempotency_key")
    @classmethod
    def validate_idempotency_key(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("idempotency_key must not be empty or whitespace-only")
        return stripped

    @field_validator("expected_calendar_fingerprint")
    @classmethod
    def validate_fingerprint(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip().lower()
        if not stripped:
            raise ValueError("expected_calendar_fingerprint must not be empty or whitespace-only")
        if len(stripped) != 64 or any(c not in "0123456789abcdef" for c in stripped):
            raise ValueError("expected_calendar_fingerprint must be a SHA-256 hex digest")
        return stripped


class ArticleContentUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    markdown_content: str
    expected_version: str = ""
    actor: str = "operator"


class ArticleDeleteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    confirmation: bool = False
    idempotency_key: str | None = None


class ArticleScheduleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    blog_at_utc: str | None = None
    linkedin_at_utc: str | None = None
    dry_run: bool = False
    expected_version: str | None = None
    strategy: str | None = None

    @field_validator("blog_at_utc", "linkedin_at_utc")
    @classmethod
    def validate_schedule_time(cls, value: str | None) -> str | None:
        return validate_canonical_utc_timestamp(value) if value is not None else None


class FlowBGapTriggerRequest(BaseModel):
    """POST body for Flow B calendar gap trigger (US-082)."""

    model_config = ConfigDict(extra="forbid")

    now_utc: str | None = None
    dry_run: bool = False
    force_window: bool = False

    @field_validator("now_utc")
    @classmethod
    def validate_gap_trigger_now_utc(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return validate_canonical_utc_timestamp(value)


class FlowBDiscoverTopicsRequest(BaseModel):
    """POST body for Flow B AI topic discovery (US-078). Discovery-only."""

    model_config = ConfigDict(extra="forbid")

    count: int | None = None
    target_week: str | None = None
    empty_days: list[str] | None = None
    dry_run: bool = False


class FlowBGenerateBlogDraftsRequest(BaseModel):
    """POST body for Flow B blog draft + image generation (US-079)."""

    model_config = ConfigDict(extra="forbid")

    topics: list[dict]
    target_week: str | None = None
    empty_days: list[str] | None = None
    dry_run: bool = False


class FlowBApproveDraftRequest(BaseModel):
    """POST body for Flow B pending-approval approve (US-080). Decision only."""

    model_config = ConfigDict(extra="forbid")

    approved_by: str | None = None
    dry_run: bool = False


class FlowBRejectDraftRequest(BaseModel):
    """POST body for Flow B pending-approval reject (US-080)."""

    model_config = ConfigDict(extra="forbid")

    rejection_reason: str | None = None
    dry_run: bool = False


class FlowBPromoteDraftRequest(BaseModel):
    """POST body for Flow B pending-approval promote to ready/ (US-081)."""

    model_config = ConfigDict(extra="forbid")

    promoted_by: str | None = None
    dry_run: bool = False


class GapOperatorSettingsPutRequest(BaseModel):
    """Full-document PUT body for Flow B gap operator settings (US-076)."""

    model_config = ConfigDict(extra="forbid")

    operator_timezone: str
    gap_trigger_enabled: bool
    gap_scan_mode: str
    weekly_run_local_day: str
    weekly_run_local_time: str
    min_lead_days: int
    gap_posts_threshold: int
    max_drafts_per_weekly_run: int
    density_max_per_local_day: int
    expected_row_version: int | None = None

    @field_validator("operator_timezone")
    @classmethod
    def validate_operator_timezone(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped or not is_valid_iana_timezone(stripped):
            raise ValueError("operator_timezone must be a valid IANA timezone")
        return stripped

    @field_validator("gap_scan_mode")
    @classmethod
    def validate_gap_scan_mode(cls, value: str) -> str:
        stripped = value.strip()
        if stripped not in ALLOWED_GAP_SCAN_MODES:
            raise ValueError("gap_scan_mode must be one of: next_week")
        return stripped

    @field_validator("weekly_run_local_day")
    @classmethod
    def validate_weekly_run_local_day(cls, value: str) -> str:
        stripped = value.strip().lower()
        if stripped not in ALLOWED_WEEKDAYS:
            raise ValueError(
                "weekly_run_local_day must be a lowercase weekday (monday–sunday)"
            )
        return stripped

    @field_validator("weekly_run_local_time")
    @classmethod
    def validate_weekly_run_local_time(cls, value: str) -> str:
        stripped = value.strip()
        if not is_valid_hh_mm(stripped):
            raise ValueError("weekly_run_local_time must be HH:MM in 24-hour form")
        return stripped

    @field_validator(
        "min_lead_days",
        "gap_posts_threshold",
        "max_drafts_per_weekly_run",
        "density_max_per_local_day",
    )
    @classmethod
    def validate_non_negative_int(cls, value: int) -> int:
        if value < 0:
            raise ValueError("must be a non-negative integer")
        return value


class LinkedInDerivativeNoteRequest(BaseModel):
    """Planning note linking a backlog topic to an intended LinkedIn derivative."""

    model_config = ConfigDict(extra="forbid")

    audience_hint: str = ""
    format_hint: str = ""
    notes: str = ""


class EditorialContentBacklogWriteRequest(BaseModel):
    """Create/update body for editorial content backlog items (US-049/US-050)."""

    model_config = ConfigDict(extra="forbid")

    topic: str
    audience: str
    objective: str
    format: str
    priority: str
    status: str
    target_date: str | None = None
    linkedin_derivatives: list[LinkedInDerivativeNoteRequest] = []
    depends_on_item_ids: list[str] = []
    queue_rank: int | None = None
    expected_row_version: int | None = None


class EditorialContentBacklogReorderRequest(BaseModel):
    """Bulk queue-rank reassignment (US-050). Contiguous ranks 0..n-1."""

    model_config = ConfigDict(extra="forbid")

    ordered_item_ids: list[str]


class CompleteFlowAReadyPathRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    source_relative_path: str | None = None
    update_calendar: bool = True

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        return stripped

    @field_validator("source_relative_path")
    @classmethod
    def validate_source_relative_path(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = normalize_relative_path(value)
        if not normalized:
            raise ValueError("source_relative_path must not be empty")
        return normalized


class ExecuteEditorialCalendarFlowADueRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    now_utc: str | None = None
    dry_run: bool = True
    limit: int | None = None
    git_publication: bool = False
    live_site_confirmation: bool = False

    @field_validator("now_utc")
    @classmethod
    def validate_now_utc(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return validate_canonical_utc_timestamp(value)

    @field_validator("limit")
    @classmethod
    def validate_limit(cls, value: int | None) -> int | None:
        if value is None:
            return None
        if value <= 0:
            raise ValueError("limit must be a positive integer")
        return value


class EvaluateFlowAOperationalAlertsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    now_utc: str | None = None
    emit: bool = False

    @field_validator("now_utc")
    @classmethod
    def validate_now_utc(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return validate_canonical_utc_timestamp(value)


class ResumeIncompleteCampaignRecoveryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    dry_run: bool = False
    stop_after_stage: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id_field(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        if stripped.startswith("/") or ".." in stripped or "\\" in stripped:
            raise ValueError("campaign_id must not be an absolute or escaping path")
        try:
            validate_campaign_id(stripped)
        except CampaignLifecycleError as exc:
            raise ValueError(str(exc)) from exc
        return stripped

    @field_validator("stop_after_stage")
    @classmethod
    def validate_stop_after_stage(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if stripped not in STOP_AFTER_STAGE_VALUES:
            raise ValueError(
                "stop_after_stage must be one of: "
                + ", ".join(sorted(STOP_AFTER_STAGE_VALUES))
            )
        return stripped


class RepairIncompleteCampaignRecoveryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    repair_action: Literal[
        "sync_location_from_filesystem",
        "clear_stale_execution_claim",
        "complete_partial_source_move",
    ]
    dry_run: bool = False

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id_field(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        if stripped.startswith("/") or ".." in stripped or "\\" in stripped:
            raise ValueError("campaign_id must not be an absolute or escaping path")
        try:
            validate_campaign_id(stripped)
        except CampaignLifecycleError as exc:
            raise ValueError(str(exc)) from exc
        return stripped


class CancelIncompleteCampaignRecoveryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    campaign_id: str
    dry_run: bool = False
    reason_code: str | None = None
    summary: str | None = None

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id_field(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("campaign_id must not be empty")
        if stripped.startswith("/") or ".." in stripped or "\\" in stripped:
            raise ValueError("campaign_id must not be an absolute or escaping path")
        try:
            validate_campaign_id(stripped)
        except CampaignLifecycleError as exc:
            raise ValueError(str(exc)) from exc
        return stripped

    @field_validator("reason_code")
    @classmethod
    def validate_reason_code(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            return None
        if len(stripped) > 64:
            raise ValueError("reason_code must be at most 64 characters")
        return stripped

    @field_validator("summary")
    @classmethod
    def validate_summary(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = " ".join(value.split())
        if not stripped:
            return None
        if len(stripped) > 200:
            raise ValueError("summary must be at most 200 characters")
        return stripped


_SAFE_ORCHESTRATION_TOKEN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$")


class ReportOrchestrationFailureRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    workflow_id: str
    reason_code: str
    observed_at_utc: str | None = None
    execution_id: str | None = None
    node_name: str | None = None
    campaign_id: str | None = None
    run_id: str | None = None

    @staticmethod
    def _require_safe_token(value: str, field_name: str) -> str:
        stripped = value.strip()
        if not stripped or not _SAFE_ORCHESTRATION_TOKEN.fullmatch(stripped):
            raise ValueError(f"{field_name} must be a non-empty safe opaque token")
        return stripped

    @field_validator("workflow_id")
    @classmethod
    def validate_workflow_id(cls, value: str) -> str:
        return cls._require_safe_token(value, "workflow_id")

    @field_validator("reason_code")
    @classmethod
    def validate_reason_code(cls, value: str) -> str:
        stripped = value.strip()
        if stripped not in ORCHESTRATION_REASON_CODES:
            raise ValueError(
                "reason_code must be one of: "
                + ", ".join(sorted(ORCHESTRATION_REASON_CODES))
            )
        return stripped

    @field_validator("observed_at_utc")
    @classmethod
    def validate_observed_at_utc(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return validate_canonical_utc_timestamp(value)

    @field_validator("execution_id", "node_name", "run_id")
    @classmethod
    def validate_optional_tokens(
        cls, value: str | None, info: ValidationInfo
    ) -> str | None:
        if value is None:
            return None
        return cls._require_safe_token(value, info.field_name)

    @field_validator("campaign_id")
    @classmethod
    def validate_campaign_id_field(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        try:
            validate_campaign_id(stripped)
        except CampaignLifecycleError as exc:
            raise ValueError(f"invalid campaign_id: {exc}") from exc
        return stripped


def _generate_linkedin_draft_editorial_fields(
    body: GenerateLinkedinDraftRequest,
) -> dict[str, str | None]:
    """Editorial and public URL fields shared by generate-linkedin-draft builders."""
    return {
        "title": body.title,
        "slug_hint": body.slug_hint,
        "tone": body.tone,
        "audience": body.audience,
        "variant": body.variant,
        "source_public_url": body.source_public_url,
        "topic_theme": body.topic_theme,
    }


def _generate_linkedin_draft_public_fields(
    body: GenerateLinkedinDraftRequest,
) -> dict[str, str | None]:
    """Public blog URL fields echoed in generate-linkedin-draft HTTP responses."""
    return {
        "source_public_url": body.source_public_url,
        "topic_theme": body.topic_theme,
    }


def _resolve_source_content_sha256(
    markdown_content: str, provided: str | None
) -> str:
    if provided is not None:
        return provided
    return hashlib.sha256(markdown_content.encode("utf-8")).hexdigest()


def _effective_slug_hint(slug_hint: str | None, variant: str | None) -> str | None:
    if slug_hint is not None:
        return slug_hint
    if variant is not None:
        return variant
    return None


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    if settings is None:
        settings = load_settings()

    app = FastAPI(title=SERVICE_NAME, version=__version__)
    app.state.settings = settings

    # US-093 / US-097: CORS only when explicit UI origins are configured (no wildcard).
    # Credentials enabled so browser console can send HttpOnly operator session cookies.
    if settings.operator_ui_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(settings.operator_ui_origins),
            allow_credentials=True,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            allow_headers=["Authorization", "Content-Type", "Accept"],
        )

    # Injectable Google token exchanger for tests (US-097).
    app.state.google_token_exchanger = HttpxGoogleTokenExchanger()

    logger.info("API key configured: yes")
    logger.info("Base path: %s", settings.base_path)
    logger.info("Listening port: %s", settings.port)
    if settings.operator_ui_origins:
        logger.info(
            "Operator UI CORS origins: %s",
            ",".join(settings.operator_ui_origins),
        )
    else:
        logger.info("Operator UI CORS origins: (none — same-origin / no wildcard)")
    if settings.deployment_environment:
        logger.info(
            "Deployment environment: %s",
            settings.deployment_environment,
        )
    else:
        logger.info("Deployment environment: (unset — not advertised on /health)")
    if settings.operator_google_auth_enabled:
        logger.info(
            "Operator Google auth: enabled configured=%s",
            settings.operator_google_auth_configured,
        )
    else:
        logger.info("Operator Google auth: disabled")

    @app.get("/health")
    def health() -> dict:
        from silverman_blog_linkedin.editorial_calendar_store import calendar_store_ready

        validation = validate_folders(settings.base_path)
        status = "healthy" if validation.folders_ready else "degraded"
        store_info = calendar_store_ready()
        payload: dict = {
            "status": status,
            "service": SERVICE_NAME,
            "version": __version__,
            "base_path": str(settings.base_path),
            "folders_ready": validation.folders_ready,
            "folders": {
                name: status.to_dict()
                for name, status in validation.folders.items()
            },
            **store_info,
        }
        # US-094: advertise only when configured; never invent a fake identity.
        if settings.deployment_environment:
            payload["deployment_environment"] = settings.deployment_environment
        return payload

    def _google_auth_not_ready_response() -> JSONResponse:
        return JSONResponse(
            status_code=503,
            content={
                "detail": (
                    "Google operator authentication is enabled but not fully "
                    "configured. Set the required SILVERMAN_OPERATOR_GOOGLE_* "
                    "and session/redirect env vars on the worker (secrets only)."
                ),
                "error_code": "operator_google_auth_not_configured",
            },
        )

    @app.get("/auth/google/status")
    def operator_google_auth_status() -> dict:
        """Non-secret Google auth readiness for the separated UI (US-097)."""
        return {
            "enabled": settings.operator_google_auth_enabled,
            "configured": settings.operator_google_auth_configured,
        }

    @app.get("/auth/me")
    def operator_auth_me(request: Request) -> dict:
        """Return allowlisted operator JWT identity when cookie is valid (US-098)."""
        session = parse_operator_session_cookie(
            request.cookies.get(OPERATOR_SESSION_COOKIE),
            settings.operator_session_secret,
            issuer=settings.operator_jwt_issuer,
            audience=settings.operator_jwt_audience,
        )
        if session is None:
            return {
                "authenticated": False,
                "email": None,
                "can_mutate": False,
            }
        return {
            "authenticated": True,
            "email": session.email,
            "can_mutate": True,
        }

    @app.post("/auth/logout")
    def operator_auth_logout() -> Response:
        response = JSONResponse(content={"ok": True})
        response.delete_cookie(OPERATOR_SESSION_COOKIE, path="/")
        response.delete_cookie(OIDC_PENDING_COOKIE, path="/")
        return response

    @app.get("/auth/google/start")
    def operator_google_auth_start() -> Response:
        """Begin Google OIDC authorization-code + PKCE (US-097)."""
        if not settings.operator_google_auth_enabled:
            return JSONResponse(
                status_code=404,
                content={
                    "detail": "Google operator authentication is not enabled.",
                    "error_code": "operator_google_auth_disabled",
                },
            )
        if not settings.operator_google_auth_configured:
            return _google_auth_not_ready_response()

        state = secrets.token_urlsafe(24)
        code_verifier, code_challenge = generate_pkce_pair()
        authorize_url = build_google_authorize_url(
            client_id=settings.operator_google_client_id,
            redirect_uri=settings.operator_google_redirect_uri,
            state=state,
            code_challenge=code_challenge,
        )
        pending = create_oidc_pending_cookie_value(
            state=state,
            code_verifier=code_verifier,
            secret=settings.operator_session_secret,
        )
        response = RedirectResponse(url=authorize_url, status_code=302)
        # US-099 same-origin private hop: Prefer SameSite=Lax + Secure on HTTPS.
        # No JWT iss/aud/exp/allowlist changes for public topology.
        response.set_cookie(
            key=OIDC_PENDING_COOKIE,
            value=pending,
            httponly=True,
            samesite="lax",
            secure=settings.operator_google_redirect_uri.startswith("https://"),
            max_age=600,
            path="/",
        )
        return response

    @app.get("/auth/google/callback")
    def operator_google_auth_callback(
        request: Request,
        code: str | None = None,
        state: str | None = None,
        error: str | None = None,
    ) -> Response:
        """Complete Google OIDC; enforce allowlist; mint operator JWT or deny (US-098)."""
        if not settings.operator_google_auth_enabled:
            return JSONResponse(
                status_code=404,
                content={
                    "detail": "Google operator authentication is not enabled.",
                    "error_code": "operator_google_auth_disabled",
                },
            )
        if not settings.operator_google_auth_configured:
            return _google_auth_not_ready_response()

        success_redirect = settings.operator_ui_success_redirect
        secure_cookie = settings.operator_google_redirect_uri.startswith("https://")

        def _deny_redirect(auth_result: str) -> Response:
            response = RedirectResponse(
                url=build_ui_auth_redirect(success_redirect, auth_result),
                status_code=302,
            )
            response.delete_cookie(OIDC_PENDING_COOKIE, path="/")
            # Never leave a mutable session on deny paths.
            response.delete_cookie(OPERATOR_SESSION_COOKIE, path="/")
            return response

        if error:
            logger.info("Google OIDC callback error from IdP (no secret logged)")
            return _deny_redirect("error")

        pending = parse_oidc_pending_cookie(
            request.cookies.get(OIDC_PENDING_COOKIE),
            settings.operator_session_secret,
        )
        if pending is None or not state or not code:
            return _deny_redirect("error")
        expected_state, code_verifier = pending
        if not secrets.compare_digest(expected_state, state):
            return _deny_redirect("error")

        exchanger = getattr(
            request.app.state, "google_token_exchanger", HttpxGoogleTokenExchanger()
        )
        try:
            userinfo = exchanger.exchange(
                code=code,
                code_verifier=code_verifier,
                client_id=settings.operator_google_client_id,
                client_secret=settings.operator_google_client_secret,
                redirect_uri=settings.operator_google_redirect_uri,
            )
        except ValueError:
            return _deny_redirect("error")

        email = email_from_userinfo(userinfo)
        if email is None:
            return _deny_redirect("error")

        if not is_allowlisted_email(email):
            logger.info("Google OIDC identity denied by allowlist")
            return _deny_redirect("forbidden")

        session_value = create_operator_session_cookie_value(
            email,
            settings.operator_session_secret,
            sub=subject_from_userinfo(userinfo, email),
            issuer=settings.operator_jwt_issuer,
            audience=settings.operator_jwt_audience,
        )
        response = RedirectResponse(
            url=build_ui_auth_redirect(success_redirect, "ok"),
            status_code=302,
        )
        response.delete_cookie(OIDC_PENDING_COOKIE, path="/")
        # US-099: SameSite=Lax + Secure on HTTPS remains correct for same-origin hop.
        response.set_cookie(
            key=OPERATOR_SESSION_COOKIE,
            value=session_value,
            httponly=True,
            samesite="lax",
            secure=secure_cookie,
            max_age=int(12 * 60 * 60),
            path="/",
        )
        return response

    @app.post("/process-ready")
    def process_ready(_auth: None = Depends(require_api_key)) -> dict:
        run_id = generate_run_id()
        started_at = utc_now_iso()

        metadata_readiness = check_metadata_runs_ready(settings.base_path)
        folder_validation = validate_folders(settings.base_path)
        folders_ready = folder_validation.folders_ready

        if not metadata_readiness.ready:
            errors = [metadata_readiness.error_code or "metadata_runs_not_ready"]
            logger.info(
                "process-ready run_id=%s status=failed metadata_written=false",
                run_id,
            )
            return build_process_ready_response(
                run_id=run_id,
                status="failed",
                metadata_written=False,
                folders_ready=False,
                scan=_EMPTY_SCAN,
                errors=errors,
            )

        if not folders_ready:
            completed_at = utc_now_iso()
            errors = ["editorial_folders_not_ready"]
            payload = build_run_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                folders_ready=False,
                scan_valid_files=[],
                scan_invalid_files=[],
                scan_ignored_files=[],
                candidate_count=0,
                valid_count=0,
                invalid_count=0,
                ignored_count=0,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "process-ready run_id=%s status=failed folders_ready=false "
                "metadata_written=%s",
                run_id,
                metadata_written,
            )
            return build_process_ready_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                folders_ready=False,
                scan=_EMPTY_SCAN,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
            )

        scan = scan_ready_folder(settings.base_path)
        completed_at = utc_now_iso()
        errors: list[str] = []
        payload = build_run_metadata_payload(
            run_id=run_id,
            status="completed",
            base_path=settings.base_path,
            folders_ready=True,
            scan_valid_files=scan.valid_files,
            scan_invalid_files=scan.invalid_files,
            scan_ignored_files=scan.ignored_files,
            candidate_count=scan.candidate_count,
            valid_count=scan.valid_count,
            invalid_count=scan.invalid_count,
            ignored_count=scan.ignored_count,
            errors=errors,
            started_at=started_at,
            completed_at=completed_at,
        )
        metadata_written = write_run_metadata(settings.base_path, run_id, payload)
        status = "completed" if metadata_written else "failed"
        if not metadata_written:
            errors = ["metadata_write_failed"]

        logger.info(
            "process-ready run_id=%s status=%s valid=%s invalid=%s ignored=%s",
            run_id,
            status,
            scan.valid_count,
            scan.invalid_count,
            scan.ignored_count,
        )
        return build_process_ready_response(
            run_id=run_id,
            status=status,
            metadata_written=metadata_written,
            folders_ready=True,
            scan=scan,
            errors=errors,
        )

    def _operator_for_audit(request: Request) -> str:
        raw = request.cookies.get(OPERATOR_SESSION_COOKIE)
        if raw and settings.operator_session_secret:
            session = parse_operator_session_cookie(
                raw,
                settings.operator_session_secret,
                issuer=settings.operator_jwt_issuer,
                audience=settings.operator_jwt_audience,
            )
            if session is not None and session.email:
                return session.email
        return "api_key"

    def _multipart_uploads(form: Any) -> list[Any]:
        uploads: list[Any] = []
        for _key, value in form.multi_items():
            # Starlette UploadFile has filename + read; skip plain form strings.
            if hasattr(value, "filename") and hasattr(value, "read"):
                uploads.append(value)
        return uploads

    def _upload_multiple_files_response() -> dict:
        return multiple_files_rejected_result(dry_run=True).to_dict()

    @app.post("/authority-manager/articles/upload/preview")
    async def authority_manager_article_upload_preview(
        request: Request,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """US-113: non-mutating Markdown upload preview."""
        form = await request.form()
        uploads = _multipart_uploads(form)
        if len(uploads) != 1:
            return _upload_multiple_files_response()
        file = uploads[0]
        destination_path = form.get("destination_path")
        if destination_path is not None and not isinstance(destination_path, str):
            destination_path = None
        raw = await file.read()
        result = build_preview(
            settings.base_path,
            raw_bytes=raw,
            original_filename=file.filename or "",
            client_destination_path=destination_path,
            environ=os.environ,
        )
        logger.info(
            "authority-manager article upload preview status=%s ok=%s slug=%s",
            result.status,
            result.ok,
            result.slug,
        )
        payload = result.to_dict()
        if result.campaign_id:
            try:
                payload["capabilities"] = get_campaign_action_capabilities(settings.base_path, result.campaign_id)
                projection = get_article_projection(settings.base_path).get("campaigns", [])
                persisted = next((item for item in projection if item.get("campaign_id") == result.campaign_id), None)
                payload["linkedin_package_ready"] = bool(persisted and persisted.get("linkedin_package_ready"))
                if result.status == "completed" and not payload["linkedin_package_ready"]:
                    payload["status"] = "failed"
                    payload["errors"] = ["linkedin_package_persistence_mismatch"]
            except (FileNotFoundError, ValueError):
                pass
        return payload

    @app.post("/authority-manager/articles/upload/commit")
    async def authority_manager_article_upload_commit(
        request: Request,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """US-113: ready_only or process_now Markdown upload commit."""
        form = await request.form()
        uploads = _multipart_uploads(form)
        if len(uploads) != 1:
            return _upload_multiple_files_response()
        file = uploads[0]
        mode_raw = form.get("mode")
        dry_run_raw = form.get("dry_run", "true")
        destination_path = form.get("destination_path")
        if destination_path is not None and not isinstance(destination_path, str):
            destination_path = None
        mode = str(mode_raw or "").strip()
        dry_run_flag = str(dry_run_raw).strip().lower() in {"1", "true", "yes", "on"}
        normalized_mode = mode
        if normalized_mode not in {MODE_READY_ONLY, MODE_PROCESS_NOW}:
            aliases = {
                "dejar_en_ready": MODE_READY_ONLY,
                "ready": MODE_READY_ONLY,
                "procesar_ahora": MODE_PROCESS_NOW,
                "process_now": MODE_PROCESS_NOW,
            }
            normalized_mode = aliases.get(normalized_mode, normalized_mode)
        raw = await file.read()
        result = commit_upload(
            settings.base_path,
            raw_bytes=raw,
            original_filename=file.filename or "",
            mode=normalized_mode,
            dry_run=dry_run_flag,
            operator=_operator_for_audit(request),
            client_destination_path=destination_path,
            environ=os.environ,
        )
        logger.info(
            "authority-manager article upload commit status=%s mode=%s dry_run=%s "
            "ok=%s campaign_id=%s",
            result.status,
            result.mode,
            result.dry_run,
            result.ok,
            result.campaign_id,
        )
        return result.to_dict()

    @app.post("/process-file")
    def process_file(
        body: ProcessFileRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        run_id = generate_run_id()
        started_at = utc_now_iso()
        relative_path = body.relative_path
        filename = derive_filename(relative_path)

        metadata_readiness = check_metadata_runs_ready(settings.base_path)
        if not metadata_readiness.ready:
            errors = [metadata_readiness.error_code or "metadata_runs_not_ready"]
            logger.info(
                "process-file run_id=%s status=failed metadata_written=false "
                "relative_path=%s",
                run_id,
                relative_path,
            )
            return build_process_file_response(
                run_id=run_id,
                status="failed",
                metadata_written=False,
                folders_ready=False,
                relative_path=relative_path,
                filename=filename,
                size_bytes=None,
                content_sha256=None,
                markdown_content=None,
                errors=errors,
            )

        folder_validation = validate_folders(settings.base_path)
        folders_ready = folder_validation.folders_ready

        if not folders_ready:
            completed_at = utc_now_iso()
            errors = ["editorial_folders_not_ready"]
            payload = build_process_file_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                folders_ready=False,
                relative_path=relative_path,
                filename=filename,
                size_bytes=None,
                content_sha256=None,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "process-file run_id=%s status=failed folders_ready=false "
                "metadata_written=%s relative_path=%s",
                run_id,
                metadata_written,
                relative_path,
            )
            return build_process_file_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                folders_ready=False,
                relative_path=relative_path,
                filename=filename,
                size_bytes=None,
                content_sha256=None,
                markdown_content=None,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
            )

        read_result = read_blog_post_file(settings.base_path, relative_path)
        completed_at = utc_now_iso()
        status = "completed" if not read_result.errors else "failed"
        payload = build_process_file_metadata_payload(
            run_id=run_id,
            status=status,
            base_path=settings.base_path,
            folders_ready=True,
            relative_path=read_result.relative_path,
            filename=read_result.filename,
            size_bytes=read_result.size_bytes,
            content_sha256=read_result.content_sha256,
            errors=read_result.errors,
            started_at=started_at,
            completed_at=completed_at,
        )
        metadata_written = write_run_metadata(settings.base_path, run_id, payload)
        errors = list(read_result.errors)
        if not metadata_written:
            status = "failed"
            errors = errors + ["metadata_write_failed"]

        logger.info(
            "process-file run_id=%s status=%s relative_path=%s size_bytes=%s",
            run_id,
            status,
            read_result.relative_path,
            read_result.size_bytes,
        )
        if read_result.content_sha256:
            logger.debug(
                "process-file run_id=%s content_sha256=%s",
                run_id,
                read_result.content_sha256,
            )

        return build_process_file_response(
            run_id=run_id,
            status=status,
            metadata_written=metadata_written,
            folders_ready=True,
            relative_path=read_result.relative_path,
            filename=read_result.filename,
            size_bytes=read_result.size_bytes,
            content_sha256=read_result.content_sha256,
            markdown_content=read_result.markdown_content,
            errors=errors,
        )

    @app.post("/write-linkedin-draft")
    def write_linkedin_draft(
        body: WriteLinkedinDraftRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        run_id = generate_run_id()
        started_at = utc_now_iso()
        source_relative_path = body.source_relative_path
        source_content_sha256 = body.source_content_sha256

        metadata_readiness = check_metadata_runs_ready(settings.base_path)
        if not metadata_readiness.ready:
            errors = [metadata_readiness.error_code or "metadata_runs_not_ready"]
            logger.info(
                "write-linkedin-draft run_id=%s status=failed metadata_written=false "
                "source_relative_path=%s",
                run_id,
                source_relative_path,
            )
            return build_write_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=False,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                errors=errors,
            )

        review_readiness = check_review_dir_ready(settings.base_path)
        path_errors = validate_source_path_shape(
            settings.base_path, source_relative_path
        )

        if not review_readiness.ready:
            completed_at = utc_now_iso()
            errors = [review_readiness.error_code or "review_dir_not_ready"]
            payload = build_write_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                title=body.title,
                slug_hint=body.slug_hint,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "write-linkedin-draft run_id=%s status=failed draft_written=false "
                "metadata_written=%s source_relative_path=%s",
                run_id,
                metadata_written,
                source_relative_path,
            )
            return build_write_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
            )

        if path_errors:
            completed_at = utc_now_iso()
            payload = build_write_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                title=body.title,
                slug_hint=body.slug_hint,
                errors=path_errors,
                started_at=started_at,
                completed_at=completed_at,
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "write-linkedin-draft run_id=%s status=failed draft_written=false "
                "metadata_written=%s source_relative_path=%s errors=%s",
                run_id,
                metadata_written,
                source_relative_path,
                path_errors,
            )
            return build_write_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                errors=path_errors if metadata_written else path_errors + ["metadata_write_failed"],
            )

        draft_result = write_draft_file(
            settings.base_path,
            draft_content=body.draft_content,
            source_relative_path=source_relative_path,
            slug_hint=body.slug_hint,
            run_id=run_id,
        )

        if draft_result.errors:
            completed_at = utc_now_iso()
            errors = list(draft_result.errors)
            payload = build_write_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                title=body.title,
                slug_hint=body.slug_hint,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "write-linkedin-draft run_id=%s status=failed draft_written=false "
                "metadata_written=%s source_relative_path=%s errors=%s",
                run_id,
                metadata_written,
                source_relative_path,
                errors,
            )
            return build_write_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
            )

        completed_at = utc_now_iso()
        payload = build_write_linkedin_draft_metadata_payload(
            run_id=run_id,
            status="completed",
            base_path=settings.base_path,
            source_relative_path=source_relative_path,
            draft_relative_path=draft_result.draft_relative_path,
            source_content_sha256=source_content_sha256,
            draft_content_sha256=draft_result.draft_content_sha256,
            size_bytes=draft_result.size_bytes,
            draft_written=True,
            title=body.title,
            slug_hint=body.slug_hint,
            errors=[],
            started_at=started_at,
            completed_at=completed_at,
        )
        metadata_written = write_run_metadata(settings.base_path, run_id, payload)
        errors: list[str] = []
        status = "completed"
        if not metadata_written:
            status = "failed"
            errors = ["metadata_write_failed"]

        logger.info(
            "write-linkedin-draft run_id=%s status=%s draft_written=true "
            "metadata_written=%s source_relative_path=%s draft_relative_path=%s "
            "size_bytes=%s",
            run_id,
            status,
            metadata_written,
            source_relative_path,
            draft_result.draft_relative_path,
            draft_result.size_bytes,
        )
        if draft_result.draft_content_sha256:
            logger.debug(
                "write-linkedin-draft run_id=%s draft_content_sha256=%s",
                run_id,
                draft_result.draft_content_sha256,
            )

        return build_write_linkedin_draft_response(
            run_id=run_id,
            status=status,
            metadata_written=metadata_written,
            source_relative_path=source_relative_path,
            source_content_sha256=source_content_sha256,
            draft_written=True,
            draft_relative_path=draft_result.draft_relative_path,
            draft_content_sha256=draft_result.draft_content_sha256,
            size_bytes=draft_result.size_bytes,
            errors=errors,
        )

    @app.post("/authority-manager/ai/suggestion-preview")
    def deepseek_suggestion_preview(
        body: DeepSeekSuggestionPreviewRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict[str, Any]:
        """Return a bounded DeepSeek suggestion without persisting or mutating state."""
        deepseek_load = load_deepseek_settings(os.environ)
        if deepseek_load.config_invalid or deepseek_load.settings is None:
            return {
                "status": "failed",
                "preview_only": True,
                "suggestion": None,
                "error_code": "deepseek_config_invalid",
                "safe_action": body.safe_action,
            }
        settings = deepseek_load.settings
        if not settings.is_configured:
            return {
                "status": "failed",
                "preview_only": True,
                "suggestion": None,
                "error_code": "deepseek_api_key_missing",
                "safe_action": body.safe_action,
            }

        measured_states = {"configured", "measured_zero"}
        measured = [item for item in body.evidence if item.state in measured_states]
        evidence_text = "; ".join(
            f"{item.label}={item.value if item.value is not None else 0}{item.unit}"
            f" (fuente: {item.source or 'no indicada'})"
            for item in measured
        ) or "ninguna"
        guard = (
            "Responde en español con una sugerencia operativa breve. Usa únicamente la evidencia medida "
            "que aparece abajo. La agenda, los estados programados, pendientes, sin permiso o no disponibles "
            "no son métricas de rendimiento. No inventes alcance, impresiones, seguidores, engagement, "
            "tendencias ni efectividad. Si no hay evidencia suficiente, dilo explícitamente. Esto es solo "
            "una sugerencia: no ejecutes ni describas una mutación automática."
        )
        messages = [
            {"role": "system", "content": guard},
            {
                "role": "user",
                "content": f"Solicitud del operador: {body.request}\nEvidencia medida: {evidence_text}",
            },
        ]
        generation = generate_linkedin_draft_content(settings, messages)
        if generation.error_code:
            return {
                "status": "failed",
                "preview_only": True,
                "suggestion": None,
                "error_code": generation.error_code,
                "provider": "deepseek",
                "model": settings.model,
                "safe_action": body.safe_action,
            }
        return {
            "status": "suggestion_ready",
            "preview_only": True,
            "suggestion": generation.content,
            "evidence": [item.model_dump() for item in measured],
            "provider": "deepseek",
            "model": settings.model,
            "expires_at": utc_now_iso(),
            "safe_action": body.safe_action,
        }

    @app.post("/generate-linkedin-draft")
    def generate_linkedin_draft(
        body: GenerateLinkedinDraftRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        run_id = generate_run_id()
        started_at = utc_now_iso()
        source_relative_path = body.source_relative_path
        source_content_sha256 = _resolve_source_content_sha256(
            body.markdown_content, body.source_content_sha256
        )
        slug_for_filename = _effective_slug_hint(body.slug_hint, body.variant)

        metadata_readiness = check_metadata_runs_ready(settings.base_path)
        if not metadata_readiness.ready:
            errors = [metadata_readiness.error_code or "metadata_runs_not_ready"]
            logger.info(
                "generate-linkedin-draft run_id=%s status=failed metadata_written=false "
                "source_relative_path=%s provider=%s",
                run_id,
                source_relative_path,
                PROVIDER_DEEPSEEK,
            )
            return build_generate_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=False,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                provider=PROVIDER_DEEPSEEK,
                model=None,
                errors=errors,
                **_generate_linkedin_draft_public_fields(body),
            )

        deepseek_load = load_deepseek_settings(os.environ)
        if deepseek_load.config_invalid or deepseek_load.settings is None:
            completed_at = utc_now_iso()
            errors = ["deepseek_config_invalid"]
            payload = build_generate_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                provider=PROVIDER_DEEPSEEK,
                model=None,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
                **_generate_linkedin_draft_editorial_fields(body),
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "generate-linkedin-draft run_id=%s status=failed "
                "metadata_written=%s errors=%s",
                run_id,
                metadata_written,
                errors,
            )
            return build_generate_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                provider=PROVIDER_DEEPSEEK,
                model=None,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
                **_generate_linkedin_draft_public_fields(body),
            )

        deepseek_settings = deepseek_load.settings
        model_name = deepseek_settings.model

        if not deepseek_settings.is_configured:
            completed_at = utc_now_iso()
            errors = ["deepseek_api_key_missing"]
            payload = build_generate_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
                **_generate_linkedin_draft_editorial_fields(body),
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "generate-linkedin-draft run_id=%s status=failed "
                "metadata_written=%s model=%s errors=%s",
                run_id,
                metadata_written,
                model_name,
                errors,
            )
            return build_generate_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
                **_generate_linkedin_draft_public_fields(body),
            )

        review_readiness = check_review_dir_ready(settings.base_path)
        if not review_readiness.ready:
            completed_at = utc_now_iso()
            errors = [review_readiness.error_code or "review_dir_not_ready"]
            payload = build_generate_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
                **_generate_linkedin_draft_editorial_fields(body),
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "generate-linkedin-draft run_id=%s status=failed draft_written=false "
                "metadata_written=%s source_relative_path=%s errors=%s",
                run_id,
                metadata_written,
                source_relative_path,
                errors,
            )
            return build_generate_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
                **_generate_linkedin_draft_public_fields(body),
            )

        path_errors = validate_source_path_shape(
            settings.base_path, source_relative_path
        )
        if path_errors:
            completed_at = utc_now_iso()
            payload = build_generate_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                errors=path_errors,
                started_at=started_at,
                completed_at=completed_at,
                **_generate_linkedin_draft_editorial_fields(body),
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "generate-linkedin-draft run_id=%s status=failed draft_written=false "
                "metadata_written=%s source_relative_path=%s errors=%s",
                run_id,
                metadata_written,
                source_relative_path,
                path_errors,
            )
            return build_generate_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                errors=path_errors if metadata_written else path_errors + ["metadata_write_failed"],
                **_generate_linkedin_draft_public_fields(body),
            )

        messages = build_chat_messages(
            markdown_content=body.markdown_content,
            title=body.title,
            tone=body.tone,
            audience=body.audience,
            variant=body.variant,
            source_public_url=body.source_public_url,
            topic_theme=body.topic_theme,
        )
        generation = generate_linkedin_draft_content(deepseek_settings, messages)
        if generation.error_code:
            completed_at = utc_now_iso()
            errors = [generation.error_code]
            payload = build_generate_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
                **_generate_linkedin_draft_editorial_fields(body),
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "generate-linkedin-draft run_id=%s status=failed draft_written=false "
                "metadata_written=%s model=%s errors=%s",
                run_id,
                metadata_written,
                model_name,
                errors,
            )
            return build_generate_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
                **_generate_linkedin_draft_public_fields(body),
            )

        generated_text = generation.content
        assert generated_text is not None

        draft_result = write_draft_file(
            settings.base_path,
            draft_content=generated_text,
            source_relative_path=source_relative_path,
            slug_hint=slug_for_filename,
            run_id=run_id,
        )

        if draft_result.errors:
            completed_at = utc_now_iso()
            errors = list(draft_result.errors)
            payload = build_generate_linkedin_draft_metadata_payload(
                run_id=run_id,
                status="failed",
                base_path=settings.base_path,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                source_relative_path=source_relative_path,
                draft_relative_path=None,
                source_content_sha256=source_content_sha256,
                draft_content_sha256=None,
                size_bytes=None,
                draft_written=False,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
                **_generate_linkedin_draft_editorial_fields(body),
            )
            metadata_written = write_run_metadata(
                settings.base_path, run_id, payload
            )
            logger.info(
                "generate-linkedin-draft run_id=%s status=failed draft_written=false "
                "metadata_written=%s source_relative_path=%s errors=%s",
                run_id,
                metadata_written,
                source_relative_path,
                errors,
            )
            return build_generate_linkedin_draft_response(
                run_id=run_id,
                status="failed",
                metadata_written=metadata_written,
                source_relative_path=source_relative_path,
                source_content_sha256=source_content_sha256,
                draft_written=False,
                draft_relative_path=None,
                draft_content_sha256=None,
                size_bytes=None,
                provider=PROVIDER_DEEPSEEK,
                model=model_name,
                errors=errors if metadata_written else errors + ["metadata_write_failed"],
                **_generate_linkedin_draft_public_fields(body),
            )

        completed_at = utc_now_iso()
        payload = build_generate_linkedin_draft_metadata_payload(
            run_id=run_id,
            status="completed",
            base_path=settings.base_path,
            provider=PROVIDER_DEEPSEEK,
            model=model_name,
            source_relative_path=source_relative_path,
            draft_relative_path=draft_result.draft_relative_path,
            source_content_sha256=source_content_sha256,
            draft_content_sha256=draft_result.draft_content_sha256,
            size_bytes=draft_result.size_bytes,
            draft_written=True,
            errors=[],
            started_at=started_at,
            completed_at=completed_at,
            **_generate_linkedin_draft_editorial_fields(body),
        )
        metadata_written = write_run_metadata(settings.base_path, run_id, payload)
        errors: list[str] = []
        status = "completed"
        if not metadata_written:
            status = "failed"
            errors = ["metadata_write_failed"]

        logger.info(
            "generate-linkedin-draft run_id=%s status=%s draft_written=true "
            "metadata_written=%s source_relative_path=%s draft_relative_path=%s "
            "model=%s provider=%s size_bytes=%s",
            run_id,
            status,
            metadata_written,
            source_relative_path,
            draft_result.draft_relative_path,
            model_name,
            PROVIDER_DEEPSEEK,
            draft_result.size_bytes,
        )
        if draft_result.draft_content_sha256:
            logger.debug(
                "generate-linkedin-draft run_id=%s draft_content_sha256=%s",
                run_id,
                draft_result.draft_content_sha256,
            )

        return build_generate_linkedin_draft_response(
            run_id=run_id,
            status=status,
            metadata_written=metadata_written,
            source_relative_path=source_relative_path,
            source_content_sha256=source_content_sha256,
            draft_written=True,
            draft_relative_path=draft_result.draft_relative_path,
            draft_content_sha256=draft_result.draft_content_sha256,
            size_bytes=draft_result.size_bytes,
            provider=PROVIDER_DEEPSEEK,
            model=model_name,
            errors=errors,
            generated_draft_content=generated_text if status == "completed" else None,
            **_generate_linkedin_draft_public_fields(body),
        )

    @app.post("/generate-linkedin-package")
    def generate_linkedin_package_endpoint(
        body: GenerateLinkedInPackageRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = generate_linkedin_package(
            settings.base_path,
            campaign_id=body.campaign_id,
            source_relative_path=body.source_relative_path,
            variants=body.variants,
            topic_theme=body.topic_theme,
            site_url=body.site_url,
            environ=os.environ,
        )
        logger.info(
            "generate-linkedin-package status=%s campaign_id=%s state=%s",
            result.status,
            result.campaign_id,
            result.state,
        )
        payload = result.to_dict()
        if result.campaign_id:
            try:
                payload["capabilities"] = get_campaign_action_capabilities(settings.base_path, result.campaign_id)
                projection = get_article_projection(settings.base_path).get("campaigns", [])
                persisted = next((item for item in projection if item.get("campaign_id") == result.campaign_id), None)
                payload["linkedin_package_ready"] = bool(persisted and persisted.get("linkedin_package_ready"))
                if result.status == "completed" and not payload["linkedin_package_ready"]:
                    payload["status"] = "failed"
                    payload["errors"] = ["linkedin_package_persistence_mismatch"]
            except (FileNotFoundError, ValueError):
                pass
        return payload

    @app.post("/schedule-linkedin-distribution")
    def schedule_linkedin_distribution_endpoint(
        body: ScheduleLinkedInDistributionRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = schedule_linkedin_distribution(
            settings.base_path,
            campaign_id=body.campaign_id,
            source_relative_path=body.source_relative_path,
            strategy=body.strategy,
            start_at_utc=body.start_at_utc,
            timezone=body.timezone,
            dry_run=body.dry_run,
        )
        logger.info(
            "schedule-linkedin-distribution status=%s campaign_id=%s state=%s strategy=%s",
            result.status,
            result.campaign_id,
            result.state,
            result.strategy,
        )
        return result.to_dict()

    @app.post("/queue-linkedin-publication")
    def queue_linkedin_publication_endpoint(
        body: QueueLinkedInPublicationRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = queue_linkedin_publication(
            settings.base_path,
            campaign_id=body.campaign_id,
            variant=body.variant,
            dry_run=body.dry_run,
            safety_delay_minutes=body.safety_delay_minutes,
            publish_after_utc=body.publish_after_utc,
            recovery_confirmation=body.recovery_confirmation,
            environ=os.environ,
        )
        logger.info(
            "queue-linkedin-publication status=%s campaign_id=%s variant=%s dry_run=%s",
            result.status,
            result.campaign_id,
            result.variant,
            result.dry_run,
        )
        return result.to_dict()

    @app.post("/publish-linkedin-due-variants")
    def publish_linkedin_due_variants_endpoint(
        body: PublishLinkedInDueVariantsRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = publish_linkedin_due_variants(
            settings.base_path,
            campaign_id=body.campaign_id,
            variant=body.variant,
            dry_run=body.dry_run,
            publish_now=body.publish_now,
            auto_queue_pending=body.auto_queue_pending,
            environ=os.environ,
        )
        auto_queued = sum(
            1
            for item in result.auto_queue_results
            if item.status == "completed" and not item.skipped
        )
        published = sum(
            1
            for item in result.results
            if item.publish_state == "published" and item.status == "completed"
        )
        skipped = sum(item.skipped for item in result.auto_queue_results) + sum(
            item.skipped for item in result.results
        )
        logger.info(
            "publish-linkedin-due-variants status=%s dry_run=%s publish_now=%s "
            "auto_queue_pending=%s queued=%s published=%s skipped=%s results=%s",
            result.status,
            result.dry_run,
            result.publish_now,
            body.auto_queue_pending,
            auto_queued,
            published,
            skipped,
            len(result.results),
        )
        payload = result.to_dict()
        if body.campaign_id:
            try:
                payload["campaign_id"] = body.campaign_id
                payload["capabilities"] = get_campaign_action_capabilities(settings.base_path, body.campaign_id)
            except (FileNotFoundError, ValueError):
                pass
        return payload

    @app.post("/generate-x-distribution")
    def generate_x_distribution_endpoint(
        body: GenerateXDistributionRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        deepseek_load = load_deepseek_settings(dict(os.environ))
        deepseek_settings = (
            deepseek_load.settings
            if deepseek_load.settings is not None
            and deepseek_load.settings.is_configured
            and not deepseek_load.config_invalid
            else None
        )
        result = generate_x_distribution(
            settings.base_path,
            campaign_id=body.campaign_id,
            dry_run=body.dry_run,
            start_at_utc=body.start_at_utc,
            environ=os.environ,
            generate_content=generate_linkedin_draft_content,
            deepseek_settings=deepseek_settings,
        )
        logger.info(
            "generate-x-distribution status=%s campaign_id=%s dry_run=%s posts=%s",
            result.status,
            result.campaign_id,
            result.dry_run,
            len(result.posts),
        )
        return result.to_dict()

    @app.post("/publish-x-due-posts")
    def publish_x_due_posts_endpoint(
        body: PublishXDuePostsRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = publish_x_due_posts(
            settings.base_path,
            campaign_id=body.campaign_id,
            x_post_id=body.x_post_id,
            dry_run=body.dry_run,
            publish_now=body.publish_now,
            environ=os.environ,
        )
        published = sum(
            1
            for item in result.results
            if item.status == "completed" and item.publish_state == "published"
        )
        logger.info(
            "publish-x-due-posts status=%s dry_run=%s publish_now=%s published=%s results=%s",
            result.status,
            result.dry_run,
            result.publish_now,
            published,
            len(result.results),
        )
        return result.to_dict()

    @app.post("/reschedule-x-post")
    def reschedule_x_post_endpoint(
        body: RescheduleXPostRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = reschedule_x_post(
            settings.base_path,
            campaign_id=body.campaign_id,
            x_post_id=body.x_post_id,
            new_scheduled_at_utc=body.new_scheduled_at_utc,
            dry_run=body.dry_run,
            reason=body.reason,
        )
        logger.info(
            "reschedule-x-post status=%s campaign_id=%s x_post_id=%s dry_run=%s",
            result.status,
            result.campaign_id,
            result.x_post_id,
            result.dry_run,
        )
        return result.to_dict()

    @app.post("/update-x-post-text")
    def update_x_post_text_endpoint(
        body: UpdateXPostTextRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = update_x_post_text(
            settings.base_path,
            campaign_id=body.campaign_id,
            x_post_id=body.x_post_id,
            text=body.text,
            dry_run=body.dry_run,
            reason=body.reason,
        )
        logger.info(
            "update-x-post-text status=%s campaign_id=%s x_post_id=%s dry_run=%s",
            result.status,
            result.campaign_id,
            result.x_post_id,
            result.dry_run,
        )
        return result.to_dict()

    @app.post("/cancel-x-post")
    def cancel_x_post_endpoint(
        body: CancelXPostRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = cancel_x_post(
            settings.base_path,
            campaign_id=body.campaign_id,
            x_post_id=body.x_post_id,
            dry_run=body.dry_run,
            reason=body.reason,
        )
        logger.info(
            "cancel-x-post status=%s campaign_id=%s x_post_id=%s dry_run=%s",
            result.status,
            result.campaign_id,
            result.x_post_id,
            result.dry_run,
        )
        return result.to_dict()

    @app.get("/x/health")
    def x_publication_health_endpoint(
        _auth: None = Depends(require_api_key),
    ) -> dict:
        return get_x_publication_health(
            settings.base_path,
            environ=os.environ,
        ).to_dict()

    @app.get("/x/publication-control")
    def x_publication_control_get_endpoint(
        _auth: None = Depends(require_api_key),
    ) -> dict:
        return load_x_publication_control(environ=os.environ).to_dict()

    @app.put("/x/publication-control")
    def x_publication_control_put_endpoint(
        body: XPublicationControlPutRequest,
        request: Request,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        actor = request.headers.get("X-Operator-Actor", "api-key")
        snapshot, errors = save_x_publication_control(
            enabled=body.enabled,
            actor=actor,
            reason=body.reason,
            expected_row_version=body.expected_row_version,
            confirmation=body.confirmation,
            environ=os.environ,
        )
        if errors:
            status_code = 409 if errors[0].get("code", "").endswith("concurrent_update") else 422
            raise HTTPException(status_code=status_code, detail=errors)
        assert snapshot is not None
        return snapshot.to_dict()

    @app.post("/cancel-linkedin-publication")
    def cancel_linkedin_publication_endpoint(
        body: CancelLinkedInPublicationRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = cancel_linkedin_publication(
            settings.base_path,
            campaign_id=body.campaign_id,
            variant=body.variant,
            dry_run=body.dry_run,
            reason=body.reason,
            idempotency_key=body.idempotency_key,
        )
        logger.info(
            "cancel-linkedin-publication status=%s campaign_id=%s variant=%s dry_run=%s phase=%s",
            result.status,
            result.campaign_id,
            result.variant,
            result.dry_run,
            result.phase,
        )
        return result.to_dict()

    @app.post("/correct-linkedin-variant")
    def correct_linkedin_variant_endpoint(
        body: CorrectLinkedInVariantRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = correct_linkedin_variant(
            settings.base_path,
            campaign_id=body.campaign_id,
            variant=body.variant,
            draft_content=body.draft_content,
            dry_run=body.dry_run,
            reason=body.reason,
            idempotency_key=body.idempotency_key,
            auto_queue_eligible=body.auto_queue_eligible,
        )
        logger.info(
            "correct-linkedin-variant status=%s campaign_id=%s variant=%s dry_run=%s",
            result.status,
            result.campaign_id,
            result.variant,
            result.dry_run,
        )
        return result.to_dict()

    @app.post("/defer-linkedin-variant")
    def defer_linkedin_variant_endpoint(
        body: DeferLinkedInVariantRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = defer_linkedin_variant(
            settings.base_path,
            campaign_id=body.campaign_id,
            variant=body.variant,
            new_scheduled_at_utc=body.new_scheduled_at_utc,
            dry_run=body.dry_run,
            reason=body.reason,
            idempotency_key=body.idempotency_key,
            actor=body.actor,
            source=body.source,
            operator_timezone=body.operator_timezone,
            environ=os.environ,
        )
        logger.info(
            "defer-linkedin-variant status=%s campaign_id=%s variant=%s dry_run=%s",
            result.status,
            result.campaign_id,
            result.variant,
            result.dry_run,
        )
        return result.to_dict()

    @app.post("/replan-linkedin-cadence-conflicts")
    def replan_linkedin_cadence_conflicts_endpoint(
        body: ReplanLinkedInCadenceConflictsRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """US-089: shift cadence-conflicted pending/queued LinkedIn slots forward."""
        targets_payload = None
        if body.targets is not None:
            targets_payload = [
                {"campaign_id": t.campaign_id, "variant_id": t.variant_id}
                for t in body.targets
            ]
        result = replan_linkedin_cadence_conflicts(
            settings.base_path,
            dry_run=body.dry_run,
            campaign_id=body.campaign_id,
            targets=targets_payload,
            operator_timezone=body.operator_timezone,
            actor=body.actor,
            source=body.source,
            reason=body.reason,
            environ=os.environ,
        )
        logger.info(
            "replan-linkedin-cadence-conflicts status=%s dry_run=%s "
            "targets=%s metadata_written=%s",
            result.status,
            result.dry_run,
            len(result.targets),
            result.metadata_written,
        )
        return result.to_dict()

    @app.post("/repair-linkedin-campaign-schedule")
    def repair_linkedin_campaign_schedule_endpoint(
        body: RepairLinkedInCampaignScheduleRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """US-115: preview/apply a campaign-level LinkedIn schedule repair."""
        result = repair_linkedin_campaign_schedule(
            settings.base_path,
            campaign_id=body.campaign_id,
            dry_run=body.dry_run,
            operator_timezone=body.operator_timezone,
            actor=body.actor,
            source=body.source,
            reason=body.reason,
            environ=os.environ,
        )
        logger.info(
            "repair-linkedin-campaign-schedule status=%s campaign_id=%s "
            "dry_run=%s targets=%s metadata_written=%s",
            result.status,
            result.campaign_id,
            result.dry_run,
            len(result.targets),
            result.metadata_written,
        )
        return result.to_dict()

    @app.post("/repair-linkedin-preview")
    def repair_linkedin_preview_endpoint(
        body: RepairLinkedInPreviewRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = repair_linkedin_preview(
            settings.base_path,
            campaign_id=body.campaign_id,
            environ=os.environ,
            dry_run=body.dry_run,
        )
        logger.info(
            "repair-linkedin-preview status=%s campaign_id=%s dry_run=%s metadata_written=%s",
            result.status,
            result.campaign_id,
            result.dry_run,
            result.metadata_written,
        )
        return result.to_dict()

    @app.post("/reopen-linkedin-variant")
    def reopen_linkedin_variant_endpoint(
        body: ReopenLinkedInVariantRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = reopen_linkedin_variant(
            settings.base_path,
            campaign_id=body.campaign_id,
            variant=body.variant,
            new_scheduled_at_utc=body.new_scheduled_at_utc,
            dry_run=body.dry_run,
            reason=body.reason,
            idempotency_key=body.idempotency_key,
            actor=body.actor,
            source=body.source,
            operator_timezone=body.operator_timezone,
            environ=os.environ,
        )
        logger.info(
            "reopen-linkedin-variant status=%s campaign_id=%s variant=%s dry_run=%s "
            "publish_state=%s",
            result.status,
            result.campaign_id,
            result.variant,
            result.dry_run,
            result.publish_state,
        )
        return result.to_dict()

    @app.post("/validate-linkedin-article-preview")
    def validate_linkedin_article_preview_endpoint(
        body: ValidateLinkedInArticlePreviewRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = validate_linkedin_article_preview(
            settings.base_path,
            campaign_id=body.campaign_id,
            dry_run=body.dry_run,
            environ=os.environ,
        )
        logger.info(
            "validate-linkedin-article-preview status=%s campaign_id=%s dry_run=%s codes=%s",
            result.status,
            result.campaign_id,
            result.dry_run,
            len(result.codes),
        )
        return result.to_dict()

    @app.get("/linkedin/oauth/authorize", response_model=None)
    def linkedin_oauth_authorize(
        redirect: bool = Query(default=False),
        _auth: None = Depends(require_api_key),
    ):
        result = build_authorize_result(os.environ)
        if result.status != "completed" or not result.authorization_url:
            return {
                "status": result.status,
                "errors": result.errors,
            }
        if redirect:
            return RedirectResponse(url=result.authorization_url, status_code=302)
        return {"authorization_url": result.authorization_url}

    @app.get("/linkedin/oauth/callback")
    def linkedin_oauth_callback(
        code: str | None = None,
        state: str | None = None,
        error: str | None = None,
        error_description: str | None = None,
    ) -> HTMLResponse:
        result = handle_oauth_callback(
            code=code,
            state=state,
            error=error,
            error_description=error_description,
            environ=os.environ,
        )
        title = "LinkedIn OAuth"
        safe_message = html.escape(result.message, quote=True)
        if result.status == "completed":
            body = f"<h1>Authorization successful</h1><p>{safe_message}</p>"
        else:
            body = f"<h1>Authorization failed</h1><p>{safe_message}</p>"
        safe_title = html.escape(title, quote=True)
        html_doc = (
            f"<!DOCTYPE html><html><head><title>{safe_title}</title></head>"
            f"<body>{body}</body></html>"
        )
        return HTMLResponse(content=html_doc, status_code=result.http_status)

    @app.get("/linkedin/oauth/status")
    def linkedin_oauth_status(_auth: None = Depends(require_api_key)) -> dict:
        result = build_oauth_status(os.environ)
        return result.to_dict()

    @app.post("/complete-flow-a-ready-path")
    def complete_flow_a_ready_path_endpoint(
        body: CompleteFlowAReadyPathRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = complete_flow_a_ready_path(
            settings.base_path,
            campaign_id=body.campaign_id,
            source_relative_path=body.source_relative_path,
            update_calendar=body.update_calendar,
        )
        logger.info(
            "complete-flow-a-ready-path status=%s campaign_id=%s "
            "source_lifecycle_status=%s calendar_update_status=%s",
            result.status,
            result.campaign_id,
            result.source_lifecycle_status,
            result.calendar_update_status,
        )
        return result.to_dict()

    @app.post("/publish-blog-post")
    def publish_blog_post_endpoint(
        body: PublishBlogPostRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        site_url = body.site_url or DEFAULT_SITE_URL
        github_pages_repo_path = os.environ.get(ENV_REPO_PATH, "").strip() or None
        result = publish_blog_post(
            settings.base_path,
            body.source_relative_path,
            site_url=site_url,
            public_slug_override=body.public_slug,
            github_pages_repo_path=github_pages_repo_path,
            environ=os.environ,
            git_publication=body.git_publication,
            live_site_confirmation=body.live_site_confirmation,
        )
        logger.info(
            "publish-blog-post status=%s campaign_id=%s state=%s source_relative_path=%s",
            result.status,
            result.campaign_id,
            result.state,
            result.source_relative_path,
        )
        return result.to_dict()

    @app.post("/editorial-calendar/plan-due")
    def editorial_calendar_plan_due(
        body: PlanEditorialCalendarDueRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = plan_editorial_calendar_due(
            settings.base_path,
            now_utc=body.now_utc,
        )
        logger.info(
            "editorial-calendar/plan-due status=%s due_items=%s",
            result.status,
            len(result.due_items),
        )
        return result.to_dict()

    @app.get("/editorial-calendar/status")
    def editorial_calendar_status(_auth: None = Depends(require_api_key)) -> dict:
        result = get_editorial_calendar_status(settings.base_path)
        logger.info(
            "editorial-calendar/status status=%s calendar_present=%s",
            result.status,
            result.calendar_present,
        )
        return result.to_dict()

    @app.post("/editorial-calendar/update-item-schedule")
    def editorial_calendar_update_item_schedule(
        body: UpdateEditorialCalendarItemScheduleRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = update_editorial_calendar_item_schedule(
            settings.base_path,
            item_id=body.item_id,
            new_due_at_utc=body.new_due_at_utc,
            dry_run=body.dry_run,
            reason=body.reason,
            idempotency_key=body.idempotency_key,
            actor=body.actor,
            source=body.source,
            expected_calendar_fingerprint=body.expected_calendar_fingerprint,
            operator_timezone=body.operator_timezone,
            environ=os.environ,
        )
        logger.info(
            "editorial-calendar/update-item-schedule status=%s item_id=%s dry_run=%s",
            result.status,
            result.item_id,
            result.dry_run,
        )
        return result.to_dict()

    @app.get("/flow-a/operational-status")
    def flow_a_operational_status(
        now_utc: str | None = Query(default=None),
        _auth: None = Depends(require_api_key),
    ) -> dict:
        try:
            validated_now = (
                validate_canonical_utc_timestamp(now_utc)
                if now_utc is not None
                else None
            )
        except ValueError:
            raise HTTPException(
                status_code=422,
                detail="now_utc must be a canonical UTC timestamp",
            ) from None
        result = get_flow_a_operational_status(
            settings.base_path,
            now_utc=validated_now,
        )
        logger.info(
            "flow-a/operational-status status=%s executions=%s campaigns=%s "
            "delayed=%s data_issues=%s",
            result.status,
            sum(len(items) for items in result.executions.values()),
            len(result.campaigns),
            len(result.delayed_calendar_items),
            len(result.data_issues),
        )
        return result.to_dict()

    @app.get("/flow-a/campaign-index")
    def flow_a_campaign_index(_auth: None = Depends(require_api_key)) -> dict:
        projection = get_article_projection(settings.base_path)
        if projection.get("articles"):
            return projection
        return get_flow_a_campaign_index(settings.base_path)

    @app.get("/authority-manager/articles/{campaign_id}")
    def article_detail(campaign_id: str, _auth: None = Depends(require_api_key)) -> dict:
        try:
            return get_article_detail(settings.base_path, campaign_id)
        except FileNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from None
        except (ValueError, OSError) as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None

    @app.put("/authority-manager/articles/{campaign_id}/content")
    def article_content_update(
        campaign_id: str,
        body: ArticleContentUpdateRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        try:
            result = update_article_content(
                settings.base_path,
                campaign_id=campaign_id,
                markdown_content=body.markdown_content,
                expected_version=body.expected_version,
                actor=body.actor,
            )
        except (FileNotFoundError, ValueError, OSError) as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None
        if result.get("status") == "failed":
            code = (result.get("errors") or ["article_update_failed"])[0]
            raise HTTPException(status_code=409 if code == "article_concurrent_update" else 422, detail=code)
        return result

    @app.delete("/authority-manager/articles/{campaign_id}")
    def article_delete(
        campaign_id: str,
        body: ArticleDeleteRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        try:
            result = delete_article(
                settings.base_path,
                campaign_id=campaign_id,
                confirmation=body.confirmation,
                idempotency_key=body.idempotency_key,
            )
        except (FileNotFoundError, ValueError, OSError) as exc:
            raise HTTPException(status_code=404 if str(exc) == "article_not_found" else 422, detail=str(exc)) from None
        if result.get("status") == "failed":
            raise HTTPException(status_code=422, detail=(result.get("errors") or ["article_delete_failed"])[0])
        return result

    @app.post("/authority-manager/articles/{campaign_id}/schedule")
    def article_schedule(
        campaign_id: str,
        body: ArticleScheduleRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = schedule_article(
            settings.base_path,
            campaign_id=campaign_id,
            blog_at_utc=body.blog_at_utc,
            linkedin_at_utc=body.linkedin_at_utc,
            dry_run=body.dry_run,
            expected_version=body.expected_version,
            strategy=body.strategy,
        )
        if result.get("status") == "failed":
            raise HTTPException(status_code=422, detail=(result.get("errors") or ["article_schedule_failed"])[0])
        if result.get("campaign_id") != campaign_id:
            raise HTTPException(status_code=409, detail="campaign_identity_mismatch")
        linkedin_anchor = result.get("linkedin_at_utc")
        if linkedin_anchor:
            try:
                anchor = datetime.fromisoformat(str(linkedin_anchor).replace("Z", "+00:00"))
                visibility = get_flow_a_schedule_visibility(
                    settings.base_path,
                    year=anchor.year,
                    month=anchor.month,
                    environ=os.environ,
                )
                persisted = any(
                    item.campaign_id == campaign_id
                    and item.channel == "linkedin"
                    and item.scheduled_at_utc == linkedin_anchor
                    for item in visibility.items
                )
            except (TypeError, ValueError, AttributeError):
                persisted = False
            if not persisted:
                raise HTTPException(status_code=409, detail="article_schedule_persistence_mismatch")
        return result

    @app.get("/flow-a/linkedin-variants/pending-supervision")
    def flow_a_linkedin_variants_pending_supervision(
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = get_pending_linkedin_variant_supervision(settings.base_path)
        logger.info(
            "flow-a/linkedin-variants/pending-supervision status=%s "
            "variants=%s issues=%s linkedin_publication_enabled=%s",
            result.status,
            len(result.variants),
            len(result.issues),
            result.linkedin_publication_enabled,
        )
        return result.to_dict()

    @app.get("/flow-a/derivative-queue")
    def flow_a_derivative_queue(
        state: str | None = Query(default=None),
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Expose durable derivative work for dashboard and article views."""

        selected_state: DerivativeQueueState | None = None
        if state is not None:
            try:
                selected_state = DerivativeQueueState(state)
            except ValueError:
                raise HTTPException(
                    status_code=422,
                    detail="state must be a valid derivative queue state",
                ) from None
        store = DerivativeQueueStore(
            settings.base_path / ".silverman" / "derivative_queue.json"
        )
        items = store.list()
        if selected_state is not None:
            items = [item for item in items if item.state is selected_state]
        return {
            "status": "ok",
            "count": len(items),
            "items": [item.to_dict() for item in items],
        }

    @app.get("/flow-a/derivative-queue/{queue_id}")
    def flow_a_derivative_queue_detail(
        queue_id: str,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        store = DerivativeQueueStore(
            settings.base_path / ".silverman" / "derivative_queue.json"
        )
        item = store.get(queue_id)
        if item is None:
            raise HTTPException(status_code=404, detail="derivative queue item not found")
        return {"status": "ok", "item": item.to_dict()}

    @app.post("/flow-a/derivative-queue/{queue_id}/{action}")
    def flow_a_derivative_queue_action(
        queue_id: str,
        action: Literal["retry", "resume", "cancel", "acknowledge"],
        dry_run: bool = Query(default=True),
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Plan or commit a queue-only action; publication side effects are out of scope."""

        store = DerivativeQueueStore(
            settings.base_path / ".silverman" / "derivative_queue.json"
        )
        item = store.get(queue_id)
        if item is None:
            raise HTTPException(status_code=404, detail="derivative queue item not found")
        if action in {"retry", "resume"}:
            if item.state is not DerivativeQueueState.RETRYABLE_FAILED or not item.can_retry:
                raise HTTPException(
                    status_code=409,
                    detail="derivative queue item is not eligible for retry/resume",
                )
            next_item = item.transition(
                DerivativeQueueState.PENDING,
                attempts=item.attempts + 1,
                diagnostics=None,
            )
        elif action == "cancel":
            if item.state in {
                DerivativeQueueState.COMPLETED,
                DerivativeQueueState.CANCELLED,
                DerivativeQueueState.ACKNOWLEDGED,
            }:
                raise HTTPException(status_code=409, detail="derivative queue item is terminal")
            next_item = item.transition(DerivativeQueueState.CANCELLED)
        else:
            if item.state not in {
                DerivativeQueueState.FAILED,
                DerivativeQueueState.CANCELLED,
                DerivativeQueueState.COMPLETED,
            }:
                raise HTTPException(status_code=409, detail="derivative queue item is not acknowledgeable")
            next_item = item.transition(DerivativeQueueState.ACKNOWLEDGED)
        if not dry_run:
            store.upsert(next_item)
        return {
            "status": "preview" if dry_run else "committed",
            "dry_run": dry_run,
            "action": action,
            "item": next_item.to_dict(),
        }

    @app.get("/flow-a/schedule-visibility")
    def flow_a_schedule_visibility(
        year: int | None = None,
        month: int | None = None,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = get_flow_a_schedule_visibility(
            settings.base_path,
            year=year,
            month=month,
            environ=os.environ,
        )
        logger.info(
            "flow-a/schedule-visibility status=%s year=%s month=%s "
            "items=%s issues=%s linkedin_publication_enabled=%s",
            result.status,
            result.year,
            result.month,
            len(result.items),
            len(result.issues),
            result.linkedin_publication_enabled,
        )
        return result.to_dict()

    def _decommissioned_console_response(request: Request) -> Response:
        """US-096: former embedded console URLs fail closed (prefer 410 + HTML)."""
        accept = (request.headers.get("accept") or "").lower()
        if "application/json" in accept and "text/html" not in accept:
            return JSONResponse(
                content=decommissioned_console_json(),
                status_code=410,
            )
        return HTMLResponse(
            content=decommissioned_console_html(),
            status_code=410,
        )

    @app.get(DECOMMISSIONED_CONSOLE_PATH, response_class=HTMLResponse)
    @app.get(f"{DECOMMISSIONED_CONSOLE_PATH}/", response_class=HTMLResponse)
    def flow_a_console_linkedin_variant_supervision_decommissioned(
        request: Request,
    ) -> Response:
        """Former worker-embedded console index — decommissioned (US-096)."""
        return _decommissioned_console_response(request)

    @app.get(
        f"{DECOMMISSIONED_CONSOLE_ASSETS_PREFIX}/{{asset_path:path}}",
        response_class=HTMLResponse,
    )
    def flow_a_console_linkedin_variant_supervision_assets_decommissioned(
        request: Request,
        asset_path: str,
    ) -> Response:
        """Former worker-embedded console assets — decommissioned (US-096)."""
        _ = asset_path
        return _decommissioned_console_response(request)

    @app.get("/flow-a/incomplete-campaign-recovery/{campaign_id}")
    def flow_a_incomplete_campaign_recovery_inspect(
        campaign_id: str,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        stripped = campaign_id.strip()
        if (
            not stripped
            or stripped.startswith("/")
            or ".." in stripped
            or "\\" in stripped
        ):
            raise HTTPException(status_code=422, detail="invalid campaign_id")
        try:
            validate_campaign_id(stripped)
        except CampaignLifecycleError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None
        result = inspect_incomplete_campaign_recovery(settings.base_path, stripped)
        logger.info(
            "flow-a/incomplete-campaign-recovery inspect campaign_id=%s "
            "outcome=%s reason_code=%s last_valid_stage=%s",
            result.campaign_id,
            result.outcome,
            result.reason_code,
            result.last_valid_stage,
        )
        payload = result.to_dict()
        if result.reason_code in {
            REASON_CAMPAIGN_NOT_FOUND,
            REASON_INVALID_CAMPAIGN_ID,
            REASON_MALFORMED_CAMPAIGN,
            REASON_NOT_FLOW_A,
        }:
            raise HTTPException(status_code=404, detail=payload)
        return payload

    @app.post("/flow-a/incomplete-campaign-recovery/resume")
    def flow_a_incomplete_campaign_recovery_resume(
        body: ResumeIncompleteCampaignRecoveryRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = resume_incomplete_campaign_recovery(
            settings.base_path,
            campaign_id=body.campaign_id,
            dry_run=body.dry_run,
            stop_after_stage=body.stop_after_stage,
        )
        logger.info(
            "flow-a/incomplete-campaign-recovery resume campaign_id=%s "
            "outcome=%s reason_code=%s dry_run=%s last_valid_stage=%s",
            result.campaign_id,
            result.outcome,
            result.reason_code,
            body.dry_run,
            result.last_valid_stage,
        )
        payload = result.to_dict()
        if result.reason_code in {
            REASON_CAMPAIGN_NOT_FOUND,
            REASON_INVALID_CAMPAIGN_ID,
            REASON_MALFORMED_CAMPAIGN,
            REASON_NOT_FLOW_A,
        }:
            raise HTTPException(status_code=404, detail=payload)
        return payload

    @app.post("/flow-a/incomplete-campaign-recovery/repair")
    def flow_a_incomplete_campaign_recovery_repair(
        body: RepairIncompleteCampaignRecoveryRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = repair_incomplete_campaign_recovery(
            settings.base_path,
            campaign_id=body.campaign_id,
            repair_action=body.repair_action,
            dry_run=body.dry_run,
        )
        logger.info(
            "flow-a/incomplete-campaign-recovery repair campaign_id=%s "
            "outcome=%s reason_code=%s repair_action=%s dry_run=%s",
            result.campaign_id,
            result.outcome,
            result.reason_code,
            body.repair_action,
            body.dry_run,
        )
        payload = result.to_dict()
        if result.reason_code in {
            REASON_CAMPAIGN_NOT_FOUND,
            REASON_INVALID_CAMPAIGN_ID,
            REASON_MALFORMED_CAMPAIGN,
            REASON_NOT_FLOW_A,
        }:
            raise HTTPException(status_code=404, detail=payload)
        return payload

    @app.post("/flow-a/incomplete-campaign-recovery/cancel")
    def flow_a_incomplete_campaign_recovery_cancel(
        body: CancelIncompleteCampaignRecoveryRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = cancel_incomplete_campaign_recovery(
            settings.base_path,
            campaign_id=body.campaign_id,
            dry_run=body.dry_run,
            reason_code=body.reason_code,
            summary=body.summary,
        )
        logger.info(
            "flow-a/incomplete-campaign-recovery cancel campaign_id=%s "
            "outcome=%s reason_code=%s dry_run=%s",
            result.campaign_id,
            result.outcome,
            result.reason_code,
            body.dry_run,
        )
        payload = result.to_dict()
        if result.reason_code in {
            REASON_CAMPAIGN_NOT_FOUND,
            REASON_INVALID_CAMPAIGN_ID,
            REASON_MALFORMED_CAMPAIGN,
            REASON_NOT_FLOW_A,
        }:
            raise HTTPException(status_code=404, detail=payload)
        return payload

    @app.post("/flow-a/operational-alerts/evaluate")
    def flow_a_operational_alerts_evaluate(
        body: EvaluateFlowAOperationalAlertsRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = evaluate_flow_a_operational_alerts(
            settings.base_path,
            now_utc=body.now_utc,
            emit=body.emit,
        )
        logger.info(
            "flow-a/operational-alerts/evaluate status=%s emit=%s alerts=%s "
            "emission=%s data_issues=%s",
            result.status,
            body.emit,
            len(result.alerts),
            result.emission.status,
            len(result.data_issues),
        )
        return result.to_dict()

    @app.post("/flow-a/operational-alerts/report-orchestration-failure")
    def flow_a_operational_alerts_report_orchestration_failure(
        body: ReportOrchestrationFailureRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = report_orchestration_failure(
            settings.base_path,
            workflow_id=body.workflow_id,
            reason_code=body.reason_code,
            observed_at_utc=body.observed_at_utc,
            execution_id=body.execution_id,
            node_name=body.node_name,
            campaign_id=body.campaign_id,
            run_id=body.run_id,
        )
        logger.info(
            "flow-a/operational-alerts/report-orchestration-failure "
            "fingerprint=%s workflow_id=%s reason_code=%s created=%s",
            result.fingerprint,
            result.workflow_id,
            result.reason_code,
            result.created,
        )
        return result.to_dict()

    @app.post("/editorial-calendar/execute-flow-a-due")
    def editorial_calendar_execute_flow_a_due(
        body: ExecuteEditorialCalendarFlowADueRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        result = execute_due_editorial_calendar_flow_a(
            settings.base_path,
            now_utc=body.now_utc,
            dry_run=body.dry_run,
            limit=body.limit,
            git_publication=body.git_publication,
            live_site_confirmation=body.live_site_confirmation,
        )
        logger.info(
            "editorial-calendar/execute-flow-a-due status=%s dry_run=%s items=%s counts=%s",
            result.status,
            result.dry_run,
            len(result.items),
            result.counts,
        )
        return result.to_dict()

    @app.post("/flow-b/gap-trigger")
    def post_flow_b_gap_trigger(
        body: FlowBGapTriggerRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated Flow B weekly gap trigger (US-082).

        When gap_trigger_enabled and inside the operator-local weekly window,
        detects next-week gaps and on gaps runs discovery + draft generation
        into blog-posts/pending-approval/ (capped by max_drafts_per_weekly_run).
        Never writes ready/, never publishes blog/LinkedIn, never approves/promotes.
        """
        validated_now = (
            validate_canonical_utc_timestamp(body.now_utc)
            if body.now_utc is not None
            else None
        )
        result = run_flow_b_gap_trigger(
            settings.base_path,
            now_utc=validated_now,
            dry_run=body.dry_run,
            force_window=body.force_window,
            environ=os.environ,
        )
        payload = result.to_dict()
        logger.info(
            "flow-b/gap-trigger status=%s iso_week=%s drafts=%s "
            "idempotency_key=%s dry_run=%s force_window=%s",
            result.status,
            result.target_week,
            len(result.drafts),
            result.idempotency_key,
            result.dry_run,
            result.force_window,
        )
        return payload

    @app.get("/flow-b/calendar-gaps")
    def get_flow_b_calendar_gaps(
        now_utc: str | None = Query(default=None),
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated detect-only next-week LinkedIn calendar gaps (US-077).

        Read-only: does not mutate campaigns, calendar, or drafts, and does not
        start discovery/draft/trigger. Detect may run when gap_trigger_enabled
        is false (flag echoed; auto-trigger remains US-082).
        """
        try:
            validated_now = (
                validate_canonical_utc_timestamp(now_utc)
                if now_utc is not None
                else None
            )
        except ValueError:
            raise HTTPException(
                status_code=422,
                detail="now_utc must be a canonical UTC timestamp",
            ) from None
        try:
            result = detect_next_week_calendar_gaps(
                settings.base_path,
                now_utc=validated_now,
                environ=os.environ,
            )
        except RuntimeError as exc:
            code = str(exc)
            if code in {
                ERROR_SETTINGS_STORE_NOT_CONFIGURED,
                "gap_operator_settings_store_not_configured",
            }:
                raise HTTPException(
                    status_code=503,
                    detail={
                        "errors": [
                            {
                                "field": "_store",
                                "code": ERROR_SETTINGS_STORE_NOT_CONFIGURED,
                                "message": "settings store is not configured",
                            }
                        ]
                    },
                ) from exc
            raise HTTPException(
                status_code=503,
                detail={
                    "errors": [
                        {
                            "field": "_store",
                            "code": ERROR_SETTINGS_STORE_UNAVAILABLE,
                            "message": "settings store is unavailable",
                        }
                    ]
                },
            ) from exc
        logger.info(
            "flow-b/calendar-gaps status=%s iso_week=%s gaps=%s "
            "settings_source=%s gap_trigger_enabled=%s read_only=%s",
            result.status,
            (result.target_week or {}).get("iso_week"),
            len(result.gaps),
            result.settings_source,
            result.gap_trigger_enabled,
            result.read_only,
        )
        return result.to_dict()

    @app.get("/flow-b/gap-operator-settings")
    def get_flow_b_gap_operator_settings(
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated read of Flow B gap operator settings (US-076)."""
        try:
            snapshot = load_gap_operator_settings(environ=os.environ)
        except RuntimeError as exc:
            code = str(exc)
            if code in {
                ERROR_SETTINGS_STORE_NOT_CONFIGURED,
                "gap_operator_settings_store_not_configured",
            }:
                raise HTTPException(
                    status_code=503,
                    detail={
                        "errors": [
                            {
                                "field": "_store",
                                "code": ERROR_SETTINGS_STORE_NOT_CONFIGURED,
                                "message": "settings store is not configured",
                            }
                        ]
                    },
                ) from exc
            raise HTTPException(
                status_code=503,
                detail={
                    "errors": [
                        {
                            "field": "_store",
                            "code": ERROR_SETTINGS_STORE_UNAVAILABLE,
                            "message": "settings store is unavailable",
                        }
                    ]
                },
            ) from exc
        logger.info(
            "flow-b/gap-operator-settings GET source=%s gap_trigger_enabled=%s",
            snapshot.source,
            snapshot.settings.get("gap_trigger_enabled"),
        )
        return snapshot.to_response_dict()

    @app.put("/flow-b/gap-operator-settings")
    def put_flow_b_gap_operator_settings(
        body: GapOperatorSettingsPutRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated full-document update of Flow B gap operator settings (US-076).

        Does not mutate SILVERMAN_LINKEDIN_PUBLICATION_ENABLED or publish to LinkedIn.
        """
        document = {
            "operator_timezone": body.operator_timezone,
            "gap_trigger_enabled": body.gap_trigger_enabled,
            "gap_scan_mode": body.gap_scan_mode,
            "weekly_run_local_day": body.weekly_run_local_day,
            "weekly_run_local_time": body.weekly_run_local_time,
            "min_lead_days": body.min_lead_days,
            "gap_posts_threshold": body.gap_posts_threshold,
            "max_drafts_per_weekly_run": body.max_drafts_per_weekly_run,
            "density_max_per_local_day": body.density_max_per_local_day,
        }
        try:
            snapshot, errors = save_gap_operator_settings(
                document,
                expected_row_version=body.expected_row_version,
            )
        except RuntimeError as exc:
            raise HTTPException(
                status_code=503,
                detail={
                    "errors": [
                        {
                            "field": "_store",
                            "code": ERROR_SETTINGS_STORE_UNAVAILABLE,
                            "message": "settings store is unavailable",
                        }
                    ]
                },
            ) from exc
        if errors:
            raise HTTPException(status_code=422, detail={"errors": errors})
        assert snapshot is not None
        logger.info(
            "flow-b/gap-operator-settings PUT source=%s gap_trigger_enabled=%s",
            snapshot.source,
            snapshot.settings.get("gap_trigger_enabled"),
        )
        return snapshot.to_response_dict()

    def _backlog_store_http_error(errors: list[dict[str, str]]) -> HTTPException:
        codes = {e.get("code") for e in errors}
        if ERROR_ITEM_NOT_FOUND in codes:
            return HTTPException(status_code=404, detail={"errors": errors})
        if ERROR_STORE_NOT_CONFIGURED in codes or ERROR_STORE_UNAVAILABLE in codes:
            return HTTPException(status_code=503, detail={"errors": errors})
        return HTTPException(status_code=422, detail={"errors": errors})

    def _backlog_write_document(body: EditorialContentBacklogWriteRequest) -> dict:
        document: dict = {
            "topic": body.topic,
            "audience": body.audience,
            "objective": body.objective,
            "format": body.format,
            "priority": body.priority,
            "status": body.status,
            "target_date": body.target_date,
            "linkedin_derivatives": [
                note.model_dump() for note in body.linkedin_derivatives
            ],
            "depends_on_item_ids": list(body.depends_on_item_ids),
        }
        if body.queue_rank is not None:
            document["queue_rank"] = body.queue_rank
        return document

    @app.get("/editorial/content-backlog")
    def get_editorial_content_backlog(
        status: str | None = None,
        priority: str | None = None,
        limit: int = DEFAULT_LIST_LIMIT,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated list of editorial content backlog items (US-049).

        Empty list is success. Store failure is distinct from emptiness.
        """
        if limit < 1 or limit > MAX_LIST_LIMIT:
            raise HTTPException(
                status_code=422,
                detail={
                    "errors": [
                        {
                            "field": "limit",
                            "code": "limit_invalid",
                            "message": f"limit must be between 1 and {MAX_LIST_LIMIT}",
                        }
                    ]
                },
            )
        if status is not None and status not in ALLOWED_STATUSES:
            raise HTTPException(
                status_code=422,
                detail={
                    "errors": [
                        {
                            "field": "status",
                            "code": "status_invalid",
                            "message": (
                                "status filter must be one of: "
                                "idea, planned, in_progress, done, dropped"
                            ),
                        }
                    ]
                },
            )
        if priority is not None and priority not in ALLOWED_PRIORITIES:
            raise HTTPException(
                status_code=422,
                detail={
                    "errors": [
                        {
                            "field": "priority",
                            "code": "priority_invalid",
                            "message": "priority filter must be one of: low, medium, high",
                        }
                    ]
                },
            )
        try:
            items, errors = list_backlog_items(
                status=status, priority=priority, limit=limit
            )
        except RuntimeError as exc:
            code = str(exc)
            raise HTTPException(
                status_code=503,
                detail={
                    "errors": [
                        {
                            "field": "_store",
                            "code": code or ERROR_STORE_UNAVAILABLE,
                            "message": "backlog store is unavailable",
                        }
                    ]
                },
            ) from exc
        if errors:
            raise _backlog_store_http_error(errors)
        logger.info("editorial/content-backlog GET count=%s", len(items))
        return {
            "status": "ok",
            "items": [item.to_response_dict() for item in items],
            "count": len(items),
        }

    @app.get("/editorial/content-backlog/{item_id}")
    def get_editorial_content_backlog_item(
        item_id: str,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated detail of one editorial content backlog item (US-049)."""
        stripped = item_id.strip()
        if not stripped:
            raise HTTPException(
                status_code=422,
                detail={
                    "errors": [
                        {
                            "field": "item_id",
                            "code": "item_id_required",
                            "message": "item_id must not be empty",
                        }
                    ]
                },
            )
        try:
            snapshot, errors = get_backlog_item(stripped)
        except RuntimeError as exc:
            code = str(exc)
            raise HTTPException(
                status_code=503,
                detail={
                    "errors": [
                        {
                            "field": "_store",
                            "code": code or ERROR_STORE_UNAVAILABLE,
                            "message": "backlog store is unavailable",
                        }
                    ]
                },
            ) from exc
        if errors:
            raise _backlog_store_http_error(errors)
        if snapshot is None:
            raise HTTPException(
                status_code=404,
                detail={
                    "errors": [
                        {
                            "field": "item_id",
                            "code": ERROR_ITEM_NOT_FOUND,
                            "message": "backlog item not found",
                        }
                    ]
                },
            )
        return snapshot.to_response_dict()

    @app.post("/editorial/content-backlog")
    def post_editorial_content_backlog(
        body: EditorialContentBacklogWriteRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated create of an editorial content backlog item (US-049).

        Does not mutate SILVERMAN_LINKEDIN_PUBLICATION_ENABLED, publish to LinkedIn,
        or write linkedin-posts/ packages. Does not seed Flow B discovery/gap-trigger.
        """
        if body.format not in ALLOWED_FORMATS:
            raise HTTPException(
                status_code=422,
                detail={
                    "errors": [
                        {
                            "field": "format",
                            "code": "format_invalid",
                            "message": "format must be one of: blog, linkedin, both",
                        }
                    ]
                },
            )
        try:
            snapshot, errors = create_backlog_item(_backlog_write_document(body))
        except RuntimeError as exc:
            code = str(exc)
            raise HTTPException(
                status_code=503,
                detail={
                    "errors": [
                        {
                            "field": "_store",
                            "code": code or ERROR_STORE_UNAVAILABLE,
                            "message": "backlog store is unavailable",
                        }
                    ]
                },
            ) from exc
        if errors:
            raise _backlog_store_http_error(errors)
        assert snapshot is not None
        logger.info(
            "editorial/content-backlog POST item_id=%s status=%s",
            snapshot.item["item_id"],
            snapshot.item["status"],
        )
        return snapshot.to_response_dict()

    @app.put("/editorial/content-backlog/reorder")
    def put_editorial_content_backlog_reorder(
        body: EditorialContentBacklogReorderRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated bulk queue-rank reassignment (US-050).

        Does not mutate SILVERMAN_LINKEDIN_PUBLICATION_ENABLED or write packages.
        """
        try:
            items, errors = reorder_backlog_items(body.ordered_item_ids)
        except RuntimeError as exc:
            code = str(exc)
            raise HTTPException(
                status_code=503,
                detail={
                    "errors": [
                        {
                            "field": "_store",
                            "code": code or ERROR_STORE_UNAVAILABLE,
                            "message": "backlog store is unavailable",
                        }
                    ]
                },
            ) from exc
        if errors:
            raise _backlog_store_http_error(errors)
        assert items is not None
        logger.info(
            "editorial/content-backlog/reorder PUT count=%s",
            len(body.ordered_item_ids),
        )
        return {
            "status": "ok",
            "items": [item.to_response_dict() for item in items],
            "count": len(items),
        }

    @app.put("/editorial/content-backlog/{item_id}")
    def put_editorial_content_backlog_item(
        item_id: str,
        body: EditorialContentBacklogWriteRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated update of an editorial content backlog item (US-049/US-050).

        Does not mutate SILVERMAN_LINKEDIN_PUBLICATION_ENABLED or write packages.
        """
        stripped = item_id.strip()
        if not stripped:
            raise HTTPException(
                status_code=422,
                detail={
                    "errors": [
                        {
                            "field": "item_id",
                            "code": "item_id_required",
                            "message": "item_id must not be empty",
                        }
                    ]
                },
            )
        try:
            snapshot, errors = update_backlog_item(
                stripped,
                _backlog_write_document(body),
                expected_row_version=body.expected_row_version,
            )
        except RuntimeError as exc:
            code = str(exc)
            raise HTTPException(
                status_code=503,
                detail={
                    "errors": [
                        {
                            "field": "_store",
                            "code": code or ERROR_STORE_UNAVAILABLE,
                            "message": "backlog store is unavailable",
                        }
                    ]
                },
            ) from exc
        if errors:
            raise _backlog_store_http_error(errors)
        assert snapshot is not None
        logger.info(
            "editorial/content-backlog PUT item_id=%s row_version=%s",
            snapshot.item["item_id"],
            snapshot.item["row_version"],
        )
        return snapshot.to_response_dict()

    @app.post("/flow-b/discover-topics")
    def post_flow_b_discover_topics(
        body: FlowBDiscoverTopicsRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated Flow B AI topic discovery (US-078).

        Discovery-only: returns attachable topic payloads; does not write under
        blog-posts/ready/ or blog-posts/pending-approval/, and does not start
        draft/approve/trigger or enable LinkedIn API publication.
        """
        field_errors = validate_discovery_request_fields(
            count=body.count,
            target_week=body.target_week,
            empty_days=body.empty_days,
        )
        if field_errors:
            raise HTTPException(status_code=422, detail={"errors": field_errors})

        result = discover_flow_b_topics(
            settings.base_path,
            count=body.count,
            target_week=body.target_week,
            empty_days=body.empty_days,
            dry_run=body.dry_run,
            environ=os.environ,
        )
        payload = result.to_dict()
        logger.info(
            "flow-b/discover-topics status=%s provider=%s topics=%s "
            "max_drafts=%s settings_source=%s dry_run=%s error_code=%s",
            result.status,
            result.provider,
            len(result.topics),
            result.max_drafts_per_weekly_run,
            result.settings_source,
            result.dry_run,
            result.error_code,
        )
        if result.status == STATUS_TOPICS_DISCOVERED:
            return payload
        if result.status == "discovery_dry_run":
            return payload

        # Fail closed — never invent filler topics.
        assert result.status == STATUS_DISCOVERY_FAILED
        code = result.error_code or ERROR_DISCOVERY_FAILED
        if code == ERROR_SETTINGS_UNAVAILABLE:
            status_code = 503
        elif code in {
            ERROR_CONFIG_INVALID,
            "deepseek_api_key_missing",
            ERROR_CANON_MISSING,
            ERROR_CANON_SECTION_MISSING,
            ERROR_NOT_OBJECTIVE_ALIGNED,
            "discovery_provider_unsupported",
        }:
            status_code = 422
        elif code.startswith("deepseek_"):
            status_code = 502
        else:
            status_code = 502
        raise HTTPException(status_code=status_code, detail=payload)

    @app.post("/flow-b/generate-blog-drafts")
    def post_flow_b_generate_blog_drafts(
        body: FlowBGenerateBlogDraftsRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated Flow B blog draft + hero image generation (US-079).

        Writes Markdown + PNG pairs under blog-posts/pending-approval/ only.
        Does not write blog-posts/ready/, invoke Flow A publish/package/schedule,
        or enable LinkedIn API publication. Approve/promote (US-080/081) and gap
        trigger (US-082) are out of scope.
        """
        field_errors = validate_draft_request_fields(
            topics=body.topics,
            target_week=body.target_week,
            empty_days=body.empty_days,
        )
        if field_errors:
            raise HTTPException(status_code=422, detail={"errors": field_errors})

        result = generate_flow_b_blog_drafts(
            settings.base_path,
            topics=body.topics,
            target_week=body.target_week,
            empty_days=body.empty_days,
            dry_run=body.dry_run,
            environ=os.environ,
        )
        payload = result.to_dict()
        logger.info(
            "flow-b/generate-blog-drafts status=%s provider=%s drafts=%s "
            "max_drafts=%s settings_source=%s dry_run=%s error_code=%s",
            result.status,
            result.provider,
            len(result.drafts),
            result.max_drafts_per_weekly_run,
            result.settings_source,
            result.dry_run,
            result.error_code,
        )
        if result.status in {
            STATUS_DRAFTS_GENERATED,
            STATUS_DRAFTS_PARTIAL,
            "draft_generation_dry_run",
        }:
            return payload

        assert result.status == "draft_generation_failed"
        code = result.error_code or "draft_generation_failed"
        if code == DRAFT_ERROR_SETTINGS_UNAVAILABLE:
            status_code = 503
        elif code in {
            DRAFT_ERROR_CONFIG_INVALID,
            "deepseek_api_key_missing",
            DRAFT_ERROR_CANON_MISSING,
            DRAFT_ERROR_CANON_SECTION_MISSING,
            DRAFT_ERROR_TOPICS_EMPTY,
            DRAFT_ERROR_TOPICS_DUPLICATE,
            DRAFT_ERROR_TOPIC_INVALID,
            DRAFT_ERROR_ANTI_AI_BLOCKED,
            "draft_provider_unsupported",
            "draft_target_week_invalid",
            "draft_empty_days_invalid",
            "pending_approval_dir_not_ready",
            "pending_approval_dir_not_writable",
        }:
            status_code = 422
        elif code.startswith("deepseek_"):
            status_code = 502
        else:
            status_code = 502
        raise HTTPException(status_code=status_code, detail=payload)

    def _flow_b_draft_decision_http_error(result: DraftDecisionResult) -> None:
        """Raise HTTPException for failed approve/reject/detail lookups."""
        payload = result.to_dict()
        code = result.error_code or "draft_decision_failed"
        if code in {
            ERROR_DRAFT_ID_INVALID,
            ERROR_PATH_TRAVERSAL,
            ERROR_DRAFT_ALREADY_REJECTED,
            ERROR_DRAFT_NOT_APPROVABLE,
            ERROR_DRAFT_NOT_REJECTABLE,
            ERROR_SIDECAR_INVALID,
        }:
            status_code = 422
        elif code in {ERROR_DRAFT_NOT_FOUND, ERROR_IMAGE_NOT_FOUND}:
            status_code = 404
        elif code == ERROR_SIDECAR_WRITE_FAILED:
            status_code = 502
        else:
            status_code = 502
        raise HTTPException(status_code=status_code, detail=payload)

    def _flow_b_draft_promote_http_error(result: DraftPromoteResult) -> None:
        """Raise HTTPException for failed promote attempts."""
        payload = result.to_dict()
        code = result.error_code or "draft_promote_failed"
        if code in {
            ERROR_DRAFT_ID_INVALID,
            ERROR_PATH_TRAVERSAL,
            ERROR_SIDECAR_INVALID,
            ERROR_DRAFT_NOT_APPROVED,
            ERROR_DRAFT_REJECTED,
            ERROR_DRAFT_PAIR_INCOMPLETE,
            ERROR_READY_COLLISION,
            ERROR_APPROVAL_METADATA_MISSING,
        }:
            status_code = 422
        elif code == ERROR_DRAFT_NOT_FOUND:
            status_code = 404
        elif code in {
            ERROR_PROMOTE_MOVE_FAILED,
            ERROR_PROMOTE_SIDECAR_WRITE_FAILED,
        }:
            status_code = 502
        else:
            status_code = 502
        raise HTTPException(status_code=status_code, detail=payload)

    @app.get("/flow-b/pending-approval-drafts")
    def get_flow_b_pending_approval_drafts(
        status: str | None = Query(
            default=None,
            description=(
                "Optional status filter. Default lists actionable pending "
                "and approved-not-promoted drafts."
            ),
        ),
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated list of Flow B pending-approval drafts (US-080)."""
        result = list_pending_approval_drafts(
            settings.base_path,
            status_filter=status.strip() if status else None,
        )
        logger.info(
            "flow-b/pending-approval-drafts list count=%s filter=%s",
            len(result.drafts),
            result.filter_status,
        )
        return result.to_dict()

    @app.get("/flow-b/pending-approval-drafts/{draft_id}")
    def get_flow_b_pending_approval_draft(
        draft_id: str,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Authenticated detail for one pending-approval draft (US-080)."""
        result = get_pending_approval_draft(settings.base_path, draft_id)
        if isinstance(result, DraftDecisionResult):
            _flow_b_draft_decision_http_error(result)
        assert isinstance(result, PendingDraftDetail)
        return result.to_dict()

    @app.get("/flow-b/pending-approval-drafts/{draft_id}/image")
    def get_flow_b_pending_approval_draft_image(
        draft_id: str,
        _auth: None = Depends(require_api_key),
    ) -> FileResponse:
        """Authenticated hero PNG confined to pending-approval/ (US-080)."""
        path, error_code = resolve_pending_approval_image_path(
            settings.base_path, draft_id
        )
        if path is None:
            fake = DraftDecisionResult(
                status="failed",
                draft_id=draft_id,
                promotion_pending=False,
                error_code=error_code or ERROR_IMAGE_NOT_FOUND,
                error=error_code or ERROR_IMAGE_NOT_FOUND,
            )
            _flow_b_draft_decision_http_error(fake)
        assert path is not None
        return FileResponse(
            path=path,
            media_type="image/png",
            filename=path.name,
        )

    @app.post("/flow-b/pending-approval-drafts/{draft_id}/approve")
    def post_flow_b_pending_approval_draft_approve(
        draft_id: str,
        body: FlowBApproveDraftRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Record approve decision only — does not promote to ready/ (US-080)."""
        result = approve_pending_approval_draft(
            settings.base_path,
            draft_id,
            approved_by=body.approved_by,
            dry_run=body.dry_run,
        )
        logger.info(
            "flow-b/pending-approval-drafts approve draft_id=%s status=%s "
            "dry_run=%s promoted=%s error_code=%s",
            result.draft_id,
            result.status,
            result.dry_run,
            result.promoted,
            result.error_code,
        )
        if result.status == STATUS_APPROVED:
            return result.to_dict()
        _flow_b_draft_decision_http_error(result)
        return result.to_dict()  # pragma: no cover

    @app.post("/flow-b/pending-approval-drafts/{draft_id}/reject")
    def post_flow_b_pending_approval_draft_reject(
        draft_id: str,
        body: FlowBRejectDraftRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Record reject; remains non-publishable — no ready/ writes (US-080)."""
        result = reject_pending_approval_draft(
            settings.base_path,
            draft_id,
            rejection_reason=body.rejection_reason,
            dry_run=body.dry_run,
        )
        logger.info(
            "flow-b/pending-approval-drafts reject draft_id=%s status=%s "
            "dry_run=%s error_code=%s",
            result.draft_id,
            result.status,
            result.dry_run,
            result.error_code,
        )
        if result.status == STATUS_REJECTED:
            return result.to_dict()
        _flow_b_draft_decision_http_error(result)
        return result.to_dict()  # pragma: no cover

    @app.post("/flow-b/pending-approval-drafts/{draft_id}/promote")
    def post_flow_b_pending_approval_draft_promote(
        draft_id: str,
        body: FlowBPromoteDraftRequest,
        _auth: None = Depends(require_api_key),
    ) -> dict:
        """Promote approved draft to blog-posts/ready/ (US-081). Does not publish."""
        result = promote_pending_approval_draft(
            settings.base_path,
            draft_id,
            promoted_by=body.promoted_by,
            dry_run=body.dry_run,
        )
        logger.info(
            "flow-b/pending-approval-drafts promote draft_id=%s status=%s "
            "dry_run=%s promoted=%s already_promoted=%s error_code=%s",
            result.draft_id,
            result.status,
            result.dry_run,
            result.promoted,
            result.already_promoted,
            result.error_code,
        )
        if result.status == STATUS_PROMOTED:
            return result.to_dict()
        _flow_b_draft_promote_http_error(result)
        return result.to_dict()  # pragma: no cover

    return app


def main() -> None:
    """Run the worker with uvicorn."""
    import uvicorn

    settings = load_settings()
    uvicorn.run(
        "silverman_blog_linkedin.main:create_app",
        host="0.0.0.0",
        port=settings.port,
        factory=True,
    )


if __name__ == "__main__":
    main()
