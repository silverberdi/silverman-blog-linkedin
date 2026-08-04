/**
 * US-103 — sequence / due-but-not-sent visual warning (implementation evidence).
 * Does NOT mark Story accepted — Visual DoD + operator walkthrough remain gated.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { SupervisionApiClient } from "../api/client";
import { MemoryBearerAuthProvider } from "../api/auth";
import type {
  PendingSupervisionResponse,
  ScheduleVisibilityItemDto,
  ScheduleVisibilityResponse,
} from "../api/types";
import {
  buildLocalWeekDayKeys,
  currentLocalWeek,
} from "../models/dateHelpers";
import { normalizeScheduleItem } from "../models/supervision";

function weekAnchoredIso(daysFromMonday: number, hourUtc = 15): string {
  const now = new Date();
  const day = now.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  monday.setUTCDate(monday.getUTCDate() + mondayOffset + daysFromMonday);
  monday.setUTCHours(hourUtc, 0, 0, 0);
  return monday.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function baseItem(
  overrides: Partial<ScheduleVisibilityItemDto> = {},
): ScheduleVisibilityItemDto {
  return {
    item_id: "linkedin:camp-1:v1",
    channel: "linkedin",
    campaign_id: "camp-1",
    variant_id: "v1",
    title: "Sequence-blocked scheduled",
    audience: "eng",
    scheduled_at_utc: weekAnchoredIso(1),
    publication_state: "pending",
    source_state: "pending",
    blocked: false,
    critical: false,
    linkedin_api_published: false,
    schedule_editable: true,
    cadence_conflict: false,
    cadence_conflict_code: null,
    cadence_earliest_feasible_at_utc: null,
    sequence_conflict: false,
    sequence_conflict_code: null,
    sequence_blocking_variant_id: null,
    sequence_block_reason: null,
    ...overrides,
  };
}

function makeClient(scheduleItems: ScheduleVisibilityItemDto[]) {
  const pending: PendingSupervisionResponse = {
    status: "ok",
    observed_at_utc: "2026-07-18T12:00:00Z",
    read_only: false,
    linkedin_publication_enabled: true,
    variants: scheduleItems
      .filter((i) => i.source_state === "pending")
      .map((i) => ({
        campaign_id: i.campaign_id!,
        variant_id: i.variant_id!,
        audience: i.audience,
        scheduled_at_utc: i.scheduled_at_utc,
        publish_state: "pending",
        calendar_item_id: i.calendar_item_id ?? null,
        calendar_title: i.title,
        calendar_due_at_utc: i.scheduled_at_utc,
        calendar_status: "planned",
        operator_supervision_last_action: null,
        auto_queue_eligible: true,
        operator_supervision_reason: null,
        draft_content: "Draft body",
      })),
    issues: [],
    integration_failures: [],
  };
  const schedule: ScheduleVisibilityResponse = {
    status: "ok",
    observed_at_utc: "2026-07-18T12:00:00Z",
    read_only: true,
    year: new Date().getUTCFullYear(),
    month: new Date().getUTCMonth() + 1,
    from_utc: "2026-07-01T00:00:00Z",
    to_utc: "2026-07-31T23:59:59Z",
    linkedin_publication_enabled: true,
    items: scheduleItems,
    issues: [],
  };
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-token");
  const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      return new Response(JSON.stringify(pending), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("schedule-visibility")) {
      return new Response(JSON.stringify(schedule), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("{}", { status: 404 });
  });
  return new SupervisionApiClient(auth, fetchImpl as typeof fetch);
}

describe("US-103 normalize sequence fields", () => {
  it("maps sequence_conflict fields from schedule-visibility DTO", () => {
    const item = normalizeScheduleItem(
      baseItem({
        sequence_conflict: true,
        sequence_conflict_code: "linkedin_publish_blocked_sequence",
        sequence_blocking_variant_id: "technical-architect",
        sequence_block_reason: "earlier_variant_awaiting_publication",
      }),
    );
    expect(item.sequenceConflict).toBe(true);
    expect(item.sequenceConflictCode).toBe("linkedin_publish_blocked_sequence");
    expect(item.sequenceBlockingVariantId).toBe("technical-architect");
    expect(item.sequenceBlockReason).toBe(
      "earlier_variant_awaiting_publication",
    );
  });

  it("defaults missing sequence fields to false/null", () => {
    const {
      sequence_conflict: _s,
      sequence_conflict_code: _c,
      sequence_blocking_variant_id: _b,
      sequence_block_reason: _r,
      ...rest
    } = baseItem();
    const item = normalizeScheduleItem(rest as ScheduleVisibilityItemDto);
    expect(item.sequenceConflict).toBe(false);
    expect(item.sequenceConflictCode).toBeNull();
    expect(item.sequenceBlockingVariantId).toBeNull();
    expect(item.sequenceBlockReason).toBeNull();
  });
});

describe("US-103 Week / Month / EventModal sequence warning", () => {
  it("Week shows sequence indicator on conflicted Scheduled chip (~1280)", async () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1280,
    });
    const user = userEvent.setup();
    const conflicted = baseItem({
      item_id: "linkedin:camp-1:conflict",
      variant_id: "short-provocative",
      title: "Sequence chip",
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    const clear = baseItem({
      item_id: "linkedin:camp-1:ok",
      variant_id: "ok",
      title: "Clear chip",
      scheduled_at_utc: weekAnchoredIso(2),
      sequence_conflict: false,
    });
    render(<App client={makeClient([conflicted, clear])}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
    const chips = screen.getAllByTestId("week-event-chip");
    const conflictChip = chips.find(
      (el) => el.getAttribute("data-item-id") === conflicted.item_id,
    );
    const clearChip = chips.find(
      (el) => el.getAttribute("data-item-id") === clear.item_id,
    );
    expect(conflictChip).toBeTruthy();
    expect(clearChip).toBeTruthy();
    expect(
      within(conflictChip!).getByTestId("sequence-conflict-indicator"),
    ).toBeInTheDocument();
    expect(within(conflictChip!).getByText("Programada")).toBeInTheDocument();
    expect(
      within(clearChip!).queryByTestId("sequence-conflict-indicator"),
    ).toBeNull();

    await user.click(conflictChip!);
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });
    const banner = screen.getByTestId("event-modal-sequence-conflict");
    expect(banner).toHaveTextContent(/Sequence block/i);
    expect(banner).toHaveTextContent(/campaign sequence/i);
    expect(banner).toHaveTextContent(/not Publicada en LinkedIn|not Live on LinkedIn/i);
    expect(banner.textContent).not.toMatch(
      /is Publicada en LinkedIn|already live on LinkedIn|LinkedIn API published/i,
    );
    expect(screen.getByTestId("event-modal-sequence-next-steps")).toBeInTheDocument();
    expect(screen.getByTestId("event-modal-sequence-blocker")).toHaveTextContent(
      "technical-architect",
    );
  });

  it("Month shows sequence indicator on conflicted item", async () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1280,
    });
    const user = userEvent.setup();
    const conflicted = baseItem({
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    render(<App client={makeClient([conflicted])}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("view-month"));
    await waitFor(() => {
      expect(screen.getByTestId("month-calendar-view")).toBeInTheDocument();
    });
    const openBtn = screen.getByTestId("schedule-open-month");
    expect(
      within(openBtn).getByTestId("sequence-conflict-indicator"),
    ).toBeInTheDocument();
    expect(within(openBtn).getByText("Programada")).toBeInTheDocument();
  });

  it("sequence-clear EventModal has no sequence-block explanation", async () => {
    const user = userEvent.setup();
    const clear = baseItem({
      title: "Clear only",
      sequence_conflict: false,
    });
    render(<App client={makeClient([clear])}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getByTestId("week-event-chip")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("week-event-chip"));
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("event-modal-sequence-conflict")).toBeNull();
    expect(screen.getByTestId("event-modal-status")).toHaveTextContent(
      "Programada",
    );
  });

  it("EventModal uses stable reason when blocking variant unknown", async () => {
    const user = userEvent.setup();
    const conflicted = baseItem({
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: null,
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    render(<App client={makeClient([conflicted])}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getByTestId("week-event-chip")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("week-event-chip"));
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("event-modal-sequence-blocker")).toBeNull();
    expect(screen.getByTestId("event-modal-sequence-reason")).toHaveTextContent(
      "earlier_variant_awaiting_publication",
    );
  });

  it("sequence indicator remains distinct from cadence indicator and Failed", async () => {
    const sequenceOnly = baseItem({
      item_id: "linkedin:camp-1:seq",
      variant_id: "seq",
      title: "Sequence",
      scheduled_at_utc: weekAnchoredIso(1),
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    const cadenceOnly = baseItem({
      item_id: "linkedin:camp-1:cadence",
      variant_id: "cadence",
      title: "Cadence",
      scheduled_at_utc: weekAnchoredIso(1, 16),
      cadence_conflict: true,
      cadence_conflict_code: "linkedin_publish_blocked_cadence",
      cadence_earliest_feasible_at_utc: "2026-07-23T12:00:00Z",
    });
    const both = baseItem({
      item_id: "linkedin:camp-1:both",
      variant_id: "both",
      title: "Both",
      scheduled_at_utc: weekAnchoredIso(2),
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
      cadence_conflict: true,
      cadence_conflict_code: "linkedin_publish_blocked_cadence",
      cadence_earliest_feasible_at_utc: "2026-07-23T12:00:00Z",
    });
    const failed = baseItem({
      item_id: "linkedin:camp-1:failed",
      variant_id: "failed",
      title: "Failed item",
      publication_state: "failed",
      source_state: "failed",
      critical: true,
      scheduled_at_utc: weekAnchoredIso(2, 16),
      schedule_editable: false,
    });
    render(
      <App client={makeClient([sequenceOnly, cadenceOnly, both, failed])}  initialWorkArea="calendario" />,
    );
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(4);
    });
    const chips = screen.getAllByTestId("week-event-chip");
    const seqChip = chips.find(
      (el) => el.getAttribute("data-item-id") === sequenceOnly.item_id,
    )!;
    const cadChip = chips.find(
      (el) => el.getAttribute("data-item-id") === cadenceOnly.item_id,
    )!;
    const bothChip = chips.find(
      (el) => el.getAttribute("data-item-id") === both.item_id,
    )!;
    const failedChip = chips.find(
      (el) => el.getAttribute("data-item-id") === failed.item_id,
    )!;

    expect(
      within(seqChip).getByTestId("sequence-conflict-indicator"),
    ).toBeInTheDocument();
    expect(
      within(seqChip).queryByTestId("cadence-conflict-indicator"),
    ).toBeNull();
    expect(
      within(cadChip).getByTestId("cadence-conflict-indicator"),
    ).toBeInTheDocument();
    expect(
      within(cadChip).queryByTestId("sequence-conflict-indicator"),
    ).toBeNull();
    expect(
      within(bothChip).getByTestId("sequence-conflict-indicator"),
    ).toBeInTheDocument();
    expect(
      within(bothChip).getByTestId("cadence-conflict-indicator"),
    ).toBeInTheDocument();
    expect(seqChip.className).not.toContain("week-event-chip-failed");
    expect(failedChip.className).toContain("week-event-chip-failed");
    expect(
      within(failedChip).queryByTestId("sequence-conflict-indicator"),
    ).toBeNull();
  });

  it("density-full day cue is distinct from sequence-conflict indicator", async () => {
    const items = [0, 1, 2].map((i) =>
      baseItem({
        item_id: `linkedin:camp-1:d${i}`,
        variant_id: `d${i}`,
        title: `Day item ${i}`,
        scheduled_at_utc: weekAnchoredIso(1, 14 + i),
        sequence_conflict: i === 0,
        sequence_conflict_code:
          i === 0 ? "linkedin_publish_blocked_sequence" : null,
        sequence_blocking_variant_id: i === 0 ? "technical-architect" : null,
        sequence_block_reason:
          i === 0 ? "earlier_variant_awaiting_publication" : null,
      }),
    );
    render(<App client={makeClient(items)}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(3);
    });
    const densityFull = screen.queryByTestId("day-density-full");
    const densityOver = screen.queryByTestId("day-density-over");
    expect(densityFull || densityOver).toBeTruthy();
    const indicators = screen.getAllByTestId("sequence-conflict-indicator");
    expect(indicators).toHaveLength(1);
    if (densityFull) {
      expect(densityFull.className).toContain("day-density-full");
      expect(densityFull.className).not.toContain("sequence-conflict");
    }
    expect(indicators[0].className).toContain("sequence-conflict-indicator");
  });

  it("mobile EventModal shows sequence conflict copy (~375)", async () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 375,
    });
    const user = userEvent.setup();
    const conflicted = baseItem({
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    render(<App client={makeClient([conflicted])}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getByTestId("week-event-chip")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("week-event-chip"));
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });
    const banner = screen.getByTestId("event-modal-sequence-conflict");
    expect(banner).toBeVisible();
    expect(banner).toHaveTextContent(/does not bypass sequence/i);
    expect(screen.getByTestId("event-modal-sequence-next-steps")).toBeInTheDocument();
  });
});

describe("US-103 week cursor sanity", () => {
  it("anchors fixtures into the current local week", () => {
    const keys = buildLocalWeekDayKeys(currentLocalWeek().weekStartKey);
    expect(keys.length).toBe(7);
  });
});
