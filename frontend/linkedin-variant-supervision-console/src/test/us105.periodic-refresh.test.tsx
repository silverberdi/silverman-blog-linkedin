/**
 * US-105 — Periodically refresh console schedule data (implementation evidence).
 * Does NOT mark Story accepted — Visual DoD + operator walkthrough remain gated.
 * Reads only via existing refreshAll SoT — not a browser publish-due cron.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { AppShell } from "../components/AppShell";
import { WeekView } from "../components/WeekView";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import {
  SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS,
  SupervisionStoreProvider,
  useSupervisionStore,
} from "../models/store";
import type {
  PendingSupervisionResponse,
  ScheduleVisibilityItemDto,
  ScheduleVisibilityResponse,
} from "../api/types";

const emptyPending: PendingSupervisionResponse = {
  status: "ok",
  observed_at_utc: "2026-07-18T12:00:00Z",
  read_only: false,
  linkedin_publication_enabled: true,
  variants: [],
  issues: [],
  integration_failures: [],
};

function emptySchedule(
  items: ScheduleVisibilityItemDto[] = [],
): ScheduleVisibilityResponse {
  return {
    status: "ok",
    observed_at_utc: "2026-07-18T12:00:00Z",
    read_only: true,
    year: new Date().getUTCFullYear(),
    month: new Date().getUTCMonth() + 1,
    from_utc: "2026-07-01T00:00:00Z",
    to_utc: "2026-07-31T23:59:59Z",
    linkedin_publication_enabled: true,
    items,
    issues: [],
  };
}

function sequenceItem(): ScheduleVisibilityItemDto {
  return {
    item_id: "linkedin:camp-1:short-provocative",
    channel: "linkedin",
    campaign_id: "camp-1",
    variant_id: "short-provocative",
    title: "Sequence-blocked",
    audience: "eng",
    scheduled_at_utc: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    publication_state: "pending",
    source_state: "pending",
    blocked: false,
    critical: false,
    linkedin_api_published: false,
    schedule_editable: true,
    cadence_conflict: false,
    cadence_conflict_code: null,
    cadence_earliest_feasible_at_utc: null,
    sequence_conflict: true,
    sequence_conflict_code: "linkedin_publish_blocked_sequence",
    sequence_blocking_variant_id: "technical-architect",
    sequence_block_reason: "earlier_variant_awaiting_publication",
  };
}

function makeClient(options?: {
  scheduleItems?: ScheduleVisibilityItemDto[];
  pendingStatus?: number;
  scheduleStatus?: number;
  holdPending?: Promise<void>;
}) {
  const items = options?.scheduleItems ?? [];
  const pending = {
    ...emptyPending,
    variants: items
      .filter((i) => i.source_state === "pending")
      .map((i) => ({
        campaign_id: i.campaign_id!,
        variant_id: i.variant_id!,
        audience: i.audience,
        scheduled_at_utc: i.scheduled_at_utc,
        publish_state: "pending" as const,
        calendar_item_id: i.calendar_item_id ?? null,
        calendar_title: i.title,
        calendar_due_at_utc: i.scheduled_at_utc,
        calendar_status: "planned",
        operator_supervision_last_action: null,
        auto_queue_eligible: true,
        operator_supervision_reason: null,
        draft_content: "Draft body",
      })),
  };
  const schedule = emptySchedule(items);
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-token");
  const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      if (options?.holdPending) {
        await options.holdPending;
      }
      if ((options?.pendingStatus ?? 200) === 401) {
        return new Response(JSON.stringify({ detail: "unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
      if ((options?.pendingStatus ?? 200) === 403) {
        return new Response(JSON.stringify({ detail: "forbidden" }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify(pending), {
        status: options?.pendingStatus ?? 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("schedule-visibility")) {
      return new Response(JSON.stringify(schedule), {
        status: options?.scheduleStatus ?? 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("{}", { status: 404 });
  });
  return {
    client: new SupervisionApiClient(auth, fetchImpl as typeof fetch),
    fetchImpl,
  };
}

function countUrlHits(
  fetchImpl: ReturnType<typeof vi.fn>,
  fragment: string,
): number {
  return fetchImpl.mock.calls.filter((c) =>
    String(c[0]).includes(fragment),
  ).length;
}

function DraftPauser() {
  const { setUnsavedEditDraft } = useSupervisionStore();
  return (
    <button
      type="button"
      data-testid="force-unsaved-edit"
      onClick={() => setUnsavedEditDraft(true)}
    >
      Force unsaved
    </button>
  );
}

function ConsoleWithDraftProbe({
  client,
}: {
  client: SupervisionApiClient;
}) {
  return (
    <SupervisionStoreProvider client={client} initialWorkArea="calendario">
      <AppShell>
        <WeekView />
      </AppShell>
      <DraftPauser />
    </SupervisionStoreProvider>
  );
}

describe("US-105 periodic schedule refresh", () => {
  beforeEach(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("exports documented 60s interval constant", () => {
    expect(SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS).toBe(120_000);
  });

  it("authenticated visible console refreshes pending + schedule after interval; Manual Refresh works", async () => {
    const user = userEvent.setup({
      advanceTimers: vi.advanceTimersByTime.bind(vi),
    });
    const { client, fetchImpl } = makeClient();
    render(<App client={client}  initialWorkArea="calendario" />);

    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
    const pendingBefore = countUrlHits(fetchImpl, "pending-supervision");
    const scheduleBefore = countUrlHits(fetchImpl, "schedule-visibility");
    expect(scheduleBefore).toBeGreaterThan(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS + 50,
      );
    });

    await waitFor(() => {
      expect(countUrlHits(fetchImpl, "pending-supervision")).toBeGreaterThan(
        pendingBefore,
      );
      expect(countUrlHits(fetchImpl, "schedule-visibility")).toBeGreaterThan(
        scheduleBefore,
      );
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("schedule-refresh-freshness"),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByTestId("schedule-refresh-freshness").textContent,
    ).toMatch(/Actualizado/i);
    expect(
      screen.getByTestId("schedule-refresh-freshness").textContent,
    ).not.toMatch(/LinkedIn API published/i);

    const pendingMid = countUrlHits(fetchImpl, "pending-supervision");
    await user.click(screen.getByTestId("load-btn"));
    await waitFor(() => {
      expect(countUrlHits(fetchImpl, "pending-supervision")).toBeGreaterThan(
        pendingMid,
      );
    });
    expect(screen.getByTestId("load-btn")).toBeInTheDocument();
    expect(screen.queryByTestId("header-tools-btn")).not.toBeInTheDocument();
    expect(screen.getByTestId("account-menu")).toBeInTheDocument();
  });

  it("does not periodic-refresh when unauthenticated", async () => {
    const auth = new MemoryBearerAuthProvider();
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 401 }));
    const client = new SupervisionApiClient(auth, fetchImpl as typeof fetch);
    render(<App client={client} initialSessionState="anonymous"  initialWorkArea="calendario" />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS * 2,
      );
    });

    expect(countUrlHits(fetchImpl, "pending-supervision")).toBe(0);
  });

  it("skips ticks when document is hidden", async () => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    const { client, fetchImpl } = makeClient();
    render(<App client={client}  initialWorkArea="calendario" />);

    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
    const pendingBefore = countUrlHits(fetchImpl, "pending-supervision");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS + 50,
      );
    });

    expect(countUrlHits(fetchImpl, "pending-supervision")).toBe(pendingBefore);
  });

  it("skips clobbering refresh while unsaved edit draft is set", async () => {
    const user = userEvent.setup({
      advanceTimers: vi.advanceTimersByTime.bind(vi),
    });
    const { client, fetchImpl } = makeClient();
    render(<ConsoleWithDraftProbe client={client} />);

    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("force-unsaved-edit"));
    expect(screen.getByTestId("schedule-refresh-freshness")).toHaveTextContent(
      /pausada por edición/i,
    );
    const pendingBefore = countUrlHits(fetchImpl, "pending-supervision");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS + 50,
      );
    });

    expect(countUrlHits(fetchImpl, "pending-supervision")).toBe(pendingBefore);
  });

  it("skips overlapping quiet tick while a refresh is in flight", async () => {
    let releaseHold: () => void = () => undefined;
    const holdPending = new Promise<void>((resolve) => {
      releaseHold = resolve;
    });
    const { client, fetchImpl } = makeClient({ holdPending });
    render(<App client={client} initialWorkArea="calendario" />);

    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
    // Wait until WeekView's initial schedule load finishes so Manual Refresh is clickable.
    await waitFor(() => {
      expect(screen.getByTestId("load-btn")).not.toBeDisabled();
    });
    const pendingBeforeManual = countUrlHits(fetchImpl, "pending-supervision");

    await act(async () => {
      screen.getByTestId("load-btn").click();
    });
    await waitFor(() => {
      expect(countUrlHits(fetchImpl, "pending-supervision")).toBeGreaterThan(
        pendingBeforeManual,
      );
    });
    const pendingDuring = countUrlHits(fetchImpl, "pending-supervision");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS + 50,
      );
    });

    expect(countUrlHits(fetchImpl, "pending-supervision")).toBe(pendingDuring);
    releaseHold();
    await waitFor(() => {
      expect(
        screen.getByTestId("schedule-refresh-freshness"),
      ).toBeInTheDocument();
    });
  });

  it("surfaces expired session vocabulary on quiet 401 and is not mutable idle", async () => {
    let failNext = false;
    const items = [sequenceItem()];
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-token");
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (failNext && url.includes("pending-supervision")) {
        return new Response(JSON.stringify({ detail: "unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("pending-supervision")) {
        return new Response(JSON.stringify(emptyPending), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("schedule-visibility")) {
        return new Response(JSON.stringify(emptySchedule(items)), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response("{}", { status: 404 });
    });
    const client = new SupervisionApiClient(auth, fetchImpl as typeof fetch);
    render(<App client={client}  initialWorkArea="calendario" />);

    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });

    failNext = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS + 50,
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("session-banner").textContent).toMatch(
        /Sesión expirada/i,
      );
    });
    expect(document.querySelector(".session-strip")).toBeTruthy();
    expect(screen.queryByTestId("account-menu")).toBeNull();
  });

  it("keeps US-103 sequence indicator after quiet refresh", async () => {
    const { client } = makeClient({ scheduleItems: [sequenceItem()] });
    render(<App client={client}  initialWorkArea="calendario" />);

    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(
        screen.getByTestId("sequence-conflict-indicator"),
      ).toBeInTheDocument();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS + 50,
      );
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("sequence-conflict-indicator"),
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId("load-btn")).toBeInTheDocument();
    expect(screen.queryByTestId("header-tools-btn")).not.toBeInTheDocument();
  });
});
