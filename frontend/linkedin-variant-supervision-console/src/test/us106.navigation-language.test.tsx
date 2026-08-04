/**
 * US-106 — Reframe navigation and operator language.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import {
  PUBLICATION_STATE_LABEL,
  publicationStateLabel,
} from "../models/supervision";
import { WORK_AREAS, WORK_AREA_LABEL } from "../models/workArea";

const emptyPending = {
  status: "ok",
  observed_at_utc: "2026-07-18T12:00:00Z",
  read_only: false,
  linkedin_publication_enabled: false,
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
  linkedin_publication_enabled: false,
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
    if (url.includes("pending-approval-drafts") || url.includes("pending-drafts")) {
      return new Response(JSON.stringify({ drafts: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("content-backlog")) {
      return new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/linkedin/oauth/status")) {
      return new Response(
        JSON.stringify({
          status: "completed",
          token_store_configured: true,
          token_present: true,
          access_token_expires_at: "2099-01-01T00:00:00Z",
          refresh_token_present: true,
          refresh_expires_at: "2099-06-01T00:00:00Z",
          scopes: "openid profile w_member_social",
          member_urn: "urn:li:person:test",
          publication_enabled: false,
          errors: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("/linkedin/oauth/authorize")) {
      return new Response(
        JSON.stringify({ authorization_url: "https://www.linkedin.com/oauth/v2/authorization?test=1" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response("not found", { status: 404 });
  });
}

function renderAuthed() {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
  return render(<App client={client} />);
}

describe("US-106 navigation and operator language", () => {
  it("exposes seven primary navigation destinations", () => {
    renderAuthed();
    const nav = screen.getByTestId("primary-nav");
    for (const area of WORK_AREAS) {
      expect(
        within(nav).getByTestId(`nav-${area}`),
      ).toHaveTextContent(WORK_AREA_LABEL[area]);
    }
  });

  it("keeps Week and Month reachable under Calendario", async () => {
    const user = userEvent.setup();
    renderAuthed();
    await user.click(screen.getByTestId("nav-calendario"));
    expect(screen.getByTestId("affordance-content")).toBeInTheDocument();
    expect(screen.getByTestId("view-week")).toBeInTheDocument();
    expect(screen.getByTestId("view-month")).toBeInTheDocument();
    await user.click(screen.getByTestId("view-month"));
    expect(screen.getByTestId("month-calendar-view")).toBeInTheDocument();
  });

  it("keeps LinkedIn control surface reachable from LinkedIn nav", async () => {
    const user = userEvent.setup();
    renderAuthed();
    await user.click(screen.getByTestId("nav-linkedin"));
    expect(screen.getByTestId("work-area-title")).toHaveTextContent("LinkedIn");
    expect(screen.getByTestId("affordance-content")).toBeInTheDocument();
    expect(screen.getByTestId("view-week")).toBeInTheDocument();
  });

  it("opens Drafts IA and Backlog from first-class nav without Tools", async () => {
    const user = userEvent.setup();
    renderAuthed();

    await user.click(screen.getByTestId("nav-drafts-ia"));
    expect(await screen.findByTestId("flow-b-drafts-modal")).toBeInTheDocument();
    expect(screen.getByTestId("work-area-drafts-ia")).toBeInTheDocument();
    expect(screen.queryByTestId("tools-menu-panel")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("nav-backlog"));
    expect(await screen.findByTestId("content-backlog-modal")).toBeInTheDocument();
    expect(screen.getByTestId("work-area-backlog")).toBeInTheDocument();
  });

  it("keeps Inicio Action Inbox, Artículos administration, and Sistema LinkedIn Health", async () => {
    const user = userEvent.setup();
    renderAuthed();
    expect(screen.getByTestId("work-area-inicio")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-articulos"));
    expect(screen.getByTestId("work-area-articulos")).toBeInTheDocument();
    expect(screen.getByTestId("articulos-list")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-sistema"));
    expect(screen.getByTestId("work-area-sistema")).toBeInTheDocument();
    expect(await screen.findByTestId("linkedin-health-panel")).toBeInTheDocument();
  });

  it("bans Campaign as a primary visible label on chrome surfaces", async () => {
    const user = userEvent.setup();
    renderAuthed();
    const nav = screen.getByTestId("primary-nav");
    expect(nav.textContent).not.toMatch(/Campaign/i);
    expect(screen.getByTestId("app-shell").querySelector("h1")?.textContent).not.toMatch(
      /Campaign/i,
    );
    await user.click(screen.getByTestId("nav-calendario"));
    await user.click(screen.getByTestId("header-filters-btn"));
    const filters = await screen.findByTestId("filters");
    expect(filters.textContent).not.toMatch(/Campaign/i);
    expect(filters.textContent).toMatch(/Artículo/);
  });

  it("uses Spanish primary publication labels", () => {
    expect(publicationStateLabel("pending")).toBe("Programada");
    expect(publicationStateLabel("queued")).toBe("En espera de envío");
    expect(publicationStateLabel("published")).toBe("Publicada en LinkedIn");
    expect(publicationStateLabel("completed")).toBe("Publicada en blog");
    expect(PUBLICATION_STATE_LABEL.failed).toBe("Fallida");
    expect(PUBLICATION_STATE_LABEL.cancelled).toBe("Cancelada");
    expect(PUBLICATION_STATE_LABEL.blocked).toBe("Bloqueada");
  });

  it("keeps action-required session strip separate from content states", () => {
    const auth = new MemoryBearerAuthProvider();
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client} initialSessionState="expired" />);
    expect(screen.getByTestId("affordance-session")).toBeInTheDocument();
    expect(screen.getByTestId("session-banner")).toBeInTheDocument();
    expect(screen.getByTestId("session-banner").textContent).not.toMatch(
      /Cancelada|Fallida|Procesamiento detenido/,
    );
  });

  it("shows mobile nav toggle without removing session strip when expired", () => {
    const auth = new MemoryBearerAuthProvider();
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client} initialSessionState="expired" />);
    expect(screen.getByTestId("primary-nav-toggle")).toBeInTheDocument();
    expect(screen.getByTestId("affordance-session")).toBeInTheDocument();
  });
});
