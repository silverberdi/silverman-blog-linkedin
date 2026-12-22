/** Worker API path constants and response/request types (US-017 + pending-supervision + US-040B). */

export const PENDING_SUPERVISION_PATH =
  "/flow-a/linkedin-variants/pending-supervision";
export const SCHEDULE_VISIBILITY_PATH = "/flow-a/schedule-visibility";
export const CORRECT_PATH = "/correct-linkedin-variant";
export const DEFER_PATH = "/defer-linkedin-variant";
export const REPLAN_CADENCE_PATH = "/replan-linkedin-cadence-conflicts";
export const REPAIR_CAMPAIGN_SCHEDULE_PATH =
  "/repair-linkedin-campaign-schedule";
export const CANCEL_PATH = "/cancel-linkedin-publication";
export const REOPEN_PATH = "/reopen-linkedin-variant";
export const PUBLISH_DUE_PATH = "/publish-linkedin-due-variants";
export const PUBLISH_BLOG_POST_PATH = "/publish-blog-post";
export const GENERATE_LINKEDIN_PACKAGE_PATH = "/generate-linkedin-package";
export const QUEUE_LINKEDIN_PUBLICATION_PATH = "/queue-linkedin-publication";
export const UPDATE_CALENDAR_SCHEDULE_PATH =
  "/editorial-calendar/update-item-schedule";
export const GAP_OPERATOR_SETTINGS_PATH = "/flow-b/gap-operator-settings";
export const CALENDAR_GAPS_PATH = "/flow-b/calendar-gaps";
export const PENDING_APPROVAL_DRAFTS_PATH = "/flow-b/pending-approval-drafts";
export const EDITORIAL_CONTENT_BACKLOG_PATH = "/editorial/content-backlog";
export const DERIVATIVE_QUEUE_PATH = "/flow-a/derivative-queue";
export const FLOW_A_OPERATIONAL_STATUS_PATH = "/flow-a/operational-status";
export const FLOW_A_CAMPAIGN_INDEX_PATH = "/flow-a/campaign-index";
export const ARTICLE_DETAIL_PATH = "/authority-manager/articles";

export interface ArticleActionCapability {
  allowed: boolean;
  reason: string;
}

export type ArticleActionCapabilities = Record<
  "generate_package" | "schedule" | "reschedule" | "edit" | "publish",
  ArticleActionCapability
>;

export interface FlowAOperationalStatusResponse {
  campaigns: Array<{
    campaign_id: string;
    state: string;
    updated_at?: string | null;
    location?: string;
    failed?: boolean;
    blocked?: boolean;
    recovery_classification?: string;
    linkedin?: {
      publish_state_counts?: Record<string, number>;
      latest_published_at?: string | null;
      earliest_pending_scheduled_at_utc?: string | null;
    };
  }>;
}

export interface FlowACampaignIndexResponse {
  campaigns: Array<{
    campaign_id: string;
    state: string;
    updated_at?: string | null;
    location?: string;
    title?: string | null;
    created_at?: string | null;
    flow_type?: "flow_a" | "flow_b" | "unknown" | string;
    channel_status?: {
      blog?: "pending" | "failed" | "completed" | string;
      linkedin?: "pending" | "failed" | "completed" | string;
      x?: "not_operational" | string;
    };
    linkedin_package_ready?: boolean;
    linkedin_variant_count?: number;
    linkedin_published_count?: number;
    linkedin_total_count?: number;
    source_relative_path?: string | null;
    capabilities?: ArticleActionCapabilities;
  }>;
}

export interface ArticleDetailResponse {
  status: string;
  campaign_id: string;
  title: string;
  markdown_content: string;
  source_relative_path: string | null;
  content_sha256: string;
  version: string;
  created_at: string | null;
  flow_type: string;
  capabilities?: ArticleActionCapabilities;
}

export interface ArticleContentUpdateRequest {
  markdown_content: string;
  expected_version: string;
  actor?: string;
}

export interface ArticleDeleteRequest {
  confirmation: boolean;
  idempotency_key?: string;
}

