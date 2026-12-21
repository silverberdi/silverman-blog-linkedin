import type { AuthProvider } from "./auth";
import { defaultAuthProvider } from "./auth";
import { joinApiUrl } from "../config/operatorUiConfig";
import {
  authMissingError,
  businessFailureError,
  forbiddenError,
  format422Detail,
  httpError,
  mutationDeniedError,
  networkError,
  unauthorizedError,
  validationError,
  type ApiError,
} from "./errors";
import {
  CANCEL_PATH,
  CANCEL_X_POST_PATH,
  CORRECT_PATH,
  DEFER_PATH,
  CALENDAR_GAPS_PATH,
  EDITORIAL_CONTENT_BACKLOG_PATH,
  GAP_OPERATOR_SETTINGS_PATH,
  GENERATE_X_DISTRIBUTION_PATH,
  INCOMPLETE_CAMPAIGN_RECOVERY_BASE,
  INCOMPLETE_CAMPAIGN_RECOVERY_CANCEL_PATH,
  INCOMPLETE_CAMPAIGN_RECOVERY_REPAIR_PATH,
  INCOMPLETE_CAMPAIGN_RECOVERY_RESUME_PATH,
  LINKEDIN_OAUTH_AUTHORIZE_PATH,
  LINKEDIN_OAUTH_STATUS_PATH,
  PENDING_APPROVAL_DRAFTS_PATH,
  PENDING_SUPERVISION_PATH,
  PUBLISH_DUE_PATH,
  PUBLISH_BLOG_POST_PATH,
  PUBLISH_X_DUE_POSTS_PATH,
  QUEUE_LINKEDIN_PUBLICATION_PATH,
  REPAIR_CAMPAIGN_SCHEDULE_PATH,
  REOPEN_PATH,
  REPLAN_CADENCE_PATH,
  RESCHEDULE_X_POST_PATH,
  SCHEDULE_VISIBILITY_PATH,
  UPDATE_X_POST_TEXT_PATH,
  UPDATE_CALENDAR_SCHEDULE_PATH,
  X_HEALTH_PATH,
  X_PUBLICATION_CONTROL_PATH,
  DERIVATIVE_QUEUE_PATH,
  FLOW_A_OPERATIONAL_STATUS_PATH,
  FLOW_A_CAMPAIGN_INDEX_PATH,
  GENERATE_LINKEDIN_PACKAGE_PATH,
  ARTICLE_DETAIL_PATH,
  DEEPSEEK_SUGGESTION_PREVIEW_PATH,
  type CalendarGapsResponse,
  type CancelXPostRequest,
  type CancelVariantRequest,
  type CalendarScheduleUpdateResult,
  type CorrectVariantRequest,
  type DeferVariantRequest,
  type EditorialContentBacklogItem,
  type EditorialContentBacklogListResponse,
  type EditorialContentBacklogReorderRequest,
  type EditorialContentBacklogWriteRequest,
  type ArticleUploadMode,
  type ArticleUploadResult,
  type FlowBApproveDraftRequest,
  type FlowBDraftDecisionResponse,
  type FlowBPendingDraftDetail,
  type FlowBPendingDraftListResponse,
  type FlowBPromoteDraftRequest,
  type FlowBPromoteDraftResponse,
  type FlowBRejectDraftRequest,
  type GapOperatorSettingsPutRequest,
  type GapOperatorSettingsResponse,
  type GenerateXDistributionRequest,
  type GenerateXDistributionResult,
  type IncompleteCampaignCancelRequest,
  type IncompleteCampaignRepairRequest,
  type IncompleteCampaignResumeRequest,
  type IncompleteCampaignRecoveryResult,
  type LinkedInOAuthAuthorizeResponse,
  type LinkedInOAuthStatusResponse,
  type MutationResult,
  type PendingSupervisionResponse,
  type PublishDueVariantRequest,
  type PublishDueVariantResult,
  type PublishBlogPostRequest,
  type PublishXDuePostsRequest,
  type PublishXDuePostsResult,
  type QueueLinkedInPublicationRequest,
  type QueueLinkedInPublicationResult,
  type RepairCampaignScheduleRequest,
  type RepairCampaignScheduleResult,
  type ReopenVariantRequest,
  type ReplanCadenceConflictsRequest,
  type ReplanCadenceConflictsResult,
  type RescheduleXPostRequest,
  type ScheduleVisibilityResponse,
  type UpdateXPostTextRequest,
  type UpdateCalendarItemScheduleRequest,
  ARTICLE_UPLOAD_COMMIT_PATH,
  ARTICLE_UPLOAD_PREVIEW_PATH,
  type XHealthResponse,
  type XPublicationControlResponse,
  type XPublicationControlUpdateRequest,
  type XPublicationPostResultDto,
  type DerivativeQueueState,
  type DerivativeQueueListResponse,
  type DerivativeQueueDetailResponse,
  type DerivativeQueueActionResponse,
  type FlowAOperationalStatusResponse,
  type FlowACampaignIndexResponse,
  type ArticleDetailResponse,
  type ArticleContentUpdateRequest,
  type ArticleDeleteRequest,
  type ArticleScheduleRequest,
  type ArticleScheduleResponse,
  type GenerateLinkedInPackageResponse,
  type DeepSeekSuggestionPreviewRequest,
  type DeepSeekSuggestionPreviewResponse,
} from "./types";

