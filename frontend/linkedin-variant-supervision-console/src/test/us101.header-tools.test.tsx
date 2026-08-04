/**
 * US-101 — Collapse secondary header actions into Tools menu.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import { clickHeaderSecondary } from "./headerTools";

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

describe("US-101 secondary header actions in Tools menu", () => {
  it("keeps primary affordances visible without opening Tools", async () => {
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client}  initialWorkArea="calendario" />);

    expect(screen.getByTestId("affordance-nav")).toBeInTheDocument();
    expect(screen.getByTestId("header-filters-btn")).toBeInTheDocument();
    expect(screen.getByTestId("load-btn")).toBeInTheDocument();
    expect(screen.getByTestId("shell-dry-run-default")).toBeInTheDocument();
    expect(screen.getByTestId("header-tools-btn")).toBeInTheDocument();
    expect(screen.getByTestId("account-menu")).toBeInTheDocument();
    expect(document.querySelector(".session-strip")).toBeNull();

    // Secondary peers are not permanent header buttons.
    expect(screen.queryByTestId("header-gap-settings-btn")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("header-content-backlog-btn"),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("header-flow-b-drafts-btn")).not.toBeInTheDocument();
  });

  it("opens Gap settings from Tools; Drafts IA and Backlog from primary nav", async () => {
    const user = userEvent.setup();
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client}  initialWorkArea="calendario" />);

    await waitFor(() => {
      expect(screen.getByTestId("enablement-chip")).toBeInTheDocument();
    });
    const chip = screen.getByTestId("enablement-chip");
    expect(chip).toHaveTextContent(/^Guard on$/);
    expect(chip.textContent).not.toMatch(/console supervises only/i);

    await clickHeaderSecondary(user, "header-gap-settings-btn");
    expect(await screen.findByTestId("gap-settings-modal")).toBeInTheDocument();
    await user.click(screen.getByTestId("gap-settings-modal-close"));

    await clickHeaderSecondary(user, "header-content-backlog-btn");
    expect(await screen.findByTestId("content-backlog-modal")).toBeInTheDocument();
    await user.click(screen.getByTestId("content-backlog-modal-close"));

    await clickHeaderSecondary(user, "header-flow-b-drafts-btn");
    expect(await screen.findByTestId("flow-b-drafts-modal")).toBeInTheDocument();
    await user.click(screen.getByTestId("flow-b-drafts-close"));
  });

  it("shows enablement detail inside Tools and keeps env badge without educational strip", async () => {
    const user = userEvent.setup();
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client} deploymentEnvironment="uat"  initialWorkArea="calendario" />);

    expect(screen.getByTestId("deployment-environment-badge")).toHaveTextContent(
      "UAT",
    );
    expect(document.querySelector(".session-strip")).toBeNull();
    expect(screen.getByTestId("account-menu")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("enablement-chip")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("header-tools-btn"));
    const panel = screen.getByTestId("tools-menu-panel");
    expect(within(panel).getByTestId("tools-enablement-detail")).toHaveTextContent(
      /Publish guard on/i,
    );
    expect(within(panel).getByTestId("header-gap-settings-btn")).toBeInTheDocument();
  });
});