export interface ArticleScheduleRequest {
  blog_at_utc?: string | null;
  linkedin_at_utc?: string | null;
  dry_run?: boolean;
  expected_version?: string | null;
  strategy?: string | null;
}

export interface ArticleScheduleResponse {
  status: string;
  campaign_id: string;
  blog_at_utc: string;
  linkedin_at_utc: string | null;
  variant_schedules?: Array<{ variant?: string; scheduled_at_utc?: string; local_scheduled_at?: string }>;
  distribution?: Record<string, unknown>;
  capabilities?: ArticleActionCapabilities;
}

export interface PublishLinkedInResponse {
  status?: string;
  campaign_id?: string | null;
  capabilities?: ArticleActionCapabilities;
  [key: string]: unknown;
}

export interface GenerateLinkedInPackageResponse {
  status: string;
  campaign_id?: string | null;
  state?: string | null;
  variants?: Array<{
    variant?: string;
    variant_id?: string;
    publish_state?: string;
    [key: string]: unknown;
  }>;
  errors?: string[];
  warnings?: string[];
  capabilities?: ArticleActionCapabilities;
  linkedin_package_ready?: boolean;
}
export const DEEPSEEK_SUGGESTION_PREVIEW_PATH = "/authority-manager/ai/suggestion-preview";

export type SuggestionEvidenceState =
  | "configured"
  | "not_configured"
  | "missing_permission"
  | "api_unavailable"
  | "manual_pending"
  | "no_evidence"
  | "measured_zero";

export type DeepSeekSuggestionPreviewRequest = {
  request: string;
  evidence: Array<{
    id: string;
    label: string;
    state: SuggestionEvidenceState;
    value?: number | null;
    unit?: string;
    source?: string;
  }>;
  safe_action?: string | null;
};

export type DeepSeekSuggestionPreviewResponse = {
  status: "suggestion_ready" | "failed";
  preview_only: true;
  suggestion: string | null;
  evidence?: DeepSeekSuggestionPreviewRequest["evidence"];
  error_code?: string;
  provider?: string;
  model?: string;
  expires_at?: string;
  safe_action?: string | null;
};
/** Safe LinkedIn OAuth diagnostics (US-110). Auth: API key or operator JWT cookie. */
export const LINKEDIN_OAUTH_STATUS_PATH = "/linkedin/oauth/status";
/** LinkedIn OAuth authorize start (US-110 Reconectar). Auth: API key or operator JWT cookie. */
export const LINKEDIN_OAUTH_AUTHORIZE_PATH = "/linkedin/oauth/authorize";

/** US-109 — Flow A incomplete-campaign recovery (BL-012). Auth: API key or operator JWT cookie. */
export const INCOMPLETE_CAMPAIGN_RECOVERY_BASE =
  "/flow-a/incomplete-campaign-recovery";
export const INCOMPLETE_CAMPAIGN_RECOVERY_RESUME_PATH =
  `${INCOMPLETE_CAMPAIGN_RECOVERY_BASE}/resume`;
export const INCOMPLETE_CAMPAIGN_RECOVERY_REPAIR_PATH =
  `${INCOMPLETE_CAMPAIGN_RECOVERY_BASE}/repair`;
export const INCOMPLETE_CAMPAIGN_RECOVERY_CANCEL_PATH =
  `${INCOMPLETE_CAMPAIGN_RECOVERY_BASE}/cancel`;

export type DerivativeQueueState =
  | "pending"
  | "running"
  | "retryable_failed"
  | "failed"
  | "completed"
  | "cancelled"
  | "acknowledged";

export interface DerivativeQueueItemDto {
  queue_id: string;
  article_id: string;
  campaign_id: string;
  derivative_kind: string;
  artifact_id: string;
  state: DerivativeQueueState | string;
  failure_class: string | null;
  attempts: number;
  max_attempts: number;
  next_retry_at_utc: string | null;
  diagnostics: string | null;
}

export interface DerivativeQueueListResponse {
  status: string;
  count: number;
  items: DerivativeQueueItemDto[];
}

export interface DerivativeQueueDetailResponse {
  status: string;
  item: DerivativeQueueItemDto;
}

