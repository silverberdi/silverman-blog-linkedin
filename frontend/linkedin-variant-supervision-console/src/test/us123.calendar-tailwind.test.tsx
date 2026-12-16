import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";

function calendarClient() {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          observed_at_utc: "2026-08-13T15:00:00Z",
          read_only: false,
          linkedin_publication_enabled: true,
          variants: [],
          issues: [],
          integration_failures: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("schedule-visibility")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          observed_at_utc: "2026-08-13T15:00:00Z",
          read_only: false,
          year: 2026,
          month: 8,
          from_utc: "2026-08-01T00:00:00Z",
          to_utc: "2026-08-31T23:59:59Z",
          linkedin_publication_enabled: true,
          items: [
            {
              item_id: "linkedin:camp-1:architects",
              channel: "linkedin",
              campaign_id: "camp-1",
              variant_id: "architects",
              title: "software architects",
              scheduled_at_utc: "2026-08-18T14:00:00Z",
              publication_state: "scheduled",
              source_state: "scheduled",
              blocked: false,
              critical: false,
              linkedin_api_published: false,
              schedule_editable: true,
            },
          ],
          issues: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ status: "ok", drafts: [], gaps: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  return new SupervisionApiClient(auth, fetchMock as typeof fetch, "http://worker.test");
}

describe("US-123 Calendar Tailwind control surface", () => {
  it("uses compact icon navigation and Spanish Month calendar copy", async () => {
    const user = userEvent.setup();
    render(
      <App
        client={calendarClient()}
        deploymentEnvironment="prod"
        initialSessionState="authenticated"
        initialWorkArea="calendario"
      />,
    );

    await waitFor(() => expect(screen.getByTestId("week-view")).toBeInTheDocument());
    expect(screen.getByTestId("fullcalendar-standard-surface")).toHaveAttribute(
      "data-calendar-engine",
      "fullcalendar-standard-mit",
    );
    expect(screen.getByTestId("week-columns").querySelector(".fc")).not.toBeNull();

    await user.click(screen.getByTestId("view-month"));
    await waitFor(() =>
      expect(screen.getByTestId("month-calendar-view")).toBeInTheDocument(),
    );

    expect(screen.getByTestId("calendar-prev")).toHaveAccessibleName("Mes anterior");
    expect(screen.getByTestId("calendar-grid").querySelector(".fc-dayGridMonth-view")).not.toBeNull();

    const visibleCalendarText = screen.getByTestId("month-calendar-view").textContent ?? "";
    expect(visibleCalendarText).not.toMatch(/No items|Full|Over capacity|today/);
    expect(visibleCalendarText).toMatch(/Sin ítems|LinkedIn/);

  });
});
