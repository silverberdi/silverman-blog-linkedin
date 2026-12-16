/**
 * US-109 — Recovery Center for stuck / incomplete articles.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import {
  assertNoFalseExpiryWording,
  buildActionInboxItems,
} from "../models/actionInbox";
import {
  RECOVERY_OPERATOR_LABEL,
  buildInspectView,
  buildRecoveryCandidateSeeds,
  candidateViewFromSeed,
  deriveEnabledActions,
  mapRecoveryOperatorClass,
  mutationModeLabel,
} from "../models/recoveryCenter";
import type { IncompleteCampaignRecoveryResult } from "../api/types";
import type { ScheduleItem } from "../models/supervision";

const NOW = "2026-08-03T18:00:00Z";

function baseScheduleItem(
  overrides: Partial<ScheduleItem> & Pick<ScheduleItem, "itemId">,
): ScheduleItem {
  return {
    channel: "linkedin",
    campaignId: "camp-recover-1",
    variantId: "v1",
    title: "Stuck article",
    audience: null,
    scheduledAtUtc: "2026-08-04T15:00:00Z",
    publicationState: "pending",
    sourceState: "incomplete_stale",
    blocked: true,
    critical: false,
    linkedinApiPublished: false,
    linkedinPostUrn: null,
    calendarItemId: null,
    scheduleEditable: false,
    scheduleEditBlockReason: "stale execution claim",
    cancelledAtUtc: null,
    cancellationPhase: null,
    cancellationReason: null,
    reopenEligible: false,
    cadenceConflict: false,
    cadenceConflictCode: null,
    cadenceEarliestFeasibleAtUtc: null,
    sequenceConflict: false,
    sequenceConflictCode: null,
    sequenceBlockingVariantId: null,
    sequenceBlockReason: null,
    actions: [],
    statusColor: "#e0a800",
    ...overrides,
  };
}

const emptyPending = {
  status: "ok",
  observed_at_utc: NOW,
  read_only: false,
  linkedin_publication_enabled: true,
  variants: [],
  issues: [] as unknown[],
  integration_failures: [] as unknown[],
};

const healthyOAuth = {
  status: "completed",
  token_store_configured: true,
  token_present: true,
  access_token_expires_at: "2099-01-01T00:00:00Z",
  refresh_token_present: true,
  refresh_expires_at: "2099-06-01T00:00:00Z",
  scopes: "openid profile w_member_social",
  member_urn: "urn:li:person:abc",
  publication_enabled: true,
  errors: [] as string[],
};

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

function inspectFixture(
  overrides: Partial<IncompleteCampaignRecoveryResult> = {},
): IncompleteCampaignRecoveryResult {
  return {
    campaign_id: "camp-recover-1",
    outcome: "ok",
    reason_code: "inspect_ok",
    summary: "Unfinished package stage after blog publish",
    recovery_classification: "retryable",
    last_valid_stage: "blog_published",
    next_stage: "package",
    recommended_recovery_action: "resume",
    recovery_cancel: { cancelled: false },
    recovery_attempts: [
      {
        attempt_id: "a1",
        recorded_at: "2026-08-01T10:00:00Z",
        operation: "resume",
        executed_recovery_action: "resume",
        outcome: "partial",
        reason_code: "stage_failed",
        summary: "Older attempt",
      },
      {
        attempt_id: "a2",
        recorded_at: "2026-08-02T10:00:00Z",
        operation: "resume",
        executed_recovery_action: "resume",
        outcome: "ok",
        reason_code: "dry_run",
        summary: "Newer attempt",
      },
    ],
    ...overrides,
  };
}

function dtoFromItem(item: ScheduleItem) {
  return {
    item_id: item.itemId,
    channel: item.channel,
    campaign_id: item.campaignId,
    variant_id: item.variantId,
    title: item.title,
    audience: item.audience,
    scheduled_at_utc: item.scheduledAtUtc,
    publication_state: item.publicationState,
    source_state: item.sourceState,
    blocked: item.blocked,
    critical: item.critical,
    linkedin_api_published: item.linkedinApiPublished,
    calendar_item_id: item.calendarItemId,
    schedule_editable: item.scheduleEditable,
    schedule_edit_block_reason: item.scheduleEditBlockReason,
  };
}

function fetchFor(opts?: {
  scheduleItems?: unknown[];
  scheduleIssues?: unknown[];
  inspect?: IncompleteCampaignRecoveryResult | (() => IncompleteCampaignRecoveryResult);
  mutationHandler?: (
    path: string,
    body: Record<string, unknown>,
  ) => IncompleteCampaignRecoveryResult;
}) {
  const scheduleItems = (opts?.scheduleItems ?? [
    baseScheduleItem({ itemId: "sched-1" }),
  ]) as ScheduleItem[];
  const scheduleIssues = opts?.scheduleIssues ?? [
    {
      source: "schedule",
      identifier: "camp-recover-1",
      reason: "incomplete campaign stale execution claim",
    },
  ];

  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/linkedin/oauth/status")) {
      return jsonResponse(healthyOAuth, { status: 200 });
    }
    if (url.includes("/linkedin/oauth/authorize")) {
      return jsonResponse(
        { status: "ok", authorization_url: "https://example/oauth" },
        { status: 200 },
      );
    }
    if (url.includes("/flow-a/linkedin-variants/pending-supervision")) {
      return jsonResponse(emptyPending, { status: 200 });
    }
    if (url.includes("/flow-a/schedule-visibility")) {
      return jsonResponse(
        {
          status: "ok",
          observed_at_utc: NOW,
          read_only: false,
          year: 2026,
          month: 8,
          from_utc: "2026-08-01T00:00:00Z",
          to_utc: "2026-08-31T23:59:59Z",
          linkedin_publication_enabled: true,
          items: scheduleItems.map((item) =>
            typeof item === "object" && item && "itemId" in item
              ? dtoFromItem(item as ScheduleItem)
              : item,
          ),
          issues: scheduleIssues,
        },
        { status: 200 },
      );
    }
    if (
      url.includes("/flow-a/incomplete-campaign-recovery/") &&
      (!init?.method || init.method === "GET")
    ) {
      const payload =
        typeof opts?.inspect === "function"
          ? opts.inspect()
          : (opts?.inspect ?? inspectFixture());
      return jsonResponse(payload, { status: 200 });
    }
    if (url.includes("/flow-a/incomplete-campaign-recovery/")) {
      const body = JSON.parse(String(init?.body ?? "{}")) as Record<
        string,
        unknown
      >;
      if (opts?.mutationHandler) {
        return jsonResponse(opts.mutationHandler(url, body), {
          status: 200,
        });
      }
      return jsonResponse(
        (
          inspectFixture({
            dry_run: body.dry_run === true,
            outcome: "ok",
            summary: body.dry_run
              ? "Dry-run preview"
              : "Applied recovery mutation",
            executed_recovery_action: url.includes("/resume")
              ? "resume"
              : url.includes("/cancel")
                ? "cancel"
                : "repair",
          }),
        ),
        { status: 200 },
      );
    }
    if (
      url.includes("/flow-b/pending-approval-drafts") ||
      url.includes("/flow-b/calendar-gaps") ||
      url.includes("/editorial/content-backlog")
    ) {
      return jsonResponse({ status: "ok", items: [], drafts: [], gaps: [] }, {
        status: 200,
      });
    }
    return jsonResponse({ detail: "not found" }, {
      status: 404,
    });
  });
}

function renderAuthed(opts?: {
  initialWorkArea?: "inicio" | "sistema" | "articulos" | "linkedin";
  fetchImpl?: ReturnType<typeof fetchFor>;
}) {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(
    auth,
    opts?.fetchImpl ?? fetchFor(),
  );
  return render(
    <App
      client={client}
      initialWorkArea={opts?.initialWorkArea ?? "sistema"}
      initialSessionState="authenticated"
    />,
  );
}

describe("US-109 recoveryCenter model", () => {
  it("maps each operator class to Spanish labels without expired campaign", () => {
    const classes = [
      mapRecoveryOperatorClass({ seedReason: "incomplete" }),
      mapRecoveryOperatorClass({ classification: "retryable" }),
      mapRecoveryOperatorClass({ classification: "repair_required" }),
      mapRecoveryOperatorClass({ classification: "requeue_required" }),
      mapRecoveryOperatorClass({
        classification: "manual_intervention_required",
        reasonCode: "active non-stale processing",
      }),
      mapRecoveryOperatorClass({
        classification: "manual_intervention_required",
        seedReason: "manual_intervention",
      }),
      mapRecoveryOperatorClass({ cancelled: true }),
    ];
    expect(classes).toEqual([
      "processing_stopped",
      "retryable",
      "repair_required",
      "requeue_required",
      "in_progress",
      "manual_intervention_required",
      "recovery_cancelled",
    ]);
    for (const cls of classes) {
      const label = RECOVERY_OPERATOR_LABEL[cls];
      expect(assertNoFalseExpiryWording(label)).toBe(true);
      expect(label).not.toMatch(/stale/i);
    }
  });

  it("keeps stale only in technical note for seed views", () => {
    const view = candidateViewFromSeed({
      campaignId: "c1",
      title: "T",
      seedReason: "incomplete campaign stale execution claim",
      source: "schedule_issue",
    });
    expect(view.operatorLabel).toBe("Procesamiento detenido");
    expect(view.technicalStaleNote).toMatch(/stale/i);
    expect(view.operatorLabel).not.toMatch(/stale/i);
  });

  it("derives blocked actions for cancelled / processing / requeue", () => {
    expect(
      deriveEnabledActions(
        inspectFixture({
          recovery_cancel: { cancelled: true },
          recommended_recovery_action: "cancel_recovery",
        }),
      ).resume,
    ).toBe(false);

    const processing = deriveEnabledActions(
      inspectFixture({
        recovery_classification: "manual_intervention_required",
        recommended_recovery_action: "manual_intervention",
        reason_code: "flow_a_recovery_active_non_stale_claim",
        block_reason: "active non-stale processing",
        summary: "Active non-stale processing claim",
      }),
    );
    expect(processing.resume).toBe(false);
    expect(processing.nextSafeStep).toMatch(/procesamiento activo/i);

    const requeue = deriveEnabledActions(
      inspectFixture({
        recovery_classification: "requeue_required",
        recommended_recovery_action: "requeue",
      }),
    );
    expect(requeue.resume).toBe(false);
    expect(requeue.nextSafeStep).toMatch(/reencolar/i);
  });

  it("builds inspect view with newest attempts first", () => {
    const view = buildInspectView(inspectFixture());
    expect(view.lastValidStage).toBe("blog_published");
    expect(view.attemptsNewestFirst[0]?.summary).toBe("Newer attempt");
    expect(view.actions.resume).toBe(true);
  });

  it("seeds candidates from issues without inventing ids", () => {
    const seeds = buildRecoveryCandidateSeeds({
      scheduleIssues: [
        {
          source: "schedule",
          identifier: "camp-a",
          reason: "incomplete campaign",
        },
      ],
      pendingIssues: [],
      articles: [],
    });
    expect(seeds).toHaveLength(1);
    expect(seeds[0].campaignId).toBe("camp-a");
  });

  it("labels dry-run vs commit clearly", () => {
    expect(mutationModeLabel(true)).toMatch(/dry-run/i);
    expect(mutationModeLabel(false)).toMatch(/commit/i);
  });
});

describe("US-109 Recovery Center UI", () => {
  it("replaces placeholder and keeps LinkedIn Health on Sistema", async () => {
    renderAuthed({ initialWorkArea: "sistema" });
    expect(
      await screen.findByTestId("recovery-center-panel"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("sistema-recovery-placeholder"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("linkedin-health-panel")).toBeInTheDocument();
  });

  it("lists candidates and inspects with last stage / recommended / attempts", async () => {
    const user = userEvent.setup();
    renderAuthed({ initialWorkArea: "sistema" });
    const list = await screen.findByTestId("recovery-candidate-list");
    expect(within(list).getByText(/Procesamiento detenido|Reintento/i)).toBeTruthy();
    await user.click(screen.getByTestId("recovery-candidate-camp-recover-1"));
    expect(await screen.findByTestId("recovery-last-valid-stage")).toHaveTextContent(
      "blog_published",
    );
    expect(screen.getByTestId("recovery-recommended-action")).toBeInTheDocument();
    expect(screen.getByTestId("recovery-summary")).toBeInTheDocument();
    expect(screen.getByTestId("recovery-next-stage")).toHaveTextContent("package");
    expect(screen.getByTestId("recovery-attempt-0")).toHaveTextContent("Newer attempt");
  });

  it("defaults dry-run and shows mode before/after resume", async () => {
    const user = userEvent.setup();
    const mutationBodies: Record<string, unknown>[] = [];
    renderAuthed({
      initialWorkArea: "sistema",
      fetchImpl: fetchFor({
        mutationHandler: (_path, body) => {
          mutationBodies.push(body);
          return inspectFixture({
            dry_run: body.dry_run === true,
            summary: body.dry_run ? "Dry-run would resume" : "Resumed",
            executed_recovery_action: "resume",
          });
        },
      }),
    });
    await user.click(
      await screen.findByTestId("recovery-candidate-camp-recover-1"),
    );
    expect(await screen.findByTestId("recovery-action-resume")).toBeInTheDocument();
    expect(screen.getByTestId("recovery-dry-run-badge")).toHaveTextContent(/dry-run/i);
    await user.click(screen.getByTestId("recovery-action-resume"));
    await waitFor(() => {
      expect(mutationBodies[0]?.dry_run).toBe(true);
    });
    expect(await screen.findByTestId("recovery-mutation-note")).toHaveTextContent(
      /dry-run|Vista previa/i,
    );
  });

  it("refuses resume for active non-stale processing and shows next safe step", async () => {
    const user = userEvent.setup();
    renderAuthed({
      initialWorkArea: "sistema",
      fetchImpl: fetchFor({
        inspect: inspectFixture({
          outcome: "blocked",
          recovery_classification: "manual_intervention_required",
          recommended_recovery_action: "manual_intervention",
          reason_code: "flow_a_recovery_active_non_stale_claim",
          block_reason: "active non-stale processing",
          summary: "Active non-stale processing claim blocks resume",
        }),
      }),
    });
    await user.click(
      await screen.findByTestId("recovery-candidate-camp-recover-1"),
    );
    expect(await screen.findByTestId("recovery-next-safe-step")).toHaveTextContent(
      /procesamiento activo/i,
    );
    expect(screen.queryByTestId("recovery-action-resume")).not.toBeInTheDocument();
  });

  it("wires sistema_recovery inbox destination to Recovery Center with campaign focus", async () => {
    const user = userEvent.setup();
    renderAuthed({
      initialWorkArea: "inicio",
      fetchImpl: fetchFor(),
    });
    const recoveryAction = await screen.findByTestId(
      "action-inbox-activate-incomplete:schedule:camp-recover-1",
    );
    await user.click(recoveryAction);
    expect(await screen.findByTestId("recovery-center-panel")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("recovery-detail")).toHaveAttribute(
        "data-campaign-id",
        "camp-recover-1",
      );
    });
  });

  it("Artículos Abrir Recovery Center focuses Recovery with ID técnico", async () => {
    const user = userEvent.setup();
    renderAuthed({
      initialWorkArea: "articulos",
      fetchImpl: fetchFor(),
    });
    const row = await screen.findByTestId("articulos-row-camp-recover-1");
    await user.click(row);
    const openRecovery = await screen.findByTestId("articulos-open-recovery");
    await user.click(openRecovery);
    expect(await screen.findByTestId("recovery-center-panel")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("recovery-detail")).toHaveAttribute(
        "data-campaign-id",
        "camp-recover-1",
      );
    });
  });

  it("Action Inbox incomplete wording remains free of campaign expired", () => {
    const items = buildActionInboxItems({
      scheduleItems: [baseScheduleItem({ itemId: "x" })],
      scheduleIssues: [
        {
          source: "schedule",
          identifier: "camp-recover-1",
          reason: "incomplete campaign stale execution claim",
        },
      ],
      hiddenCriticalCount: 0,
      observedAtUtc: NOW,
    });
    const row = items.find((i) => i.type === "stale_incomplete_article");
    expect(row).toBeTruthy();
    expect(assertNoFalseExpiryWording(row!.title)).toBe(true);
    expect(assertNoFalseExpiryWording(row!.reason)).toBe(true);
  });
});