export interface DerivativeQueueActionResponse {
  status: "preview" | "committed" | string;
  dry_run: boolean;
  action: "retry" | "resume" | "cancel" | "acknowledge";
  item: DerivativeQueueItemDto;
}

export type IncompleteCampaignRepairAction =
  | "sync_location_from_filesystem"
  | "clear_stale_execution_claim"
  | "complete_partial_source_move";

export type IncompleteCampaignRecommendedAction =
  | "noop_already_complete"
  | "resume"
  | "repair"
  | "requeue"
  | "manual_intervention"
  | "cancel_recovery";

/** Secret-safe recovery attempt ledger entry (worker may omit fields). */
export interface IncompleteCampaignRecoveryAttempt {
  attempt_id?: string;
  recorded_at?: string;
  operation?: string;
  executed_recovery_action?: string;
  dry_run?: boolean;
  outcome?: string;
  reason_code?: string;
  summary?: string;
  last_valid_stage?: string | null;
  recovery_classification?: string | null;
  repair_action?: string | null;
}

export interface IncompleteCampaignRecoveryCancelState {
  cancelled?: boolean;
  cancelled_at?: string | null;
  reason_code?: string | null;
  summary?: string | null;
  would_cancel?: Record<string, unknown> | null;
}

/** Inspect / resume / repair / cancel response (BL-012). */
export interface IncompleteCampaignRecoveryResult {
  campaign_id: string;
  outcome: string;
  reason_code: string;
  summary: string;
  recovery_classification: string;
  last_valid_stage?: string | null;
  next_stage?: string | null;
  dry_run?: boolean;
  block_reason?: string | null;
  recommended_recovery_action?: IncompleteCampaignRecommendedAction | string | null;
  executed_recovery_action?: string | null;
  recovery_cancel?: IncompleteCampaignRecoveryCancelState | null;
  recovery_attempts?: IncompleteCampaignRecoveryAttempt[] | null;
  attempt?: IncompleteCampaignRecoveryAttempt | null;
  stages?: Array<Record<string, unknown>>;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  repair_action?: string | null;
  errors?: string[];
}

export interface IncompleteCampaignResumeRequest {
  campaign_id: string;
  dry_run?: boolean;
  stop_after_stage?: string | null;
}

export interface IncompleteCampaignRepairRequest {
  campaign_id: string;
  repair_action: IncompleteCampaignRepairAction;
  dry_run?: boolean;
}

export interface IncompleteCampaignCancelRequest {
  campaign_id: string;
  dry_run?: boolean;
  reason_code?: string | null;
  summary?: string | null;
}

/** Safe OAuth status — never includes token cleartext / client secrets. */
export interface LinkedInOAuthStatusResponse {
  status: string;
  token_store_configured?: boolean;
  token_present?: boolean;
  access_token_expires_at?: string | null;
  refresh_token_present?: boolean;
  refresh_expires_at?: string | null;
  scopes?: string | null;
  member_urn?: string | null;
  publication_enabled?: boolean;
  errors?: string[];
}

export interface LinkedInOAuthAuthorizeResponse {
  status?: string;
  authorization_url?: string;
  errors?: string[];
}

export type PendingSupervisionStatus = "ok" | "partial";

export interface PendingSupervisionVariantDto {
  campaign_id: string;
  variant_id: string;
  audience: string | null;
  scheduled_at_utc: string | null;
  publish_state: string;
  calendar_item_id: string | null;
  calendar_title: string | null;
  calendar_due_at_utc: string | null;
  calendar_status: string | null;
  operator_supervision_last_action: string | null;
  auto_queue_eligible: boolean | null;
  operator_supervision_reason: string | null;
  draft_content: string | null;
}

export interface SupervisionIssueDto {
  source: string;
  identifier: string | null;
  reason: string;
}

export interface IntegrationFailureDto {
  campaign_id: string;
  variant_id: string;
  publish_state: string;
  last_error_code?: string | null;
  http_status?: number | null;
}

export interface PendingSupervisionResponse {
  status: PendingSupervisionStatus | string;
  observed_at_utc: string;
  read_only: boolean;
  linkedin_publication_enabled: boolean;
  variants: PendingSupervisionVariantDto[];
  issues: SupervisionIssueDto[];
  integration_failures: IntegrationFailureDto[];
}

