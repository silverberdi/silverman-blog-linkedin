/**
 * US-102 — Responsive operational metrics for mobile (~375px).
 */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";

const __dirname = dirname(fileURLToPath(import.meta.url));

function createMobileMetricsClient() {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const pending = {
    status: "ok",
    observed_at_utc: "2026-07-18T12:00:00Z",
    read_only: false,
    linkedin_publication_enabled: false,
    variants: [
      {
        campaign_id: "us102-campaign",
        variant_id: "scheduled-card",
        audience: "founders",
        scheduled_at_utc: "2026-07-20T15:00:00Z",
        publish_state: "pending",
        calendar_item_id: "cal-us102-1",
        calendar_title: "Scheduled variant for mobile metrics",
        calendar_due_at_utc: "2026-07-20T15:00:00Z",
        calendar_status: "planned",
        operator_supervision_last_action: null,
        auto_queue_eligible: true,
        operator_supervision_reason: null,
        draft_content: "Draft body",
      },
    ],
    issues: [],
    integration_failures: [],
  };
  const schedule = {
    status: "ok",
    observed_at_utc: "2026-07-18T12:00:00Z",
    read_only: false,
    year: 2026,
    month: 7,
    from_utc: "2026-07-01T00:00:00Z",
    to_utc: "2026-07-31T23:59:59Z",
    linkedin_publication_enabled: false,
    items: [
      {
        item_id: "linkedin:us102-campaign:scheduled-card",
        channel: "linkedin",
        campaign_id: "us102-campaign",
        variant_id: "scheduled-card",
        title: "Scheduled variant for mobile metrics",
        audience: "founders",
        scheduled_at_utc: "2026-07-20T15:00:00Z",
        publication_state: "pending",
        source_state: "pending",
        blocked: false,
        critical: false,
        linkedin_api_published: false,
        schedule_editable: true,
      },
      {
        item_id: "linkedin:us102-campaign:blocked-card",
        channel: "linkedin",
        campaign_id: "us102-campaign",
        variant_id: "blocked-card",
        title: "Blocked item needs focus",
        audience: "founders",
        scheduled_at_utc: "2026-07-21T15:00:00Z",
        publication_state: "blocked",
        source_state: "pending",
        blocked: true,
        critical: false,
        linkedin_api_published: false,
        schedule_editable: true,
      },
    ],
    issues: [],
  };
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
    return new Response("not found", { status: 404 });
  });
  return new SupervisionApiClient(auth, fetchImpl as typeof fetch);
}

describe("US-102 responsive operational metrics for mobile", () => {
  it("CSS densifies narrow-viewport count strip and drops ≤520px 1fr gauntlet", () => {
    const css = readFileSync(
      resolve(__dirname, "../styles/console.css"),
      "utf-8",
    );

    // Desktop wide strip MAY remain.
    expect(css).toMatch(
      /\.count-strip\s*\{[^}]*grid-template-columns:\s*repeat\(7,/s,
    );

    // Narrow band uses horizontal compact strip, not stacked tall cards.
    expect(css).toMatch(/US-102:\s*denser compact metrics strip/);
    expect(css).toMatch(
      /@media\s*\(max-width:\s*860px\)[\s\S]*?\.count-strip\s*\{[^}]*overflow-x:\s*auto/s,
    );
    expect(css).toMatch(
      /@media\s*\(max-width:\s*860px\)[\s\S]*?\.count-chip\s*\{[^}]*min-height:\s*2\.75rem/s,
    );

    // ≤520px must not force count-strip to single-column 1fr.
    const narrow520 = css.match(
      /@media\s*\(max-width:\s*520px\)\s*\{([\s\S]*?)(?=\n@media|\n*$)/,
    );
    expect(narrow520).not.toBeNull();
    const block520 = narrow520![1];
    expect(block520).toMatch(/do NOT cascade \.count-strip/);
    expect(block520).not.toMatch(
      /\.count-strip\s*,\s*\.row-actions-cell[\s\S]*grid-template-columns:\s*1fr/,
    );
    expect(block520).toMatch(
      /\.count-strip\s*\{[^}]*overflow-x:\s*auto/s,
    );
  });

  it("~375px: compact metrics stay above Week; focus works; honesty labels intact", async () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 375,
    });

    const user = userEvent.setup();
    render(<App client={createMobileMetricsClient()}  initialWorkArea="calendario" />);

    // US-100 / US-101 chrome preserved on authenticated shell.
    expect(screen.getByTestId("account-menu")).toBeInTheDocument();
    expect(screen.getByTestId("header-tools-btn")).toBeInTheDocument();
    expect(document.querySelector(".session-strip")).toBeNull();

    await user.click(screen.getByTestId("load-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("count-strip")).toBeInTheDocument();
    });

    const strip = screen.getByTestId("count-strip");
    expect(strip.querySelectorAll(".count-chip")).toHaveLength(7);
    expect(strip).toHaveAttribute("data-testid", "count-strip");

    // Week is present after load — not buried behind a seven tall-card stack contract.
    expect(screen.getByTestId("week-view")).toBeInTheDocument();
    expect(screen.getByTestId("week-columns")).toBeInTheDocument();
    expect(screen.queryByTestId("list-view")).toBeNull();

    // US-083 honesty: Scheduled ≠ Publicada en LinkedIn; Live recently ≠ blog Published.
    expect(screen.getByTestId("count-pending")).toHaveTextContent("Programada");
    expect(screen.getByTestId("count-pending").getAttribute("title") ?? "").toMatch(
      /not live on LinkedIn/i,
    );
    expect(screen.getByTestId("count-recentlyPublished")).toHaveTextContent(
      "Publicada reciente",
    );
    expect(
      screen.getByTestId("count-recentlyPublished").getAttribute("title") ?? "",
    ).toMatch(/Publicada en blog|flow_a_complete/i);

    // Metric focus still works without Filters modal / List view.
    await waitFor(() => {
      expect(screen.getByTestId("count-blocked")).toHaveAttribute(
        "data-count",
        "1",
      );
    });
    await user.click(screen.getByTestId("count-blocked"));
    expect(screen.queryByTestId("filters-modal")).toBeNull();
    expect(screen.getByTestId("filters-active-badge")).toBeInTheDocument();
    expect(screen.getByTestId("week-view")).toBeInTheDocument();
    expect(screen.queryByTestId("list-view")).toBeNull();

    await user.click(screen.getByTestId("header-filters-btn"));
    expect(screen.getByTestId("filter-blocked")).toBeChecked();
  });
});
