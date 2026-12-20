/**
 * US-107 — Operational Inicio / Action Inbox.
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
  compareActionInboxItems,
  linkedInTokenInboxWording,
  nextScheduledPublications,
  sessionExpiryInboxWording,
  type ActionInboxItem,
} from "../models/actionInbox";
import type { ScheduleItem } from "../models/supervision";

const NOW = "2026-08-03T18:00:00Z";
const NOW_MS = Date.parse(NOW);

function baseScheduleItem(
  overrides: Partial<ScheduleItem> & Pick<ScheduleItem, "itemId">,
): ScheduleItem {
  return {
    channel: "linkedin",
    campaignId: "camp-1",
    variantId: "v1",
    title: "Sample post",
    audience: null,
    scheduledAtUtc: "2026-08-04T15:00:00Z",
    publicationState: "pending",
    sourceState: "pending",
    blocked: false,
    critical: false,
    linkedinApiPublished: false,
    linkedinPostUrn: null,
    calendarItemId: null,
    scheduleEditable: true,
    scheduleEditBlockReason: null,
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
    actions: ["edit", "defer", "cancel"],
    statusColor: "#6ea8fe",
    ...overrides,
  };
}

const emptyPending = {
  status: "ok",
  observed_at_utc: NOW,
  read_only: false,
  linkedin_publication_enabled: true,
  variants: [],
  issues: [],
  integration_failures: [],
};

const emptySchedule = {
  status: "ok",
  observed_at_utc: NOW,
  read_only: false,
  year: 2026,
  month: 8,
  from_utc: "2026-08-01T00:00:00Z",
  to_utc: "2026-08-31T23:59:59Z",
  linkedin_publication_enabled: true,
  items: [] as unknown[],
  issues: [],
};

function fetchFor(opts?: {
  scheduleItems?: unknown[];
  integrationFailures?: unknown[];
  drafts?: unknown[];
  gaps?: unknown[];
  pendingIssues?: unknown[];
  suggestion?: unknown;
}) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      return new Response(
        JSON.stringify({
          ...emptyPending,
          integration_failures: opts?.integrationFailures ?? [],
          issues: opts?.pendingIssues ?? [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("schedule-visibility")) {
      return new Response(
        JSON.stringify({
          ...emptySchedule,
          items: opts?.scheduleItems ?? [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("pending-approval-drafts")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          drafts: opts?.drafts ?? [],
          observed_at_utc: NOW,
          filter_status: "pending_approval",
          count: (opts?.drafts ?? []).length,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("calendar-gaps")) {
      return new Response(
        JSON.stringify({
          status: (opts?.gaps?.length ?? 0) > 0 ? "gaps_found" : "no_gap",
          gaps: opts?.gaps ?? [],
          read_only: true,
          observed_at_utc: NOW,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("suggestion-preview")) {
      return new Response(
        JSON.stringify(
          opts?.suggestion ?? {
            status: "suggestion_ready",
            preview_only: true,
            suggestion: "Revisa la evidencia medida.",
            provider: "deepseek",
            model: "test-model",
            evidence: [],
            safe_action: "Revisar publicación",
          },
        ),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("content-backlog") || url.includes("gap-operator-settings")) {
      return new Response(JSON.stringify({ items: [], drafts: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("not found", { status: 404 });
  });
}

function renderAuthed(opts?: Parameters<typeof fetchFor>[0] & {
  initialWorkArea?: "inicio" | "calendario" | "linkedin";
}) {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(
    auth,
    fetchFor(opts) as typeof fetch,
  );
  return render(
    <App client={client} initialWorkArea={opts?.initialWorkArea} />,
  );
}

describe("US-107 action inbox aggregation", () => {
  it("orders highest-risk types first", () => {
    const items = buildActionInboxItems({
      scheduleItems: [
        baseScheduleItem({
          itemId: "gap-due",
          title: "Due blocked",
          scheduledAtUtc: "2026-08-01T12:00:00Z",
          sequenceConflict: true,
        }),
        baseScheduleItem({
          itemId: "fail-1",
          title: "Failed post",
          publicationState: "failed",
          critical: true,
        }),
      ],
      hiddenCriticalCount: 2,
      pendingDrafts: [
        {
          draft_id: "d1",
          slug: "draft-one",
          title: "Draft One",
          topic_id: null,
          thesis: null,
          referent_positioning: null,
          rationale: null,
          status: "pending_approval",
          blog_relative_path: null,
          image_relative_path: null,
          metadata_relative_path: null,
          image_url: null,
          generated_at_utc: NOW,
        },
      ],
      calendarGaps: [{ local_date: "2026-08-10" }],
      nowMs: NOW_MS,
      observedAtUtc: NOW,
    });

    expect(items[0].type).toBe("critical_failure");
    expect(items.map((i) => i.type)).toContain("hidden_critical");
    expect(items.map((i) => i.type)).toContain("due_sequence_cadence");
    expect(items.map((i) => i.type)).toContain("ai_draft_approval");
    expect(items.map((i) => i.type)).toContain("calendar_gap");

    const sorted = [...items].sort(compareActionInboxItems);
    expect(sorted.map((i) => i.id)).toEqual(items.map((i) => i.id));
  });

  it("surfaces LinkedIn token wording distinct from session and campaign expiry", () => {
    const token = linkedInTokenInboxWording();
    expect(token.reason).toMatch(/LinkedIn/i);
    expect(token.reason).not.toMatch(/Tu sesión de operador expiró/i);
    expect(assertNoFalseExpiryWording(token.reason)).toBe(true);
    expect(assertNoFalseExpiryWording(token.title)).toBe(true);

    const session = sessionExpiryInboxWording("expired");
    expect(session).toMatch(/sesión/i);
    expect(assertNoFalseExpiryWording(session)).toBe(true);
    expect(session).not.toMatch(/LinkedIn requiere reautorización/i);
  });

  it("does not raise an Inicio priority for a future normal sequence dependency", () => {
    const items = buildActionInboxItems({
      scheduleItems: [
        baseScheduleItem({
          itemId: "future-sequence",
          title: "Future sequence",
          scheduledAtUtc: "2026-08-19T13:00:00Z",
          sequenceConflict: true,
          sequenceBlockingVariantId: "previous",
        }),
      ],
      nowMs: Date.parse("2026-08-13T15:00:00Z"),
      observedAtUtc: NOW,
    });

    expect(items.map((i) => i.id)).not.toContain("blocker:future-sequence:seq");
  });

  it("builds useful next-scheduled empty-state candidates", () => {
    const upcoming = nextScheduledPublications(
      [
        baseScheduleItem({
          itemId: "soon",
          scheduledAtUtc: "2026-08-05T10:00:00Z",
          publicationState: "queued",
        }),
        baseScheduleItem({
          itemId: "past",
          scheduledAtUtc: "2026-08-01T10:00:00Z",
          publicationState: "pending",
        }),
        baseScheduleItem({
          itemId: "live",
          scheduledAtUtc: "2026-08-06T10:00:00Z",
          publicationState: "published",
          linkedinApiPublished: true,
        }),
      ],
      { nowMs: NOW_MS, limit: 5 },
    );
    expect(upcoming.map((i) => i.itemId)).toEqual(["soon"]);
  });

  it("emits incomplete article wording without campaign expired", () => {
    const items = buildActionInboxItems({
      scheduleItems: [],
      pendingIssues: [
        {
          source: "campaign",
          identifier: "camp-stuck",
          reason: "incomplete campaign stale execution claim",
        },
      ],
      hiddenCriticalCount: 0,
      observedAtUtc: NOW,
    });
    expect(items.some((i) => i.type === "stale_incomplete_article")).toBe(true);
    const row = items.find((i) => i.type === "stale_incomplete_article")!;
    expect(assertNoFalseExpiryWording(`${row.title} ${row.reason}`)).toBe(true);
    expect(row.reason).toMatch(/Procesamiento detenido|Requiere atención/i);
  });
});

describe("US-107 Inicio Action Inbox UI", () => {
  it("lands on Inicio by default after auth", async () => {
    renderAuthed();
    expect(screen.getByTestId("work-area-title")).toHaveTextContent("Inicio");
    await waitFor(() => {
      expect(screen.getByTestId("work-area-inicio")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("affordance-content")).not.toBeInTheDocument();
  });

  it("preserves deep-link work area instead of forcing Inicio", async () => {
    renderAuthed({ initialWorkArea: "calendario" });
    expect(screen.getByTestId("work-area-title")).toHaveTextContent("Calendario");
    expect(screen.getByTestId("affordance-content")).toBeInTheDocument();
    expect(screen.queryByTestId("action-inbox-list")).not.toBeInTheDocument();
  });

  it("shows empty state with freshness and upcoming when no actions", async () => {
    renderAuthed({
      scheduleItems: [
        {
          item_id: "li-soon",
          channel: "linkedin",
          campaign_id: "c1",
          variant_id: "v-soon",
          title: "Upcoming honest",
          audience: null,
          scheduled_at_utc: "2026-07-25T15:00:00Z",
          publication_state: "pending",
          source_state: "pending",
          blocked: false,
          critical: false,
        },
      ],
    });
    await waitFor(() => {
      expect(screen.getByTestId("action-inbox-empty")).toBeInTheDocument();
    });
    expect(screen.getByTestId("inicio-empty-freshness")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("inicio-upcoming-list")).toBeInTheDocument();
    });
    expect(screen.getByTestId("inicio-health-summary")).toBeInTheDocument();
    expect(screen.getByTestId("inicio-ops-counts").textContent).not.toMatch(
      /engagement|reach|impresiones/i,
    );
  });

  it("surfaces hidden-critical from Inicio and routes to calendar after show", async () => {
    const user = userEvent.setup();
    renderAuthed({
      scheduleItems: [
        {
          item_id: "li-fail",
          channel: "linkedin",
          campaign_id: "c-fail",
          variant_id: "v-fail",
          title: "Broken send",
          audience: null,
          scheduled_at_utc: "2026-07-18T12:00:00Z",
          publication_state: "failed",
          source_state: "failed",
          blocked: false,
          critical: true,
        },
      ],
    });

    // Apply a filter that hides failures, then return to Inicio.
    await user.click(screen.getByTestId("nav-calendario"));
    await waitFor(() => {
      expect(screen.getByTestId("header-filters-btn")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("header-filters-btn"));
    const filters = await screen.findByTestId("filters");
    await user.click(within(filters).getByTestId("filter-state-pending"));
    await user.click(screen.getByTestId("filters-modal-close"));

    await user.click(screen.getByTestId("nav-inicio"));
    await waitFor(() => {
      expect(
        screen.getByTestId("action-inbox-item-hidden_critical"),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByTestId("action-inbox-activate-hidden-critical"),
    );
    expect(screen.getByTestId("work-area-title")).toHaveTextContent("Calendario");
  });

  it("routes publication inbox item to EventModal", async () => {
    const user = userEvent.setup();
    renderAuthed({
      scheduleItems: [
        {
          item_id: "li-fail-2",
          channel: "linkedin",
          campaign_id: "c2",
          variant_id: "v2",
          title: "Failed for modal",
          audience: null,
          scheduled_at_utc: "2026-07-18T12:00:00Z",
          publication_state: "failed",
          source_state: "failed",
          blocked: false,
          critical: true,
        },
      ],
    });
    await waitFor(() => {
      expect(
        screen.getByTestId("action-inbox-item-critical_failure"),
      ).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("inicio-open-top-priority"));
    expect(screen.getByTestId("work-area-title")).toHaveTextContent("Calendario");
    expect(await screen.findByTestId("event-modal")).toBeInTheDocument();
  });

  it("keeps session-expired copy free of campaign expired and LinkedIn token confusion", () => {
    const auth = new MemoryBearerAuthProvider();
    const client = new SupervisionApiClient(auth, fetchFor() as typeof fetch);
    render(<App client={client} initialSessionState="expired" />);
    const session = screen.getByTestId("session-banner");
    expect(session.textContent).toMatch(/session|sesión/i);
    expect(assertNoFalseExpiryWording(session.textContent ?? "")).toBe(true);
    const inicioNote = screen.queryByTestId("inicio-session-note");
    if (inicioNote) {
      expect(assertNoFalseExpiryWording(inicioNote.textContent ?? "")).toBe(
        true,
      );
      expect(inicioNote.textContent).not.toMatch(/LinkedIn requiere reautorización/);
    }
  });

  it("surfaces LinkedIn token inbox item with distinct wording", async () => {
    renderAuthed({
      integrationFailures: [
        {
          campaign_id: "c-token",
          variant_id: "v-token",
          publish_state: "failed",
          last_error_code: "linkedin_oauth_refresh_failed",
        },
      ],
    });
    await waitFor(() => {
      expect(
        screen.getByTestId("action-inbox-item-linkedin_auth_token"),
      ).toBeInTheDocument();
    });
    const card = screen.getByTestId("action-inbox-item-linkedin_auth_token");
    expect(card.textContent).toMatch(/reautorización|token|OAuth/i);
    expect(screen.getByTestId("inicio-open-top-priority")).toHaveTextContent(
      "Reconectar LinkedIn",
    );
    expect(assertNoFalseExpiryWording(card.textContent ?? "")).toBe(true);
    expect(card.textContent).not.toMatch(/campaign expired/i);
  });

  it("shows a bounded suggestion preview with explicit confirmation controls", async () => {
    const user = userEvent.setup();
    renderAuthed({
      integrationFailures: [
        {
          campaign_id: "c-suggestion",
          variant_id: "v-suggestion",
          publish_state: "failed",
          last_error_code: "linkedin_oauth_refresh_failed",
        },
      ],
    });
    await waitFor(() => expect(screen.getByTestId("inicio-request-suggestion")).toBeInTheDocument());
    await user.click(screen.getByTestId("inicio-request-suggestion"));
    expect(await screen.findByTestId("inicio-suggestion-preview")).toHaveTextContent(
      "Revisa la evidencia medida",
    );
    expect(screen.getByTestId("inicio-confirm-suggestion")).toBeInTheDocument();
    expect(screen.getByTestId("inicio-cancel-suggestion")).toBeInTheDocument();
    await user.click(screen.getByTestId("inicio-cancel-suggestion"));
    expect(screen.queryByTestId("inicio-suggestion-preview")).toBeNull();
    await user.click(screen.getByTestId("inicio-request-suggestion"));
    await user.click(await screen.findByTestId("inicio-confirm-suggestion"));
    expect(screen.getByTestId("work-area-title")).toHaveTextContent("Sistema");
  });
});

describe("US-107 item shape", () => {
  it("includes required fields on each action item", () => {
    const items: ActionInboxItem[] = buildActionInboxItems({
      scheduleItems: [
        baseScheduleItem({
          itemId: "x",
          publicationState: "failed",
          critical: true,
        }),
      ],
      hiddenCriticalCount: 0,
      observedAtUtc: NOW,
    });
    expect(items[0]).toMatchObject({
      title: expect.any(String),
      reason: expect.any(String),
      entityLabel: expect.any(String),
      severity: expect.any(String),
      nextStep: expect.any(String),
      evidence: expect.any(String),
      affectedEntity: expect.any(String),
      channel: expect.any(String),
      route: expect.any(String),
      action: expect.any(String),
    });
    expect(items[0].reason).not.toMatch(/^[a-z0-9_]+$/i);
  });

  it("does not emit an alarm without a runnable route and action", () => {
    const items = buildActionInboxItems({
      scheduleItems: [
        baseScheduleItem({ itemId: "blocked", publicationState: "blocked", blocked: true }),
      ],
      integrationFailures: [
        {
          campaign_id: "campaign-1",
          variant_id: "variant-1",
          last_error_code: "linkedin_token_expired",
        },
      ],
      hiddenCriticalCount: 0,
      observedAtUtc: NOW,
    });
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.route).toBeTruthy();
      expect(item.action).toBeTruthy();
      expect(item.destination.kind).toBeTruthy();
      expect(item.destination.workArea ?? item.route).toBeTruthy();
    }
  });
});