export type ScheduleChannel = "blog" | "linkedin" | "x";

export type PublicationDisplayState =
  | "planned"
  | "pending"
  | "queued"
  | "published"
  | "completed"
  | "deferred"
  | "cancelled"
  | "blocked"
  | "failed";

export interface ScheduleVisibilityItemDto {
  item_id: string;
  channel: ScheduleChannel | string;
  campaign_id: string | null;
  variant_id: string | null;
  title: string | null;
  audience: string | null;
  scheduled_at_utc: string | null;
  publication_state: PublicationDisplayState | string;
  source_state: string | null;
  blocked: boolean;
  critical: boolean;
  linkedin_api_published: boolean;
  calendar_item_id?: string | null;
  schedule_editable?: boolean;
  schedule_edit_block_reason?: string | null;
  /** US-040J additive cancellation context (cancelled LinkedIn items). */
  cancelled_at_utc?: string | null;
  cancellation_phase?: string | null;
  cancellation_reason?: string | null;
  reopen_eligible?: boolean | null;
  /** US-086 optional Live publication identity (non-credential). */
  linkedin_post_urn?: string | null;
  /** US-087 cadence-conflict projection (schedule-visibility SoT). */
  cadence_conflict?: boolean;
  cadence_conflict_code?: string | null;
  cadence_earliest_feasible_at_utc?: string | null;
  /** US-103 sequence-conflict projection (schedule-visibility SoT). */
  sequence_conflict?: boolean;
  sequence_conflict_code?: string | null;
  sequence_blocking_variant_id?: string | null;
  sequence_block_reason?: string | null;
  failed_recovery?: FailedLinkedInRecoveryDto | null;
  x_post_id?: string | null;
  x_provider?: string | null;
  x_text?: string | null;
  x_source_public_url?: string | null;
  x_public_image_url?: string | null;
  x_buffer_post_id?: string | null;
}

export const GENERATE_X_DISTRIBUTION_PATH = "/generate-x-distribution";
export const PUBLISH_X_DUE_POSTS_PATH = "/publish-x-due-posts";
export const RESCHEDULE_X_POST_PATH = "/reschedule-x-post";
export const UPDATE_X_POST_TEXT_PATH = "/update-x-post-text";
export const CANCEL_X_POST_PATH = "/cancel-x-post";
export const X_HEALTH_PATH = "/x/health";
export const X_PUBLICATION_CONTROL_PATH = "/x/publication-control";

export interface GenerateXDistributionRequest {
  campaign_id: string;
  dry_run?: boolean;
  start_at_utc?: string | null;
}

export interface XPostSummaryDto {
  x_post_id: string;
  angle: string;
  text: string;
  scheduled_at_utc: string;
  publish_state: string;
  artifact_relative_path: string;
  image_relative_path: string;
  public_image_url?: string | null;
  buffer_post_id?: string | null;
}

export interface GenerateXDistributionResult {
  status: string;
  campaign_id: string | null;
  dry_run: boolean;
  skipped: boolean;
  errors: string[];
  warnings: string[];
  posts: XPostSummaryDto[];
}

export interface PublishXDuePostsRequest {
  campaign_id?: string | null;
  x_post_id?: string | null;
  dry_run?: boolean;
  publish_now?: boolean;
}

export interface XPublicationPostResultDto {
  status: string;
  campaign_id: string;
  x_post_id: string;
  dry_run: boolean;
  skipped: boolean;
  publish_state?: string | null;
  errors: string[];
  warnings: string[];
  buffer_post_id?: string | null;
  http_status?: number | null;
  retryable?: boolean | null;
}

export interface PublishXDuePostsResult {
  status: string;
  dry_run: boolean;
  publish_now: boolean;
  results: XPublicationPostResultDto[];
  errors: string[];
  warnings: string[];
}

export interface RescheduleXPostRequest {
  campaign_id: string;
  x_post_id: string;
  new_scheduled_at_utc: string;
  dry_run?: boolean;
  reason?: string | null;
}

