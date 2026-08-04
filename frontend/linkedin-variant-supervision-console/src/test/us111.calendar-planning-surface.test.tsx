import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { SupervisionApiClient } from "../api/client";
import { MemoryBearerAuthProvider } from "../api/auth";
import {
  itemsForSelectedDay,
  selectedDayAgendaEmptyKind,
} from "../models/selectedDayAgenda";
import { scheduleChannelLabel } from "../models/operatorLabels";
import { localDayKey } from "../models/dateHelpers";
import {
  applyFilters,
  defaultFilters,
  normalizeScheduleItem,
  type ScheduleItem,
} from "../models/supervision";
import type {
  PendingSupervisionResponse,
  ScheduleVisibilityResponse,
} from "../api/types";

const pendingPayload: PendingSupervisionResponse = {
  status: "ok",
  observed_at_utc: "2026-07-18T12:00:00Z",
  read_only: false,
  linkedin_publication_enabled: true,
  variants: [
    {
      campaign_id: "camp-1",
      variant_id: "engineering-leadership",
      audience: "eng",
      scheduled_at_utc: "2026-07-20T15:00:00Z",
      publish_state: "pending",
      calendar_item_id: "cal-1",
      calendar_title: "Post",
      calendar_due_at_utc: "2026-07-20T15:00:00Z",
      calendar_status: "planned",
      operator_supervision_last_action: null,
      auto_queue_eligible: true,
      operator_supervision_reason: null,
      draft_content: "Hello draft",
    },
  ],
  issues: [],
  integration_failures: [],
};

const schedulePayload: ScheduleVisibilityResponse = {
  status: "ok",
  observed_at_utc: "2026-07-18T12:00:00Z",
  read_only: false,
  year: 2026,
  month: 7,
  from_utc: "2026-07-01T00:00:00Z",
  to_utc: "2026-07-31T23:59:59Z",
  linkedin_publication_enabled: true,
  items: [
    {
      item_id: "blog:blog-1",
      channel: "blog",
      campaign_id: "camp-1",
      variant_id: null,
      title: "Blog post",
      audience: "exec",
      scheduled_at_utc: "2026-07-20T11:00:00Z",
      publication_state: "completed",
      source_state: "completed",
      blocked: false,
      critical: false,
      linkedin_api_published: false,
      calendar_item_id: "blog-1",
    },
    {
      item_id: "linkedin:camp-1:engineering-leadership",
      channel: "linkedin",
      campaign_id: "camp-1",
      variant_id: "engineering-leadership",
      title: "LI scheduled",
      audience: "eng",
      scheduled_at_utc: "2026-07-20T15:00:00Z",
      publication_state: "pending",
      source_state: "pending",
      blocked: false,
      critical: false,
      linkedin_api_published: false,
      schedule_editable: true,
    },
    {
      item_id: "linkedin:camp-1:waiting",
      channel: "linkedin",
      campaign_id: "camp-1",
      variant_id: "waiting",
      title: "LI waiting",
      audience: "eng",
      scheduled_at_utc: "2026-07-20T18:00:00Z",
      publication_state: "queued",
      source_state: "queued",
      blocked: false,
      critical: false,
      linkedin_api_published: false,
      schedule_editable: true,
    },
    {
      item_id: "linkedin:camp-2:failed",
      channel: "linkedin",
      campaign_id: "camp-2",
      variant_id: "failed-var",
      title: "LI failed",
      audience: "eng",
      scheduled_at_utc: "2026-07-21T15:00:00Z",
      publication_state: "failed",
      source_state: "failed",
      blocked: false,
      critical: true,
      linkedin_api_published: false,
    },
  ],
  issues: [],
};

function createClient(schedule: ScheduleVisibilityResponse = schedulePayload) {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      return new Response(JSON.stringify(pendingPayload), {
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
    return new Response("not found", { status: 404 });
  });
  return new SupervisionApiClient(auth, fetchImpl as typeof fetch);
}