export type { ApiError };

export class SupervisionApiClient {
  constructor(
    private readonly auth: AuthProvider = defaultAuthProvider,
    private readonly fetchImpl: typeof fetch = fetch.bind(globalThis),
    /** Absolute worker origin for separated UI (required in production). */
    private readonly apiBaseUrl: string = "",
  ) {}

  /** Resolved absolute or relative URL for a root-relative worker path. */
  resolveUrl(path: string): string {
    return joinApiUrl(this.apiBaseUrl, path);
  }

  clearAuth(): void {
    this.auth.clear();
  }

  getAuth(): AuthProvider {
    return this.auth;
  }

  canRead(): boolean {
    return this.auth.canRead();
  }

  canMutate(): boolean {
    return this.auth.canMutate();
  }

  hasCredential(): boolean {
    return this.auth.hasCredential();
  }

  async previewDeepSeekSuggestion(
    body: DeepSeekSuggestionPreviewRequest,
  ): Promise<DeepSeekSuggestionPreviewResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<DeepSeekSuggestionPreviewResponse>(
      DEEPSEEK_SUGGESTION_PREVIEW_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
  }

  getIdentityState(): "anonymous" | "authenticated" | "forbidden" {
    return this.auth.getIdentityState();
  }

  getEmail(): string | null {
    return this.auth.getEmail();
  }

  consumePostLoginSuccess(): boolean {
    return this.auth.consumePostLoginSuccess();
  }

  async signIn(): Promise<boolean> {
    return this.auth.signIn();
  }

  async getPendingSupervision(): Promise<PendingSupervisionResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<PendingSupervisionResponse>(
      PENDING_SUPERVISION_PATH,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  /** US-127 — durable derivative queue list, optionally filtered by state. */
  async getDerivativeQueue(
    state?: DerivativeQueueState,
  ): Promise<DerivativeQueueListResponse> {
    const headers = await this.prepareHeaders("load");
    const query = state ? `?state=${encodeURIComponent(state)}` : "";
    return this.requestJson<DerivativeQueueListResponse>(
      `${DERIVATIVE_QUEUE_PATH}${query}`,
      { method: "GET", headers: { Accept: "application/json", ...headers } },
    );
  }

  async getFlowAOperationalStatus(): Promise<FlowAOperationalStatusResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<FlowAOperationalStatusResponse>(
      FLOW_A_OPERATIONAL_STATUS_PATH,
      { method: "GET", headers: { Accept: "application/json", ...headers } },
    );
  }