export interface UpdateXPostTextRequest {
  campaign_id: string;
  x_post_id: string;
  text: string;
  dry_run?: boolean;
  reason?: string | null;
}

export interface CancelXPostRequest {
  campaign_id: string;
  x_post_id: string;
  dry_run?: boolean;
  reason?: string | null;
}

export interface XHealthResponse {
  status: string;
  provider: string;
  publication_enabled: boolean;
  buffer_api_key_configured: boolean;
  buffer_x_channel_configured: boolean;
  last_successful_publish_at?: string | null;
  blockers: string[];
  affected_posts: Array<Record<string, unknown>>;
  control_enabled?: boolean;
  control_source?: string;
  control_updated_at_utc?: string | null;
  control_updated_by?: string | null;
  control_reason?: string | null;
}

export interface XPublicationControlResponse {
  enabled: boolean;
  source: string;
  updated_at_utc?: string | null;
  updated_by?: string | null;
  reason?: string | null;
  row_version?: number | null;
}

export interface XPublicationControlUpdateRequest {
  enabled: boolean;
  confirmation?: string | null;
  reason?: string | null;
  expected_row_version?: number | null;
}

export interface FailedLinkedInRecoveryDto {
  recovery_classification?: string | null;
  required_confirmation?: string | null;
  last_error_code?: string | null;
  http_status?: number | null;
  last_failed_at?: string | null;
  retryable?: boolean | null;
  publication_attempt_count?: number | null;
  source_public_url?: string | null;
  draft_content?: string | null;
  draft_unavailable_reason?: string | null;
  artifact_relative_path?: string | null;
  derivative_content_sha256?: string | null;
}

export interface ScheduleVisibilityResponse {
  status: PendingSupervisionStatus | string;
  observed_at_utc: string;
  read_only: boolean;
  year: number;
  month: number;
  from_utc: string;
  to_utc: string;
  linkedin_publication_enabled: boolean;
  calendar_fingerprint?: string | null;
  items: ScheduleVisibilityItemDto[];
  issues: SupervisionIssueDto[];
}

export interface CorrectVariantRequest {
  campaign_id: string;
  variant: string;
  draft_content: string;
  dry_run?: boolean;
  reason?: string | null;
  idempotency_key?: string | null;
}

export interface DeferVariantRequest {
  campaign_id: string;
  variant: string;
  new_scheduled_at_utc: string;
  dry_run?: boolean;
  reason?: string | null;
  idempotency_key?: string | null;
  actor?: string | null;
  source?: string | null;
  /** IANA timezone for US-040K local-day density (browser resolved). */
  operator_timezone?: string | null;
}

/** US-089: replan cadence-conflicted pending/queued LinkedIn variants. */
export interface ReplanCadenceConflictTarget {
  campaign_id: string;
  variant_id: string;
}

export interface ReplanCadenceConflictsRequest {
  dry_run?: boolean;
  campaign_id?: string | null;
  targets?: ReplanCadenceConflictTarget[] | null;
  operator_timezone?: string | null;
  actor?: string | null;
  source?: string | null;
  reason?: string | null;
}

export interface ReplanCadenceTargetResult {
  campaign_id: string;
  variant_id: string;
  publish_state?: string | null;
  previous_scheduled_at_utc?: string | null;
  proposed_scheduled_at_utc?: string | null;
  outcome: string;
  errors: string[];
}

export interface ReplanCadenceConflictsResult {
  status: "completed" | "failed" | string;
  dry_run: boolean;
  metadata_written: boolean;
  targets: ReplanCadenceTargetResult[];
  errors: string[];
  warnings?: string[];
  campaigns_written?: string[];
}

/** US-115: campaign-level schedule repair for sequence/cadence/supervision drift. */
export interface RepairCampaignScheduleRequest {
  campaign_id: string;
  dry_run?: boolean;
  operator_timezone?: string | null;
  actor?: string | null;
  source?: string | null;
  reason?: string | null;
}

export interface RepairCampaignScheduleTargetResult {
  campaign_id: string;
  variant_id: string;
  publish_state?: string | null;
  previous_scheduled_at_utc?: string | null;
  proposed_scheduled_at_utc?: string | null;
  outcome: string;
  reason?: string | null;
  errors: string[];
}

