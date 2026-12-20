import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";

function dashboardFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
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
            {
              item_id: "x:camp-1:x-1",
              channel: "x",
              campaign_id: "camp-1",
              variant_id: "x-1",
              title: "software architects",
              scheduled_at_utc: "2026-08-19T14:00:00Z",
              publication_state: "scheduled",
              source_state: "scheduled",
              blocked: false,
              critical: false,
            },
            {
              item_id: "blog:camp-1",
              channel: "blog",
              campaign_id: "camp-1",
              title: "software architects",
              scheduled_at_utc: "2026-08-17T14:00:00Z",
              publication_state: "completed",
              source_state: "completed",
              blocked: false,
              critical: false,
            },
            {
              item_id: "linkedin:camp-2:blocker",
              channel: "linkedin",
              campaign_id: "camp-2",
              variant_id: "blocker",
              title: "blocked publication",
              scheduled_at_utc: "2026-08-13T14:00:00Z",
              publication_state: "blocked",
              source_state: "blocked",
              blocked: true,
              critical: true,
              linkedin_api_published: false,
              schedule_editable: false,
              stable_reason: "due_sequence_cadence",
            },
          ],
          issues: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("derivative-queue")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          count: 1,
          items: [
            {
              queue_id: "queue-dashboard-1",
              article_id: "article-1",
              campaign_id: "camp-1",
              derivative_kind: "linkedin",
              artifact_id: "artifact-1",
              state: "retryable_failed",
              failure_class: "timeout",
              attempts: 1,
              max_attempts: 3,
              next_retry_at_utc: null,
              diagnostics: "provider timed out",
            },
          ],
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

function fixtureDashboardFetch(mode: "healthy" | "empty") {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      return new Response(JSON.stringify({
        status: "ok", observed_at_utc: "2026-08-13T15:00:00Z",
        read_only: false, linkedin_publication_enabled: true, variants: [],
        issues: [], integration_failures: [],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (url.includes("schedule-visibility")) {
      const items = mode === "healthy" ? [{
        item_id: "blog:healthy", channel: "blog", campaign_id: "healthy",
        title: "Healthy editorial item", scheduled_at_utc: "2026-08-18T14:00:00Z",
        publication_state: "completed", source_state: "completed", blocked: false, critical: false,
      }] : [];
      return new Response(JSON.stringify({
        status: "ok", observed_at_utc: "2026-08-13T15:00:00Z", read_only: false,
        year: 2026, month: 8, from_utc: "2026-08-01T00:00:00Z", to_utc: "2026-08-31T23:59:59Z",
        linkedin_publication_enabled: true, items, issues: [],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (url.includes("derivative-queue")) {
      return new Response(JSON.stringify({ status: "ok", count: 0, items: [] }), {
        status: 200, headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ status: "ok", drafts: [], gaps: [] }), {
      status: 200, headers: { "Content-Type": "application/json" },
    });
  });
}

function renderDashboard(fetchImpl = dashboardFetch()) {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(
    auth,
    fetchImpl as typeof fetch,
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

describe("US-120 operational dashboard", () => {
  it("renders dashboard sections for health, coverage, channels, risks, and effectiveness", async () => {
    renderDashboard();

    expect(await screen.findByTestId("work-area-inicio")).toHaveTextContent(
      "Centro de control",
    );
    expect(await screen.findByTestId("inicio-derivative-queue-summary")).toHaveTextContent(
      "1 con fallo",
    );
    expect(screen.getByTestId("inicio-derivative-queue-items")).toHaveTextContent(
      "linkedin · article-1",
    );
    expect(screen.getByText("Publicaciones próximas")).toBeInTheDocument();
    expect(screen.getByText("Prioridad principal")).toBeInTheDocument();
    expect(screen.getByText("Actividad por canal")).toBeInTheDocument();
    expect(screen.getByText("Métricas con evidencia")).toBeInTheDocument();
    expect(screen.getByText("Sin evidencia ≠ cero")).toBeInTheDocument();
  });

  it("uses actionable destinations instead of passive dashboard rows", async () => {
    const user = userEvent.setup();
    renderDashboard();

    const priority = await screen.findByTestId("inicio-top-priority");
    expect(priority).toHaveTextContent("Qué hacer ahora");
    expect(priority).toHaveTextContent("Destino: Calendario / publicación");

    await user.click(within(priority).getByTestId("inicio-open-top-priority"));
    expect(screen.getByTestId("work-area-title")).toHaveTextContent("Calendario");
  });

  it("routes a derivative queue row to Artículos with its exact article id", async () => {
    const user = userEvent.setup();
    renderDashboard();
    await user.click(await screen.findByTestId("inicio-open-derivative-queue-dashboard-1"));
    expect(await screen.findByTestId("work-area-articulos")).toBeInTheDocument();
  });

  it("does not duplicate vague risk CTAs on operational alarms", async () => {
    renderDashboard();

    const riskList = await screen.findByTestId("action-inbox-list");
    expect(riskList).not.toHaveTextContent("Ver operación");
    expect(riskList).toHaveTextContent("Destino:");
    expect(
      within(riskList).getAllByRole("button", { name: /Abrir|Revisar|Mostrar|Corregir/ }),
    ).not.toHaveLength(0);
  });

  it("keeps channel data distinct from effectiveness data", async () => {
    renderDashboard();

    const channels = await screen.findByTestId("inicio-channel-counts");
    expect(channels).toHaveTextContent("LinkedIn pendientes");
    expect(channels).toHaveTextContent("X pendientes");
    expect(channels).toHaveTextContent("Blog publicado");

    const dashboard = screen.getByTestId("work-area-inicio");
    expect(dashboard).toHaveTextContent("Sin evidencia");
    expect(dashboard).toHaveTextContent("La agenda no se usa como desempeño");
  });

  it("renders a healthy dashboard fixture without false risk signals", async () => {
    renderDashboard(fixtureDashboardFetch("healthy"));
    const dashboard = await screen.findByTestId("work-area-inicio");
    expect(dashboard).toHaveTextContent("Nada urgente por ahora");
    expect(dashboard).toHaveTextContent("Sin derivados pendientes.");
    expect(dashboard).toHaveTextContent("Métricas con evidencia");
  });

  it("renders an empty dashboard fixture with useful next-step copy", async () => {
    renderDashboard(fixtureDashboardFetch("empty"));
    const dashboard = await screen.findByTestId("work-area-inicio");
    expect(dashboard).toHaveTextContent("Nada urgente por ahora");
    expect(dashboard).toHaveTextContent("Sin derivados pendientes.");
    expect(dashboard).not.toHaveTextContent("Prioridad principal");
    expect(dashboard).toHaveTextContent("Sin evidencia ≠ cero");
  });
});
