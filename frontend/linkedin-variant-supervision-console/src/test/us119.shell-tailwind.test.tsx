import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import { ConfigBlockedScreen } from "../components/ConfigBlockedScreen";
import { PrimaryNav } from "../components/PrimaryNav";
import { WORK_AREAS } from "../models/workArea";

function shellClient() {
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
          items: [],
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

describe("US-119 Tailwind shell and navigation", () => {
  it("uses a single Spanish primary nav without a duplicated LinkedIn page", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<PrimaryNav activeWorkArea="inicio" onSelect={onSelect} />);

    expect(screen.getByRole("navigation", { name: "Navegación principal" }))
      .toBeInTheDocument();
    expect(screen.getByTestId("nav-inicio")).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.queryByTestId("nav-linkedin")).not.toBeInTheDocument();
    expect(WORK_AREAS).not.toContain("linkedin");

    await user.click(screen.getByTestId("nav-calendario"));
    expect(onSelect).toHaveBeenCalledWith("calendario");
  });

  it("keeps hover as text/accent treatment instead of a heavy dark background", () => {
    render(<PrimaryNav activeWorkArea="calendario" onSelect={() => undefined} />);

    const inactive = screen.getByTestId("nav-articulos");
    expect(inactive.className).toContain("hover:bg-transparent");
    expect(inactive.className).toContain("hover:text-accent");

    const active = screen.getByTestId("nav-calendario");
    expect(active.className).toContain("text-ink");
    expect(active.className).toContain("after:scale-x-100");
    expect(active.className).toContain("hover:bg-transparent");
    expect(active.className).not.toContain("hover:bg-accent");
  });

  it("keeps the branded top menu visible while the operator scrolls", () => {
    render(
      <App
        client={shellClient()}
        deploymentEnvironment="prod"
        initialSessionState="authenticated"
        initialWorkArea="inicio"
      />,
    );

    const header = screen.getByTestId("app-header");
    expect(header.className).toContain("sticky");
    expect(header.className).toContain("top-0");
    expect(header).toHaveTextContent("Consola Silverman");
    expect(screen.getByTestId("primary-nav")).toBeInTheDocument();
  });

  it("shows blocked configuration in Spanish without legacy shell classes", () => {
    render(
      <ConfigBlockedScreen
        result={{
          ok: false,
          reason: "invalid",
          message: "Falta la URL privada de API.",
          requiredKeys: ["SILVERMAN_OPERATOR_UI_API_BASE_URL"],
        }}
      />,
    );

    expect(screen.getByRole("alert")).toHaveClass("min-h-screen");
    expect(screen.getByRole("heading", { name: "Configuración requerida" }))
      .toBeInTheDocument();
    expect(screen.getByTestId("config-blocked-panel")).toHaveTextContent(
      "La consola no llamará al worker API",
    );
    expect(screen.getByRole("alert").className).not.toContain("console-shell");
  });
});