  async getFlowACampaignIndex(): Promise<FlowACampaignIndexResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<FlowACampaignIndexResponse>(
      FLOW_A_CAMPAIGN_INDEX_PATH,
      { method: "GET", headers: { Accept: "application/json", ...headers } },
    );
  }

  async getArticleDetail(campaignId: string): Promise<ArticleDetailResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<ArticleDetailResponse>(
      `${ARTICLE_DETAIL_PATH}/${encodeURIComponent(campaignId)}`,
      { method: "GET", headers: { Accept: "application/json", ...headers } },
    );
  }

  async updateArticleContent(
    campaignId: string,
    body: ArticleContentUpdateRequest,
  ): Promise<ArticleDetailResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<ArticleDetailResponse>(
      `${ARTICLE_DETAIL_PATH}/${encodeURIComponent(campaignId)}/content`,
      {
        method: "PUT",
        headers: { Accept: "application/json", "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
      },
    );
  }

  async deleteArticle(campaignId: string, body: ArticleDeleteRequest): Promise<{ status: string }> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<{ status: string }>(
      `${ARTICLE_DETAIL_PATH}/${encodeURIComponent(campaignId)}`,
      {
        method: "DELETE",
        headers: { Accept: "application/json", "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
      },
    );
  }

  async scheduleArticle(campaignId: string, body: ArticleScheduleRequest): Promise<ArticleScheduleResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<ArticleScheduleResponse>(
      `${ARTICLE_DETAIL_PATH}/${encodeURIComponent(campaignId)}/schedule`,
      {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
      },
    );
  }

  async generateLinkedInPackage(campaignId: string): Promise<GenerateLinkedInPackageResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<GenerateLinkedInPackageResponse>(
      GENERATE_LINKEDIN_PACKAGE_PATH,
      {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ campaign_id: campaignId }),
      },
    );
  }

  /** US-127 — one queue item for article/detail views. */
  async getDerivativeQueueItem(
    queueId: string,
  ): Promise<DerivativeQueueDetailResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<DerivativeQueueDetailResponse>(
      `${DERIVATIVE_QUEUE_PATH}/${encodeURIComponent(queueId)}`,
      { method: "GET", headers: { Accept: "application/json", ...headers } },
    );
  }

  /** US-127 — queue-only management action; preview is the server default. */
  async actOnDerivativeQueueItem(
    queueId: string,
    action: DerivativeQueueActionResponse["action"],
    options: { dryRun?: boolean } = {},
  ): Promise<DerivativeQueueActionResponse> {
    const headers = await this.prepareHeaders("mutate");
    const query = options.dryRun === undefined ? "" : `?dry_run=${options.dryRun}`;
    return this.requestJson<DerivativeQueueActionResponse>(
      `${DERIVATIVE_QUEUE_PATH}/${encodeURIComponent(queueId)}/${action}${query}`,
      {
        method: "POST",
        headers: { Accept: "application/json", ...headers },
      },
    );
  }

  /** US-110 — safe LinkedIn OAuth diagnostics (no token cleartext). */
  async getLinkedInOAuthStatus(): Promise<LinkedInOAuthStatusResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<LinkedInOAuthStatusResponse>(
      LINKEDIN_OAUTH_STATUS_PATH,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  /**
   * US-110 — start LinkedIn OAuth authorize for Reconectar.
   * Returns authorization_url when configured; does not follow redirect.
   */
  async getLinkedInOAuthAuthorizeUrl(): Promise<LinkedInOAuthAuthorizeResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<LinkedInOAuthAuthorizeResponse>(
      LINKEDIN_OAUTH_AUTHORIZE_PATH,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  /** US-109 — read-only incomplete-campaign recovery inspect. */
  async inspectIncompleteCampaignRecovery(
    campaignId: string,
  ): Promise<IncompleteCampaignRecoveryResult> {
    const headers = await this.prepareHeaders("load");
    const encoded = encodeURIComponent(campaignId);
    return this.requestJson<IncompleteCampaignRecoveryResult>(
      `${INCOMPLETE_CAMPAIGN_RECOVERY_BASE}/${encoded}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  /** US-109 — resume unfinished Flow A worker stages (supports dry_run). */
  async resumeIncompleteCampaignRecovery(
    body: IncompleteCampaignResumeRequest,
  ): Promise<IncompleteCampaignRecoveryResult> {
    return this.postRecoveryMutation(
      INCOMPLETE_CAMPAIGN_RECOVERY_RESUME_PATH,
      body,
    );
  }

  /** US-109 — allowlisted repair (supports dry_run). */
  async repairIncompleteCampaignRecovery(
    body: IncompleteCampaignRepairRequest,
  ): Promise<IncompleteCampaignRecoveryResult> {
    return this.postRecoveryMutation(
      INCOMPLETE_CAMPAIGN_RECOVERY_REPAIR_PATH,
      body,
    );
  }

  /** US-109 — cancel recovery eligibility (supports dry_run; no uncancel). */
  async cancelIncompleteCampaignRecovery(
    body: IncompleteCampaignCancelRequest,
  ): Promise<IncompleteCampaignRecoveryResult> {
    return this.postRecoveryMutation(
      INCOMPLETE_CAMPAIGN_RECOVERY_CANCEL_PATH,
      body,
    );
  }

  async getScheduleVisibility(params: {
    year: number;
    month: number;
  }): Promise<ScheduleVisibilityResponse> {
    const headers = await this.prepareHeaders("load");
    const query = new URLSearchParams({
      year: String(params.year),
      month: String(params.month),
    });
    return this.requestJson<ScheduleVisibilityResponse>(
      `${SCHEDULE_VISIBILITY_PATH}?${query.toString()}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  async correctVariant(
    body: CorrectVariantRequest,
  ): Promise<MutationResult> {
    return this.postMutation(CORRECT_PATH, body);
  }

  async deferVariant(body: DeferVariantRequest): Promise<MutationResult> {
    return this.postMutation(DEFER_PATH, body);
  }

  /**
   * US-089 replan cadence conflicts — schedule metadata only (not LinkedIn API publish).
   */
  async replanCadenceConflicts(
    body: ReplanCadenceConflictsRequest,
  ): Promise<ReplanCadenceConflictsResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<ReplanCadenceConflictsResult>(
      REPLAN_CADENCE_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      const codes = Array.isArray(result.errors) ? result.errors : [];
      const fromTargets = (result.targets || []).flatMap((row) =>
        Array.isArray(row.errors) ? row.errors : [],
      );
      throw businessFailureError(codes.length ? codes : fromTargets);
    }
    return result;
  }

  /**
   * US-115 campaign repair — replans pending/queued campaign variants without publishing.
   */
  async repairLinkedInCampaignSchedule(
    body: RepairCampaignScheduleRequest,
  ): Promise<RepairCampaignScheduleResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<RepairCampaignScheduleResult>(
      REPAIR_CAMPAIGN_SCHEDULE_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      const codes = Array.isArray(result.errors) ? result.errors : [];
      const fromTargets = (result.targets || []).flatMap((row) =>
        Array.isArray(row.errors) ? row.errors : [],
      );
      throw businessFailureError(codes.length ? codes : fromTargets);
    }
    return result;
  }

  async cancelVariant(body: CancelVariantRequest): Promise<MutationResult> {
    return this.postMutation(CANCEL_PATH, body);
  }

  async reopenVariant(body: ReopenVariantRequest): Promise<MutationResult> {
    return this.postMutation(REOPEN_PATH, body);
  }

  /**
   * US-086 publish now — sole LinkedIn API publish path from the console
   * (`POST /publish-linkedin-due-variants`, targeted + publish_now).
   */
  async publishDueVariant(
    body: PublishDueVariantRequest,
  ): Promise<PublishDueVariantResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<PublishDueVariantResult>(
      PUBLISH_DUE_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      const codes = Array.isArray(result.errors) ? result.errors : [];
      const fromResults = (result.results || []).flatMap((row) =>
        Array.isArray(row.errors) ? row.errors : [],
      );
      const fromAuto = (result.auto_queue_results || []).flatMap((row) =>
        Array.isArray(row.errors) ? row.errors : [],
      );
      throw businessFailureError(
        codes.length ? codes : [...fromResults, ...fromAuto],
      );
    }
    return result;
  }

  async publishBlogPost(body: PublishBlogPostRequest): Promise<Record<string, unknown>> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<Record<string, unknown>>(PUBLISH_BLOG_POST_PATH, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
  }

  async generateXDistribution(
    body: GenerateXDistributionRequest,
  ): Promise<GenerateXDistributionResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<GenerateXDistributionResult>(
      GENERATE_X_DISTRIBUTION_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      throw businessFailureError(Array.isArray(result.errors) ? result.errors : []);
    }
    return result;
  }

  async publishXDuePosts(
    body: PublishXDuePostsRequest,
  ): Promise<PublishXDuePostsResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<PublishXDuePostsResult>(
      PUBLISH_X_DUE_POSTS_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      const codes = Array.isArray(result.errors) ? result.errors : [];
      const fromResults = (result.results || []).flatMap((row) =>
        Array.isArray(row.errors) ? row.errors : [],
      );
      throw businessFailureError(codes.length ? codes : fromResults);
    }
    return result;
  }

  async rescheduleXPost(
    body: RescheduleXPostRequest,
  ): Promise<XPublicationPostResultDto> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<XPublicationPostResultDto>(
      RESCHEDULE_X_POST_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      throw businessFailureError(Array.isArray(result.errors) ? result.errors : []);
    }
    return result;
  }

  async updateXPostText(
    body: UpdateXPostTextRequest,
  ): Promise<XPublicationPostResultDto> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<XPublicationPostResultDto>(
      UPDATE_X_POST_TEXT_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      throw businessFailureError(Array.isArray(result.errors) ? result.errors : []);
    }
    return result;
  }

  async cancelXPost(body: CancelXPostRequest): Promise<XPublicationPostResultDto> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<XPublicationPostResultDto>(
      CANCEL_X_POST_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      throw businessFailureError(Array.isArray(result.errors) ? result.errors : []);
    }
    return result;
  }

  async getXHealth(): Promise<XHealthResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<XHealthResponse>(X_HEALTH_PATH, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });
  }

  async getXPublicationControl(): Promise<XPublicationControlResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<XPublicationControlResponse>(X_PUBLICATION_CONTROL_PATH, {
      method: "GET",
      headers: { Accept: "application/json", ...headers },
    });
  }

  async updateXPublicationControl(
    body: XPublicationControlUpdateRequest,
  ): Promise<XPublicationControlResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<XPublicationControlResponse>(X_PUBLICATION_CONTROL_PATH, {
      method: "PUT",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
  }

  async queueLinkedInPublication(
    body: QueueLinkedInPublicationRequest,
  ): Promise<QueueLinkedInPublicationResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<QueueLinkedInPublicationResult>(
      QUEUE_LINKEDIN_PUBLICATION_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      throw businessFailureError(Array.isArray(result.errors) ? result.errors : []);
    }
    return result;
  }

  async updateCalendarItemSchedule(
    body: UpdateCalendarItemScheduleRequest,
  ): Promise<CalendarScheduleUpdateResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<CalendarScheduleUpdateResult>(
      UPDATE_CALENDAR_SCHEDULE_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.status === "failed") {
      throw businessFailureError(
        Array.isArray(result.errors) ? result.errors : [],
      );
    }
    return result;
  }

  async getCalendarGaps(): Promise<CalendarGapsResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<CalendarGapsResponse>(CALENDAR_GAPS_PATH, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });
  }

  async getGapOperatorSettings(): Promise<GapOperatorSettingsResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<GapOperatorSettingsResponse>(
      GAP_OPERATOR_SETTINGS_PATH,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  async putGapOperatorSettings(
    body: GapOperatorSettingsPutRequest,
  ): Promise<GapOperatorSettingsResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<GapOperatorSettingsResponse>(
      GAP_OPERATOR_SETTINGS_PATH,
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
  }

  async listEditorialContentBacklog(): Promise<EditorialContentBacklogListResponse> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<EditorialContentBacklogListResponse>(
      EDITORIAL_CONTENT_BACKLOG_PATH,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  async getEditorialContentBacklogItem(
    itemId: string,
  ): Promise<EditorialContentBacklogItem> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<EditorialContentBacklogItem>(
      `${EDITORIAL_CONTENT_BACKLOG_PATH}/${encodeURIComponent(itemId)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  async createEditorialContentBacklogItem(
    body: EditorialContentBacklogWriteRequest,
  ): Promise<EditorialContentBacklogItem> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<EditorialContentBacklogItem>(
      EDITORIAL_CONTENT_BACKLOG_PATH,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
  }

  async updateEditorialContentBacklogItem(
    itemId: string,
    body: EditorialContentBacklogWriteRequest,
  ): Promise<EditorialContentBacklogItem> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<EditorialContentBacklogItem>(
      `${EDITORIAL_CONTENT_BACKLOG_PATH}/${encodeURIComponent(itemId)}`,
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
  }

  async reorderEditorialContentBacklog(
    body: EditorialContentBacklogReorderRequest,
  ): Promise<EditorialContentBacklogListResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<EditorialContentBacklogListResponse>(
      `${EDITORIAL_CONTENT_BACKLOG_PATH}/reorder`,
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
  }

  async listPendingApprovalDrafts(params?: {
    status?: string;
  }): Promise<FlowBPendingDraftListResponse> {
    const headers = await this.prepareHeaders("load");
    const query = new URLSearchParams();
    if (params?.status) {
      query.set("status", params.status);
    }
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return this.requestJson<FlowBPendingDraftListResponse>(
      `${PENDING_APPROVAL_DRAFTS_PATH}${suffix}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  async getPendingApprovalDraft(
    draftId: string,
  ): Promise<FlowBPendingDraftDetail> {
    const headers = await this.prepareHeaders("load");
    return this.requestJson<FlowBPendingDraftDetail>(
      `${PENDING_APPROVAL_DRAFTS_PATH}/${encodeURIComponent(draftId)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
      },
    );
  }

  async fetchPendingApprovalDraftImage(
    draftId: string,
  ): Promise<Blob> {
    const headers = await this.prepareHeaders("load");
    const credentials = this.auth.getCredentialsMode();
    let response: Response;
    try {
      response = await this.fetchImpl(
        this.resolveUrl(
          `${PENDING_APPROVAL_DRAFTS_PATH}/${encodeURIComponent(draftId)}/image`,
        ),
        {
          method: "GET",
          headers: {
            Accept: "image/png,image/*",
            ...headers,
          },
          credentials,
        },
      );
    } catch (err) {
      throw networkError(err instanceof Error ? err.message : String(err));
    }
    if (response.status === 401) {
      this.auth.clear();
      throw unauthorizedError();
    }
    if (response.status === 403) {
      throw forbiddenError();
    }
    if (!response.ok) {
      throw httpError(response.status);
    }
    return response.blob();
  }

  async approvePendingApprovalDraft(
    draftId: string,
    body: FlowBApproveDraftRequest = {},
  ): Promise<FlowBDraftDecisionResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<FlowBDraftDecisionResponse>(
      `${PENDING_APPROVAL_DRAFTS_PATH}/${encodeURIComponent(draftId)}/approve`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
  }

  async rejectPendingApprovalDraft(
    draftId: string,
    body: FlowBRejectDraftRequest = {},
  ): Promise<FlowBDraftDecisionResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<FlowBDraftDecisionResponse>(
      `${PENDING_APPROVAL_DRAFTS_PATH}/${encodeURIComponent(draftId)}/reject`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
  }

  async promotePendingApprovalDraft(
    draftId: string,
    body: FlowBPromoteDraftRequest = {},
  ): Promise<FlowBPromoteDraftResponse> {
    const headers = await this.prepareHeaders("mutate");
    return this.requestJson<FlowBPromoteDraftResponse>(
      `${PENDING_APPROVAL_DRAFTS_PATH}/${encodeURIComponent(draftId)}/promote`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
  }

  private async prepareHeaders(
    context: "load" | "mutate",
  ): Promise<Record<string, string>> {
    const headers = await this.auth.getRequestHeaders();
    const mode = this.auth.getCredentialsMode();

    if (context === "mutate" && !this.auth.canMutate()) {
      if (this.auth.hasCredential() || this.auth.canRead()) {
        throw mutationDeniedError();
      }
      throw authMissingError("mutate");
    }

    if (context === "load" && !this.auth.canRead()) {
      throw authMissingError("load");
    }

    if (mode === "omit") {
      if (!headers.Authorization) {
        throw authMissingError(context);
      }
    }
    // Cookie mode: empty headers are expected; credentials: "include" carries the session.
    return headers;
  }

  private async postMutation(
    path: string,
    body:
      | CorrectVariantRequest
      | DeferVariantRequest
      | CancelVariantRequest
      | ReopenVariantRequest,
  ): Promise<MutationResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<MutationResult>(path, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(body),
    });
    if (result.status === "failed") {
      throw businessFailureError(
        Array.isArray(result.errors) ? result.errors : [],
      );
    }
    return result;
  }

  /** US-109 — recovery POST helper (outcome-based; does not use MutationResult.status). */
  private async postRecoveryMutation(
    path: string,
    body:
      | IncompleteCampaignResumeRequest
      | IncompleteCampaignRepairRequest
      | IncompleteCampaignCancelRequest,
  ): Promise<IncompleteCampaignRecoveryResult> {
    const headers = await this.prepareHeaders("mutate");
    const result = await this.requestJson<IncompleteCampaignRecoveryResult>(
      path,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (result.outcome === "failed") {
      throw businessFailureError(
        Array.isArray(result.errors) && result.errors.length
          ? result.errors
          : [result.reason_code || "recovery_failed"],
      );
    }
    return result;
  }

  private async requestJson<T>(
    path: string,
    init: RequestInit,
  ): Promise<T> {
    const credentials = this.auth.getCredentialsMode();
    let response: Response;
    try {
      response = await this.fetchImpl(this.resolveUrl(path), {
        ...init,
        credentials,
      });
    } catch (err) {
      throw networkError(err instanceof Error ? err.message : String(err));
    }

    if (response.status === 401) {
      this.auth.clear();
      throw unauthorizedError();
    }

    if (response.status === 403) {
      throw forbiddenError();
    }

    if (response.status === 422) {
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      throw validationError(format422Detail(body));
    }

    if (!response.ok) {
      throw httpError(response.status);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      throw networkError(
        "La consola recibió una respuesta no JSON desde la API. Revisa el proxy de la UI para esta ruta.",
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw networkError(
        "La API respondió con JSON inválido. Refresca y revisa Sistema si persiste.",
      );
    }
  }

  /** US-113 — preview Markdown upload (non-mutating). */
  async previewArticleUpload(file: File): Promise<ArticleUploadResult> {
    const headers = await this.prepareHeaders("mutate");
    const form = new FormData();
    form.append("file", file, file.name);
    // Do not set Content-Type — browser sets multipart boundary.
    const headerInit: Record<string, string> = { Accept: "application/json" };
    if (headers.Authorization) {
      headerInit.Authorization = headers.Authorization;
    }
    return this.requestJson<ArticleUploadResult>(ARTICLE_UPLOAD_PREVIEW_PATH, {
      method: "POST",
      headers: headerInit,
      body: form,
    });
  }

  /** US-113 — commit ready_only or process_now upload. */
  async commitArticleUpload(
    file: File,
    options: { mode: ArticleUploadMode; dryRun: boolean },
  ): Promise<ArticleUploadResult> {
    const headers = await this.prepareHeaders("mutate");
    const form = new FormData();
    form.append("file", file, file.name);
    form.append("mode", options.mode);
    form.append("dry_run", options.dryRun ? "true" : "false");
    const headerInit: Record<string, string> = { Accept: "application/json" };
    if (headers.Authorization) {
      headerInit.Authorization = headers.Authorization;
    }
    return this.requestJson<ArticleUploadResult>(ARTICLE_UPLOAD_COMMIT_PATH, {
      method: "POST",
      headers: headerInit,
      body: form,
    });
  }
}

export const apiClient = new SupervisionApiClient();