export interface RepairCampaignScheduleResult {
  status: "completed" | "failed" | string;
  campaign_id: string;
  dry_run: boolean;
  metadata_written: boolean;
  targets: RepairCampaignScheduleTargetResult[];
  errors: string[];
  warnings?: string[];
  repair_action?: string | null;
  repaired_at_utc?: string | null;
}

export interface CancelVariantRequest {
  campaign_id: string;
  variant: string;
  dry_run?: boolean;
  reason?: string | null;
  idempotency_key?: string | null;
}

export interface ReopenVariantRequest {
  campaign_id: string;
  variant: string;
  new_scheduled_at_utc: string;
  dry_run?: boolean;
  reason?: string | null;
  idempotency_key?: string | null;
  actor?: string | null;
  source?: string | null;
  /** IANA timezone for US-040K local-day density (browser resolved). */
  operator_timezone?: string | null;
}

/** US-086 deliberate publish now via existing publish-due endpoint. */
export interface PublishDueVariantRequest {
  campaign_id: string;
  variant: string;
  dry_run?: boolean;
  publish_now: true;
  auto_queue_pending?: boolean;
}

export interface PublishBlogPostRequest {
  source_relative_path: string;
  site_url?: string | null;
  public_slug?: string | null;
  git_publication: true;
  live_site_confirmation: true;
}

export interface PublishDueVariantResultItem {
  campaign_id: string;
  variant: string;
  publish_state: string;
  publish_after_utc?: string | null;
  published_at?: string | null;
  linkedin_post_urn?: string | null;
  status: string;
  errors?: string[];
  warnings?: string[];
  skipped?: boolean;
  skip_reason?: string | null;
}

export interface PublishDueAutoQueueResultItem {
  campaign_id: string;
  variant: string;
  publish_state: string;
  publish_after_utc?: string | null;
  linkedin_post_urn?: string | null;
  published_at?: string | null;
  status: string;
  errors?: string[];
  warnings?: string[];
  skipped?: boolean;
  skip_reason?: string | null;
  metadata_written?: boolean;
}

export interface PublishDueVariantResult {
  status: "completed" | "failed" | string;
  dry_run: boolean;
  publish_now: boolean;
  results: PublishDueVariantResultItem[];
  errors: string[];
  warnings: string[];
  auto_queue_pending?: boolean;
  auto_queue_results?: PublishDueAutoQueueResultItem[];
  capabilities?: ArticleActionCapabilities;
}

export interface QueueLinkedInPublicationRequest {
  campaign_id: string;
  variant: string;
  dry_run?: boolean;
  safety_delay_minutes?: number | null;
  publish_after_utc?: string | null;
  recovery_confirmation?:
    | "remediation_completed"
    | "linkedin_post_absence_verified"
    | null;
}

export interface QueueLinkedInPublicationResult {
  status: "completed" | "failed" | string;
  campaign_id: string | null;
  variant: string | null;
  state: string | null;
  publish_state: string | null;
  dry_run: boolean;
  publish_after_utc: string | null;
  publication_queued_at?: string | null;
  publication_mode?: string | null;
  publication_safety_delay_minutes?: number | null;
  errors: string[];
  warnings: string[];
  metadata_written: boolean;
  publication_attempt_count?: number | null;
  manual_retries_used?: number | null;
  manual_retries_remaining?: number | null;
  recovery_classification?: string | null;
}

export interface UpdateCalendarItemScheduleRequest {
  item_id: string;
  new_due_at_utc: string;
  dry_run?: boolean;
  reason?: string | null;
  idempotency_key?: string | null;
  actor?: string | null;
  source?: string | null;
  expected_calendar_fingerprint?: string | null;
  /** IANA timezone for US-040K local-day density (browser resolved). */
  operator_timezone?: string | null;
}

export interface MutationResult {
  status: "completed" | "failed" | string;
  campaign_id: string | null;
  variant: string | null;
  state: string | null;
  publish_state: string | null;
  dry_run: boolean;
  phase: string | null;
  scheduled_at_utc?: string | null;
  errors: string[];
  warnings: string[];
  metadata_written: boolean;
  artifact_written?: boolean;
  operator_supervision?: Record<string, unknown> | null;
  recovery_classification?: string | null;
}