async function openCalendarioMonth(user: ReturnType<typeof userEvent.setup>) {
  render(<App client={createClient()} initialWorkArea="calendario" />);
  await user.click(screen.getByTestId("load-btn"));
  await waitFor(() => {
    expect(screen.getByTestId("week-view")).toBeInTheDocument();
  });
  await user.click(screen.getByTestId("view-month"));
  await waitFor(() => {
    expect(screen.getByTestId("month-calendar-view")).toBeInTheDocument();
  });
  const dayKey = dayKeyForScheduleIso("2026-07-20T15:00:00Z");
  await waitFor(() => {
    expect(screen.getByTestId(`calendar-day-${dayKey}`).textContent).toMatch(
      /LinkedIn|Blog/i,
    );
  });
}

function dayKeyForScheduleIso(iso: string): string {
  return localDayKey(iso) ?? "";
}

describe("US-111 calendar operational planning surface", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("exposes Month and Week under Calendario", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    expect(screen.getByTestId("view-week")).toBeInTheDocument();
    expect(screen.getByTestId("view-month")).toBeInTheDocument();
    await user.click(screen.getByTestId("view-week"));
    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
  });

  it("opens SelectedDayAgenda from Month day select without EventModal", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    const dayKey = dayKeyForScheduleIso("2026-07-20T15:00:00Z");
    await user.click(screen.getByTestId(`calendar-day-${dayKey}`));
    expect(screen.getByTestId("selected-day-agenda")).toBeInTheDocument();
    expect(screen.queryByTestId("event-modal")).toBeNull();
    expect(screen.queryByTestId("month-day-focus")).toBeNull();
    const list = screen.getByTestId("selected-day-agenda-list");
    expect(within(list).getAllByTestId("selected-day-agenda-open-detail").length).toBeGreaterThan(
      0,
    );
  });

  it("opens SelectedDayAgenda from +N more overflow", async () => {
    const user = userEvent.setup();
    const manyItems: ScheduleVisibilityResponse = {
      ...schedulePayload,
      items: [0, 1, 2, 3].map((n) => ({
        item_id: `linkedin:camp-1:v${n}`,
        channel: "linkedin",
        campaign_id: "camp-1",
        variant_id: `v${n}`,
        title: `Extra ${n}`,
        audience: "eng",
        scheduled_at_utc: `2026-07-20T1${n}:30:00Z`,
        publication_state: "pending",
        source_state: "pending",
        blocked: false,
        critical: false,
        linkedin_api_published: false,
        schedule_editable: true,
      })),
    };
    render(<App client={createClient(manyItems)} initialWorkArea="calendario" />);
    await user.click(screen.getByTestId("load-btn"));
    await waitFor(() => expect(screen.getByTestId("week-view")).toBeInTheDocument());
    await user.click(screen.getByTestId("view-month"));
    await waitFor(() =>
      expect(screen.getByTestId("month-calendar-view")).toBeInTheDocument(),
    );
    await waitFor(() => {
      expect(screen.getByTestId("calendar-day-more")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("calendar-day-more"));
    expect(screen.getByTestId("selected-day-agenda")).toBeInTheDocument();
    expect(screen.queryByTestId("event-modal")).toBeNull();
  });

  it("chip primary opens EventModal; agenda row opens EventModal", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    await user.click(screen.getAllByTestId("schedule-open-month")[0]);
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });
    expect(screen.getByTestId("row-defer")).toBeInTheDocument();
    await user.click(screen.getByTestId("event-modal-close"));
    await waitFor(() => expect(screen.queryByTestId("event-modal")).toBeNull());

    const dayKey = dayKeyForScheduleIso("2026-07-20T15:00:00Z");
    await user.click(screen.getByTestId(`calendar-day-${dayKey}`));
    const openBtns = screen.getAllByTestId("selected-day-agenda-open-detail");
    await user.click(openBtns[0]);
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });
  });

  it("shows channel and Spanish state labels on agenda", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    const dayKey = dayKeyForScheduleIso("2026-07-20T15:00:00Z");
    await user.click(screen.getByTestId(`calendar-day-${dayKey}`));
    const agenda = screen.getByTestId("selected-day-agenda");
    expect(
      within(agenda).getAllByTestId("selected-day-agenda-channel").map((el) => el.textContent),
    ).toEqual(expect.arrayContaining(["LinkedIn"]));
    const states = within(agenda)
      .getAllByTestId("selected-day-agenda-state")
      .map((el) => el.textContent);
    expect(states.some((s) => s === "Programada" || s === "En espera de envío" || s === "Publicada en blog")).toBe(
      true,
    );
  });

  it("shows local time on agenda rows", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    const dayKey = dayKeyForScheduleIso("2026-07-20T15:00:00Z");
    await user.click(screen.getByTestId(`calendar-day-${dayKey}`));
    const times = screen.getAllByTestId("selected-day-agenda-local-time");
    expect(times.length).toBeGreaterThan(0);
    for (const t of times) {
      expect(t.textContent).not.toMatch(/Z$/);
    }
    expect(screen.getByTestId("selected-day-agenda-tz").textContent).toMatch(
      /local/i,
    );
  });

  it("keeps hidden-critical cue when filters hide criticals", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    await user.click(screen.getByTestId("header-filters-btn"));
    await user.click(screen.getByLabelText("Programada"));
    await waitFor(() => {
      expect(screen.getByTestId("hidden-critical-banner")).toBeInTheDocument();
    });
    expect(screen.getByTestId("status-hidden-critical")).toBeInTheDocument();
  });

  it("distinguishes empty day vs filter-hidden agenda", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    await user.click(screen.getByTestId("calendar-day-2026-07-05"));
    expect(screen.getByTestId("selected-day-agenda-empty")).toBeInTheDocument();

    await user.click(screen.getByTestId("header-filters-btn"));
    await user.selectOptions(screen.getByTestId("filter-channel"), "blog");
    await user.click(screen.getByTestId("filters-modal-close"));
    const failedDay = dayKeyForScheduleIso("2026-07-21T15:00:00Z");
    await user.click(screen.getByTestId(`calendar-day-${failedDay}`));
    expect(
      screen.getByTestId("selected-day-agenda-filter-hidden"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("selected-day-agenda-clear-filters"),
    ).toBeInTheDocument();
  });

  it("reschedule dry-run path remains reachable from EventModal", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    const linkedInChip = screen
      .getAllByTestId("schedule-open-month")
      .find((btn) => btn.textContent?.includes("LinkedIn") && btn.textContent?.includes("Programada"));
    expect(linkedInChip).toBeTruthy();
    await user.click(linkedInChip!);
    await waitFor(() => expect(screen.getByTestId("event-modal")).toBeInTheDocument());
    await user.click(screen.getByTestId("row-defer"));
    await waitFor(() =>
      expect(screen.getByTestId("schedule-editor-panel")).toBeInTheDocument(),
    );
    expect(screen.getByTestId("schedule-dry-run")).toBeChecked();
  });

  it("does not require drag-and-drop controls", async () => {
    const user = userEvent.setup();
    await openCalendarioMonth(user);
    expect(screen.queryByTestId("calendar-dnd")).toBeNull();
    expect(document.querySelector("[draggable=true]")).toBeNull();
  });

  it("helpers order day items and classify empty kinds", () => {
    const items = schedulePayload.items.map((raw) =>
      normalizeScheduleItem(raw),
    ) as ScheduleItem[];
    const dayKey = localDayKey("2026-07-20T15:00:00Z")!;
    const day = itemsForSelectedDay(items, dayKey);
    expect(day.length).toBeGreaterThan(0);
    expect(day.map((i) => i.scheduledAtUtc)).toEqual(
      [...day.map((i) => i.scheduledAtUtc)].sort(),
    );
    expect(scheduleChannelLabel("blog")).toBe("Blog");
    expect(scheduleChannelLabel("linkedin")).toBe("LinkedIn");

    const filtered = applyFilters(items, {
      ...defaultFilters(),
      channel: "blog",
    });
    const failedDay = localDayKey("2026-07-21T15:00:00Z")!;
    expect(selectedDayAgendaEmptyKind(filtered, items, failedDay)).toBe(
      "filter_hidden",
    );
    expect(selectedDayAgendaEmptyKind(filtered, items, "2026-07-05")).toBe(
      "truly_empty",
    );
  });
});
