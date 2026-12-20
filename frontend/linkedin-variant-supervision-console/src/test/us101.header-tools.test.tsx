/**
 * US-101 — Collapse secondary header actions into Tools menu.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";

const emptyPending = {
  status: "ok",
  observed_at_utc: "2026-07-18T12:00:00Z",
  read_only: false,
  linkedin_publication_enabled: true,
  variants: [],
  issues: [],
  integration_failures: [],
};

const emptySchedule = {
  status: "ok",
  observed_at_utc: "2026-07-18T12:00:00Z",
  read_only: false,
  year: 2026,
  month: 7,
  from_utc: "2026-07-01T00:00:00Z",
  to_utc: "2026-07-31T23:59:59Z",
  linkedin_publication_enabled: true,
  items: [],
};

function okFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      return new Response(JSON.stringify(emptyPending), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("schedule-visibility")) {
      return new Response(JSON.stringify(emptySchedule), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/flow-b/gap-operator-settings")) {
      return new Response(
        JSON.stringify({
          settings_id: "default",
          source: "defaults",
          updated_at_utc: null,
          row_version: null,
          operator_timezone: "America/Chicago",
          gap_trigger_enabled: false,
          gap_scan_mode: "next_week",
          weekly_run_local_day: "friday",
          weekly_run_local_time: "15:00",
          min_lead_days: 5,
          gap_posts_threshold: 0,
          max_drafts_per_weekly_run: 2,
          density_max_per_local_day: 2,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("/editorial/content-backlog")) {
      return new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/flow-b/pending-drafts")) {
      return new Response(JSON.stringify({ drafts: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("not found", { status: 404 });
  });
}

describe("US-101 operational controls have an explicit home", () => {
  it("keeps the global header limited to account and moves calendar controls beside the calendar", async () => {
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client}  initialWorkArea="calendario" />);

    expect(screen.getByTestId("affordance-nav")).toBeInTheDocument();
    expect(screen.getByTestId("load-btn")).toBeInTheDocument();
    expect(screen.getByTestId("header-filters-btn")).toBeInTheDocument();
    expect(screen.getByTestId("account-menu")).toBeInTheDocument();
    expect(screen.queryByTestId("shell-dry-run-default")).not.toBeInTheDocument();
    expect(screen.queryByTestId("header-tools-btn")).not.toBeInTheDocument();
    expect(document.querySelector(".session-strip")).toBeNull();

    expect(screen.queryByTestId("header-gap-settings-btn")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("header-content-backlog-btn"),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("header-flow-b-drafts-btn")).not.toBeInTheDocument();
  });

  it("opens operational settings from Sistema; Drafts IA and Backlog remain primary destinations", async () => {
    const user = userEvent.setup();
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client}  initialWorkArea="calendario" />);

    await user.click(screen.getByTestId("nav-sistema"));
    expect(await screen.findByTestId("operation-settings-panel")).toBeInTheDocument();
    expect(screen.getByTestId("shell-dry-run-default")).toBeInTheDocument();
    await user.click(screen.getByTestId("header-gap-settings-btn"));
    expect(await screen.findByTestId("gap-settings-modal")).toBeInTheDocument();
    await user.click(screen.getByTestId("gap-settings-modal-close"));

    await user.click(screen.getByTestId("nav-backlog"));
    expect(await screen.findByTestId("work-area-backlog")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-calendario"));

    await user.click(screen.getByTestId("nav-drafts-ia"));
    expect(await screen.findByTestId("work-area-drafts-ia")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-calendario"));
  });

  it("keeps the environment badge and does not render a generic tools overflow", async () => {
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client} deploymentEnvironment="uat"  initialWorkArea="calendario" />);

    expect(screen.getByTestId("deployment-environment-badge")).toHaveTextContent(
      "UAT",
    );
    expect(document.querySelector(".session-strip")).toBeNull();
    expect(screen.getByTestId("account-menu")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByTestId("account-menu")).toBeInTheDocument());
    expect(screen.queryByTestId("tools-menu-panel")).not.toBeInTheDocument();
    expect(screen.queryByTestId("header-tools-btn")).not.toBeInTheDocument();
  });
});