export interface CalendarScheduleUpdateResult {
  status: "completed" | "failed" | string;
  dry_run: boolean;
  item_id: string | null;
  previous_due_at_utc: string | null;
  new_due_at_utc: string | null;
  calendar_path?: string;
  calendar_written: boolean;
  idempotency_result?: string | null;
  related_linkedin_variants_outcome?: string | null;
  audit?: Record<string, unknown> | null;
  errors: string[];
  warnings?: string[];
  reason_code?: string | null;
  what_happened?: string | null;
  why_it_matters?: string | null;
  what_to_do_now?: string | null;
}

/** US-076 Flow B gap operator settings. */
export type GapScanMode = "next_week";

export type WeeklyRunLocalDay =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface GapOperatorSettingsDocument {
  operator_timezone: string;
  gap_trigger_enabled: boolean;
  gap_scan_mode: GapScanMode | string;
  weekly_run_local_day: WeeklyRunLocalDay | string;
  weekly_run_local_time: string;
  min_lead_days: number;
  gap_posts_threshold: number;
  max_drafts_per_weekly_run: number;
  density_max_per_local_day: number;
}

export interface GapOperatorSettingsResponse extends GapOperatorSettingsDocument {
  settings_id: string;
  source: "defaults" | "database" | string;
  updated_at_utc: string | null;
  row_version: number | null;
}

export interface GapOperatorSettingsPutRequest extends GapOperatorSettingsDocument {
  expected_row_version?: number | null;
}

/** US-077 detect-only calendar gaps (read-only). */
export interface CalendarGapDayDto {
  local_date: string;
  weekday: string;
  coverage_count: number;
}

export interface CalendarGapsResponse {
  status: "gaps_found" | "no_gap" | "blocked" | string;
  operator_timezone?: string | null;
  settings_source?: string | null;
  gap_trigger_enabled?: boolean | null;
  target_week?: Record<string, string> | null;
  gaps: CalendarGapDayDto[];
  min_lead_days?: number | null;
  gap_posts_threshold?: number | null;
  gap_scan_mode?: string | null;
  read_only?: boolean;
  observed_at_utc?: string;
  errors?: string[];
}

/** US-080 Flow B pending-approval draft presentation. */
export type FlowBDraftStatus =
  | "pending_approval"
  | "pending_approval_image_failed"
  | "approved"
  | "promoted"
  | "rejected"
  | string;

export interface FlowBPendingDraftSummary {
  draft_id: string;
  slug: string;
  title: string;
  topic_id: string | null;
  thesis: string | null;
  referent_positioning: string | null;
  rationale: string | null;
  status: FlowBDraftStatus;
  blog_relative_path: string | null;
  image_relative_path: string | null;
  metadata_relative_path: string | null;
  image_url: string | null;
  generated_at_utc: string | null;
  target_week?: string | null;
  empty_days?: string[] | null;
  image_status?: string | null;
  image_warning?: string | null;
}

export interface FlowBPendingDraftDetail extends FlowBPendingDraftSummary {
  body_markdown: string;
  approved_at_utc?: string | null;
  approved_by?: string | null;
  rejected_at_utc?: string | null;
  rejection_reason?: string | null;
}

export interface FlowBPendingDraftListResponse {
  status: "ok" | string;
  drafts: FlowBPendingDraftSummary[];
  observed_at_utc: string;
  filter_status: string | null;
  count: number;
}

export interface FlowBApproveDraftRequest {
  approved_by?: string | null;
  dry_run?: boolean;
}

export interface FlowBRejectDraftRequest {
  rejection_reason?: string | null;
  dry_run?: boolean;
}

export interface FlowBPromoteDraftRequest {
  promoted_by?: string | null;
  dry_run?: boolean;
}

