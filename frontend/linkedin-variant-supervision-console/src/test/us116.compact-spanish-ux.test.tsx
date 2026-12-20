/**
 * US-116 — compact Spanish-first operator UX.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";

function fetchForShell() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          observed_at_utc: "2026-08-12T15:00:00Z",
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
          observed_at_utc: "2026-08-12T15:00:00Z",
          read_only: false,
          year: 2026,
          month: 8,
          from_utc: "2026-08-01T00:00:00Z",
          to_utc: "2026-08-31T23:59:59Z",
          linkedin_publication_enabled: true,
          items: [
            {
              item_id: "linkedin:camp-us116:technical-architect",
              channel: "linkedin",
              campaign_id: "camp-us116",
              variant_id: "technical-architect",
              title: "Publicación con bloqueo",
              audience: null,
              scheduled_at_utc: "2026-08-12T14:00:00Z",
              publication_state: "failed",
              source_state: "failed",
              blocked: false,
              critical: true,
              linkedin_api_published: false,
              calendar_item_id: null,
              schedule_editable: false,
              schedule_edit_block_reason: "failed",
              cadence_conflict: false,
              sequence_conflict: false,
              failed_recovery: null,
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
}

function renderAuthenticatedConsole() {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(
    auth,
    fetchForShell() as typeof fetch,
    "http://worker.test",
  );
  return render(
    <App
      client={client}
      initialSessionState="authenticated"
      initialWorkArea="inicio"
      deploymentEnvironment="prod"
    />,
  );
}

describe("US-116 compact Spanish operator UX", () => {
  it("uses Spanish primary shell controls instead of mixed English chrome", async () => {
    renderAuthenticatedConsole();

    expect(await screen.findByRole("heading", { name: /Consola Silverman/i }))
      .toBeInTheDocument();
    expect(screen.getByTestId("load-btn")).toHaveTextContent("Actualizar");
    expect(screen.getByTestId("header-tools-btn")).toHaveTextContent(
      "Herramientas",
    );
    expect(screen.getByTestId("shell-dry-run-default")).toBeChecked();
    expect(screen.getByText("Vista previa")).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("nav-calendario"));
    expect(screen.getByTestId("view-week")).toHaveTextContent("Semana");
    expect(screen.getByTestId("view-month")).toHaveTextContent("Mes");
    expect(screen.getByTestId("header-filters-btn")).toHaveTextContent(
      "Filtros",
    );

    const shell = screen.getByTestId("app-shell");
    expect(shell).not.toHaveTextContent(/\bRefresh\b/);
    expect(shell).not.toHaveTextContent(/\bTools\b/);
    expect(shell).not.toHaveTextContent(/\bDry-run\b/);
    expect(shell).not.toHaveTextContent(/\bCommit\b/);
  });

  it("keeps Inicio concise and exposes longer reasoning through detail", async () => {
    const user = userEvent.setup();
    renderAuthenticatedConsole();

    const topPriority = await screen.findByTestId("inicio-top-priority");
    expect(topPriority).toHaveTextContent(/Qué pasó/i);
    expect(topPriority).toHaveTextContent(/Qué hacer ahora/i);
    expect(topPriority).toHaveTextContent(/Ver detalle/i);

    const detail = within(topPriority).getByText("Ver detalle");
    expect(topPriority.querySelector("details")?.open).toBe(false);
    await user.click(detail);
    await waitFor(() => {
      expect(topPriority.querySelector("details")?.open).toBe(true);
    });
    expect(topPriority).toHaveTextContent(/Por qué importa/i);
  });

  it("renders action inbox rows without repeated long prose", async () => {
    renderAuthenticatedConsole();

    const list = await screen.findByTestId("action-inbox-list");
    const row = within(list).getByRole("button", {
      name: /Publicación con bloqueo/i,
    });
    expect(row).toHaveTextContent(/Siguiente:/i);
    expect(row).not.toHaveTextContent(/Qué pasó:/i);
  });
});
