/**
 * US-100 — Compact authenticated session chrome.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { AppShell } from "../components/AppShell";
import {
  GoogleOidcAuthProvider,
  MemoryBearerAuthProvider,
} from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import {
  accountInitials,
  sessionHonestyDetailText,
} from "../api/session";
import { SupervisionStoreProvider, useSupervisionStore } from "../models/store";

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
    return new Response("not found", { status: 404 });
  });
}

describe("US-100 compact authenticated session chrome", () => {
  it("accountInitials falls back to OP without email", () => {
    expect(accountInitials(null)).toBe("OP");
    expect(accountInitials("")).toBe("OP");
    expect(accountInitials("silverio.bernal@example.com")).toBe("SB");
  });

  it("authenticated session has no permanent educational strip", () => {
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client}  initialWorkArea="calendario" />);

    expect(document.querySelector(".session-strip")).toBeNull();
    expect(screen.queryByTestId("session-banner")).not.toBeInTheDocument();
    expect(screen.getByTestId("account-menu")).toBeInTheDocument();
    expect(screen.getByTestId("account-menu-trigger").textContent).toMatch(/OP/);
    // Long ADR lecture must not dominate the authenticated viewport.
    expect(document.body.textContent).not.toMatch(
      /Mutations use worker HTTP only \(ADR-0001\)\. Pending, queued, cancelled/,
    );
  });

  it("account menu exposes identity, honesty on demand, and clear session", async () => {
    const user = userEvent.setup();
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(<App client={client}  initialWorkArea="calendario" />);

    await user.click(screen.getByTestId("account-menu-trigger"));
    expect(screen.getByTestId("account-menu-panel")).toBeInTheDocument();
    expect(screen.getByTestId("account-menu-identity")).toHaveTextContent(
      "Sesión autenticada",
    );

    await user.click(screen.getByTestId("account-honesty-btn"));
    const honesty = screen.getByTestId("account-honesty-detail");
    expect(honesty.textContent).toMatch(/ADR-0001/);
    expect(honesty.textContent).toMatch(/no equivale a publicado en LinkedIn/i);
    expect(honesty.textContent).toBe(sessionHonestyDetailText());

    await user.click(screen.getByTestId("account-clear-session-btn"));
    expect(auth.hasCredential()).toBe(false);
    await waitFor(() => {
      expect(screen.getByTestId("session-banner")).toBeInTheDocument();
    });
    expect(screen.getByTestId("session-banner").textContent).toMatch(
      /Sesión no iniciada/i,
    );
    expect(screen.getByTestId("sign-in-btn")).toBeInTheDocument();
    expect(screen.queryByTestId("account-menu")).not.toBeInTheDocument();
  });

  it("action-required states keep unmistakable session strip", () => {
    for (const state of [
      "anonymous",
      "expired",
      "forbidden",
      "service_unavailable",
    ] as const) {
      const auth = new MemoryBearerAuthProvider();
      const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
      const { unmount } = render(
        <SupervisionStoreProvider client={client} initialSessionState={state} initialWorkArea="calendario">
          <AppShell>
            <div>body</div>
          </AppShell>
        </SupervisionStoreProvider>,
      );
      expect(screen.getByTestId("affordance-session")).toBeInTheDocument();
      expect(screen.getByTestId("session-banner").textContent.length).toBeGreaterThan(
        40,
      );
      expect(screen.queryByTestId("account-menu")).not.toBeInTheDocument();
      if (state === "anonymous" || state === "expired" || state === "forbidden") {
        expect(screen.getByTestId("sign-in-btn")).toBeInTheDocument();
      }
      unmount();
    }
  });

  it("surfaces Google email initials when available", async () => {
    const user = userEvent.setup();
    const auth = new GoogleOidcAuthProvider("http://192.168.0.194:8010");
    auth.setIdentityForTests("authenticated", "ops.lead@example.com");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);
    render(
      <SupervisionStoreProvider
        client={client}
        initialSessionState="authenticated"
        googleAuthEnabled
       initialWorkArea="calendario">
        <AppShell>
          <div>body</div>
        </AppShell>
      </SupervisionStoreProvider>,
    );

    expect(screen.getByTestId("account-menu-trigger").textContent).toBe("OL");
    await user.click(screen.getByTestId("account-menu-trigger"));
    expect(screen.getByTestId("account-menu-identity")).toHaveTextContent(
      "ops.lead@example.com",
    );
  });

  it("pushes brief Signed in toast on MemoryBearer sign-in success", async () => {
    const auth = new MemoryBearerAuthProvider(() => "fresh-key");
    const client = new SupervisionApiClient(auth, okFetch() as typeof fetch);

    function SignInProbe() {
      const { signIn, sessionState } = useSupervisionStore();
      return (
        <>
          <AppShell>
            <div data-testid="probe-body">body</div>
          </AppShell>
          <button
            type="button"
            data-testid="probe-sign-in"
            onClick={() => void signIn()}
          >
            probe-sign-in ({sessionState})
          </button>
        </>
      );
    }

    const user = userEvent.setup();
    render(
      <SupervisionStoreProvider client={client} initialWorkArea="calendario">
        <SignInProbe />
      </SupervisionStoreProvider>,
    );

    expect(screen.getByTestId("session-banner")).toBeInTheDocument();
    await user.click(screen.getByTestId("probe-sign-in"));
    await waitFor(() => {
      expect(screen.getByTestId("toast").textContent).toMatch(/Sesión iniciada/i);
    });
    expect(screen.getByTestId("account-menu")).toBeInTheDocument();
    expect(document.querySelector(".session-strip")).toBeNull();
  });

  it("consumes Google post-login success once for toast", async () => {
    const fetchFn = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/auth/google/status")) {
        return new Response(
          JSON.stringify({ enabled: true, configured: true }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/auth/me")) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            email: "allowlisted@example.com",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return okFetch()(input);
    });
    const auth = new GoogleOidcAuthProvider(
      "http://192.168.0.194:8010",
      fetchFn as typeof fetch,
    );
    const restored = await auth.restoreSession("?auth=ok");
    expect(restored).toBe("authenticated");
    expect(auth.consumePostLoginSuccess()).toBe(true);
    expect(auth.consumePostLoginSuccess()).toBe(false);

    // Re-set pending via restore for store toast path.
    const auth2 = new GoogleOidcAuthProvider(
      "http://192.168.0.194:8010",
      fetchFn as typeof fetch,
    );
    await auth2.restoreSession("?auth=ok");
    const client = new SupervisionApiClient(auth2, okFetch() as typeof fetch);
    render(
      <SupervisionStoreProvider
        client={client}
        initialSessionState="authenticated"
        googleAuthEnabled
       initialWorkArea="calendario">
        <AppShell>
          <div>body</div>
        </AppShell>
      </SupervisionStoreProvider>,
    );
    await waitFor(() => {
      expect(screen.getByTestId("toast").textContent).toMatch(/Sesión iniciada/i);
    });
    expect(document.querySelector(".session-strip")).toBeNull();
  });
});