export interface FlowBDraftDecisionResponse {
  status: FlowBDraftStatus | "failed" | string;
  draft_id: string;
  promoted: boolean;
  promotion_pending: boolean;
  dry_run: boolean;
  blog_relative_path?: string | null;
  image_relative_path?: string | null;
  metadata_relative_path?: string | null;
  approved_at_utc?: string | null;
  approved_by?: string | null;
  rejected_at_utc?: string | null;
  rejection_reason?: string | null;
  image_warning?: string | null;
  operator_note?: string | null;
  error_code?: string | null;
  error?: string | null;
}

export interface FlowBPromoteDraftResponse {
  status: "promoted" | "failed" | string;
  draft_id: string;
  promoted: boolean;
  promotion_pending: boolean;
  already_promoted: boolean;
  dry_run: boolean;
  blog_relative_path?: string | null;
  image_relative_path?: string | null;
  metadata_relative_path?: string | null;
  approved_at_utc?: string | null;
  approved_by?: string | null;
  promoted_at_utc?: string | null;
  promoted_by?: string | null;
  origin?: string | null;
  target_week?: string | null;
  empty_days?: string[] | null;
  flow_a_eligible: boolean;
  operator_note?: string | null;
  error_code?: string | null;
  error?: string | null;
}

/** US-049 editorial content backlog (optional enrichment; not a Flow B prerequisite). */
export type BacklogFormat = "blog" | "linkedin" | "both";
export type BacklogPriority = "low" | "medium" | "high";
export type BacklogStatus =
  | "idea"
  | "planned"
  | "in_progress"
  | "done"
  | "dropped";

export interface LinkedInDerivativeNote {
  audience_hint: string;
  format_hint: string;
  notes: string;
}

export interface EditorialContentBacklogItem {
  item_id: string;
  topic: string;
  audience: string;
  objective: string;
  format: BacklogFormat | string;
  priority: BacklogPriority | string;
  status: BacklogStatus | string;
  target_date: string | null;
  linkedin_derivatives: LinkedInDerivativeNote[];
  depends_on_item_ids: string[];
  queue_rank: number;
  created_at_utc: string;
  updated_at_utc: string;
  row_version: number;
}

export interface EditorialContentBacklogListResponse {
  status: "ok" | string;
  items: EditorialContentBacklogItem[];
  count: number;
}

export interface EditorialContentBacklogWriteRequest {
  topic: string;
  audience: string;
  objective: string;
  format: BacklogFormat | string;
  priority: BacklogPriority | string;
  status: BacklogStatus | string;
  target_date?: string | null;
  linkedin_derivatives?: LinkedInDerivativeNote[];
  depends_on_item_ids?: string[];
  queue_rank?: number | null;
  expected_row_version?: number | null;
}

export interface EditorialContentBacklogReorderRequest {
  ordered_item_ids: string[];
}

/** US-113 — Authority Manager Markdown article upload. */
export const ARTICLE_UPLOAD_PREVIEW_PATH =
  "/authority-manager/articles/upload/preview";
export const ARTICLE_UPLOAD_COMMIT_PATH =
  "/authority-manager/articles/upload/commit";

export type ArticleUploadMode = "ready_only" | "process_now";

export interface ArticleUploadTimelineStep {
  step: string;
  status: string;
  detail?: string;
}

export interface ArticleUploadResult {
  status: string;
  dry_run: boolean;
  mode?: string | null;
  ok: boolean;
  original_filename?: string | null;
  normalized_filename?: string | null;
  title?: string | null;
  slug?: string | null;
  public_slug?: string | null;
  publication_date?: string | null;
  target_intake_location?: string | null;
  selected_strategy?: string | null;
  campaign_id?: string | null;
  content_hash?: string | null;
  planned_linkedin_schedule?: Record<string, string> | null;
  planned_steps?: string[];
  timeline?: ArticleUploadTimelineStep[];
  audit?: Record<string, unknown> | null;
  frontmatter_completion?: Record<string, string>;
  error_code?: string | null;
  error?: string | null;
  errors?: string[];
  source_relative_path?: string | null;
  incomplete?: boolean;
  next_safe_step?: string | null;
  ready_intake_status?: string | null;
  expected_next_scan_at_utc?: string | null;
  expected_next_scan_known?: boolean;
  expected_next_scan_note?: string | null;
}
