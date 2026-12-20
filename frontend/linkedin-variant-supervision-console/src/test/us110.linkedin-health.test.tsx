/**
 * US-110 — LinkedIn Health and publication readiness.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import {
  assertNoFalseExpiryWording,
  buildActionInboxItems,
} from "../models/actionInbox";
import {
  buildLinkedInHealthViewModel,
  containsSecretLikePayload,
  sanitizeHealthText,
  type LinkedInHealthBlockerClass,
} from "../models/linkedinHealth";
import type { ScheduleItem } from "../models/supervision";

const NOW = "2026-08-03T18:00:00Z";
const NOW_MS = Date.parse(NOW);

function baseScheduleItem(
  overrides: Partial<ScheduleItem> & Pick<ScheduleItem, "itemId">,
): ScheduleItem {
  return {
    channel: "linkedin",
    campaignId: "camp-1",
    variantId: "v1",
    title: "Sample post",
    audience: null,
    scheduledAtUtc: "2026-08-04T15:00:00Z",
    publicationState: "pending",
    sourceState: "pending",
    blocked: false,
    critical: false,
    linkedinApiPublished: false,
    linkedinPostUrn: null,
    calendarItemId: null,
    scheduleEditable: true,
    scheduleEditBlockReason: null,
    cancelledAtUtc: null,
    cancellationPhase: null,
    cancellationReason: null,
    reopenEligible: false,
    cadenceConflict: false,
    cadenceConflictCode: null,
    cadenceEarliestFeasibleAtUtc: null,
    sequenceConflict: false,
    sequenceConflictCode: null,
    sequenceBlockingVariantId: null,
    sequenceBlockReason: null,
    actions: ["edit", "defer", "cancel"],
    statusColor: "#6ea8fe",
    ...overrides,
  };
}

const healthyOAuth = {
  status: "completed",
  token_store_configured: true,
  token_present: true,
  access_token_expires_at: "2099-01-01T00:00:00Z",
  refresh_token_present: true,
  refresh_expires_at: "2099-06-01T00:00:00Z",
  scopes: "openid profile w_member_social",
  member_urn: "urn:li:person:abc",
  publication_enabled: true,
  errors: [] as string[],
};

const emptyPending = {
  status: "ok",
  observed_at_utc: NOW,
  read_only: false,
  linkedin_publication_enabled: true,
  variants: [],
  issues: [],
  integration_failures: [] as unknown[],
};

const emptySchedule = {
  status: "ok",
  observed_at_utc: NOW,
  read_only: false,
  year: 2026,
  month: 8,
  from_utc: "2026-08-01T00:00:00Z",
  to_utc: "2026-08-31T23:59:59Z",
  linkedin_publication_enabled: true,
  items: [] as unknown[],
  issues: [],
};

function fetchFor(opts?: {
  oauth?: Record<string, unknown>;
  authorizeUrl?: string | null;
  scheduleItems?: unknown[];
  integrationFailures?: unknown[];
  publicationEnabled?: boolean;
}) {
  const oauth = { ...healthyOAuth, ...(opts?.oauth ?? {}) };
  const enabled = opts?.publicationEnabled ?? Boolean(oauth.publication_enabled);
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/linkedin/oauth/status")) {
      return new Response(JSON.stringify(oauth), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/linkedin/oauth/authorize")) {
      if (opts?.authorizeUrl === null) {
        return new Response(
          JSON.stringify({ status: "failed", errors: ["linkedin_oauth_not_configured"] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          authorization_url:
            opts?.authorizeUrl ??
            "https://www.linkedin.com/oauth/v2/authorization?test=1",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("pending-supervision")) {
      return new Response(
        JSON.stringify({
          ...emptyPending,
          linkedin_publication_enabled: enabled,
          integration_failures: opts?.integrationFailures ?? [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("schedule-visibility")) {
      return new Response(
        JSON.stringify({
          ...emptySchedule,
          linkedin_publication_enabled: enabled,
          items: opts?.scheduleItems ?? [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("pending-approval-drafts")) {
      return new Response(
        JSON.stringify({ status: "ok", drafts: [], observed_at_utc: NOW, count: 0 }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("calendar-gaps") || url.includes("content-backlog") || url.includes("gap-operator")) {
      return new Response(JSON.stringify({ status: "no_gap", gaps: [], items: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("not found", { status: 404 });
  });
}

function renderAuthed(opts?: Parameters<typeof fetchFor>[0] & {
  initialWorkArea?: "inicio" | "sistema" | "linkedin";
  initialSessionState?: "authenticated" | "expired";
}) {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(auth, fetchFor(opts) as typeof fetch);
  return render(
    <App
      client={client}
      initialWorkArea={opts?.initialWorkArea ?? "sistema"}
      initialSessionState={opts?.initialSessionState ?? "authenticated"}
    />,
  );
}

describe("US-110 linkedinHealth aggregator", () => {
  const classes: LinkedInHealthBlockerClass[] = [
    "operator_session_expired",
    "linkedin_access_token_expired",
    "linkedin_refresh_missing_or_expired",
    "oauth_reauthorization_required",
    "publication_guard_disabled",
    "insufficient_permission",
    "missing_member_urn",
    "linkedin_api_or_publish_failure",
  ];

  it("covers each health status vocabulary class", () => {
    const seen = new Set<string>();

    const sessionVm = buildLinkedInHealthViewModel({
      oauthStatus: healthyOAuth,
      sessionState: "expired",
      linkedinPublicationEnabled: true,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    for (const b of sessionVm.blockers) seen.add(b.classId);

    const accessVm = buildLinkedInHealthViewModel({
      oauthStatus: {
        ...healthyOAuth,
        access_token_expires_at: "2020-01-01T00:00:00Z",
        refresh_token_present: true,
        refresh_expires_at: "2099-01-01T00:00:00Z",
      },
      sessionState: "authenticated",
      linkedinPublicationEnabled: true,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    for (const b of accessVm.blockers) seen.add(b.classId);

    const refreshVm = buildLinkedInHealthViewModel({
      oauthStatus: {
        ...healthyOAuth,
        access_token_expires_at: "2020-01-01T00:00:00Z",
        refresh_token_present: false,
      },
      sessionState: "authenticated",
      linkedinPublicationEnabled: true,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    for (const b of refreshVm.blockers) seen.add(b.classId);

    const guardVm = buildLinkedInHealthViewModel({
      oauthStatus: { ...healthyOAuth, publication_enabled: false },
      sessionState: "authenticated",
      linkedinPublicationEnabled: false,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    for (const b of guardVm.blockers) seen.add(b.classId);

    const permVm = buildLinkedInHealthViewModel({
      oauthStatus: {
        ...healthyOAuth,
        scopes: "openid",
        errors: ["insufficient_permission"],
      },
      sessionState: "authenticated",
      linkedinPublicationEnabled: true,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    for (const b of permVm.blockers) seen.add(b.classId);

    const urnVm = buildLinkedInHealthViewModel({
      oauthStatus: { ...healthyOAuth, member_urn: null },
      sessionState: "authenticated",
      linkedinPublicationEnabled: true,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    for (const b of urnVm.blockers) seen.add(b.classId);

    const failVm = buildLinkedInHealthViewModel({
      oauthStatus: healthyOAuth,
      sessionState: "authenticated",
      linkedinPublicationEnabled: true,
      scheduleItems: [
        baseScheduleItem({
          itemId: "fail-1",
          publicationState: "failed",
          critical: true,
          title: "Failed pub",
        }),
      ],
      integrationFailures: [
        {
          campaign_id: "camp-1",
          variant_id: "v1",
          publish_state: "failed",
          last_error_code: "linkedin_publish_http_error",
        },
      ],
      nowMs: NOW_MS,
    });
    for (const b of failVm.blockers) seen.add(b.classId);

    for (const c of classes) {
      expect(seen.has(c)).toBe(true);
    }
  });

  it("distinguishes operator session expiry from LinkedIn token expiry", () => {
    const sessionVm = buildLinkedInHealthViewModel({
      oauthStatus: {
        ...healthyOAuth,
        access_token_expires_at: "2099-01-01T00:00:00Z",
      },
      sessionState: "expired",
      linkedinPublicationEnabled: true,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    expect(
      sessionVm.blockers.some((b) => b.classId === "operator_session_expired"),
    ).toBe(true);
    expect(
      sessionVm.blockers.some((b) => b.classId === "linkedin_access_token_expired"),
    ).toBe(false);

    const tokenVm = buildLinkedInHealthViewModel({
      oauthStatus: {
        ...healthyOAuth,
        access_token_expires_at: "2020-01-01T00:00:00Z",
        refresh_token_present: false,
      },
      sessionState: "authenticated",
      linkedinPublicationEnabled: true,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    expect(
      tokenVm.blockers.some((b) => b.classId === "linkedin_access_token_expired"),
    ).toBe(true);
    expect(
      tokenVm.blockers.some((b) => b.classId === "operator_session_expired"),
    ).toBe(false);
    for (const b of tokenVm.blockers) {
      expect(assertNoFalseExpiryWording(`${b.title} ${b.nextStep}`)).toBe(true);
      expect(`${b.title} ${b.nextStep}`).not.toMatch(/campaign expired|campaña expir/i);
    }
  });

  it("explains publish guard without claiming pending is live", () => {
    const off = buildLinkedInHealthViewModel({
      oauthStatus: { ...healthyOAuth, publication_enabled: false },
      sessionState: "authenticated",
      linkedinPublicationEnabled: false,
      scheduleItems: [baseScheduleItem({ itemId: "p1" })],
      nowMs: NOW_MS,
    });
    expect(off.publishGuardLabel).toBe("Publicación API deshabilitada");
    expect(off.publishGuardHint).toMatch(/no significa Publicada en LinkedIn/i);

    const on = buildLinkedInHealthViewModel({
      oauthStatus: healthyOAuth,
      sessionState: "authenticated",
      linkedinPublicationEnabled: true,
      scheduleItems: [],
      nowMs: NOW_MS,
    });
    expect(on.publishGuardLabel).toBe("Publicación automática/API habilitada");
  });

  it("sanitizes secrets and rejects secret-like payloads", () => {
    expect(sanitizeHealthText("access_token=abc123")).toMatch(/\[redacted\]/);
    expect(containsSecretLikePayload({ access_token: "secret" })).toBe(true);
    expect(containsSecretLikePayload({ token_present: true })).toBe(false);
  });

  it("links affected blocked/failed publications", () => {
    const vm = buildLinkedInHealthViewModel({
      oauthStatus: healthyOAuth,
      sessionState: "authenticated",
      linkedinPublicationEnabled: true,
      scheduleItems: [
        baseScheduleItem({
          itemId: "blocked-1",
          title: "Blocked post",
          blocked: true,
          publicationState: "blocked",
        }),
      ],
      nowMs: NOW_MS,
    });
    expect(vm.affectedPublications.some((p) => p.itemId === "blocked-1")).toBe(
      true,
    );
  });
});

describe("US-110 LinkedIn Health panel", () => {
  it("renders Health panel on Sistema (not unfinished scaffold)", async () => {
    renderAuthed({ initialWorkArea: "sistema" });
    expect(await screen.findByTestId("linkedin-health-panel")).toBeInTheDocument();
    expect(screen.getByTestId("work-area-sistema")).toBeInTheDocument();
    expect(screen.getByTestId("sistema-diagnostics")).toHaveTextContent(
      /respuestas sensibles se descartan/i,
    );
    expect(screen.queryByText(/Alcance profundo en US-109 \/ US-110/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("recovery-center-panel")).toBeInTheDocument();
  });

  it("shows guard disabled copy", async () => {
    renderAuthed({
      initialWorkArea: "sistema",
      publicationEnabled: false,
      oauth: { publication_enabled: false },
    });
    expect(await screen.findByTestId("linkedin-health-guard-label")).toHaveTextContent(
      "Publicación API deshabilitada",
    );
    expect(
      await screen.findByTestId("linkedin-health-blocker-publication_guard_disabled"),
    ).toBeInTheDocument();
  });

  it("shows Reconectar LinkedIn when reauth required", async () => {
    renderAuthed({
      initialWorkArea: "sistema",
      oauth: {
        token_present: false,
        refresh_token_present: false,
        access_token_expires_at: null,
        member_urn: null,
        errors: ["linkedin_oauth_reauthorization_required"],
      },
    });
    expect(await screen.findByTestId("linkedin-health-reconnect")).toBeInTheDocument();
    expect(
      await screen.findByTestId("linkedin-health-blocker-oauth_reauthorization_required"),
    ).toBeInTheDocument();
  });

  it("does not render secret-like strings in Health UI", async () => {
    renderAuthed({
      initialWorkArea: "sistema",
      oauth: {
        ...healthyOAuth,
        // status payload must stay safe; UI should never show cleartext tokens
      },
    });
    const panel = await screen.findByTestId("linkedin-health-panel");
    expect(panel.textContent).not.toMatch(/access_token|refresh_token|client_secret|sk-/i);
    expect(panel.textContent).not.toMatch(/Bearer\s+[A-Za-z0-9]/);
  });

  it("opens affected publication from Health", async () => {
    const user = userEvent.setup();
    const failed = baseScheduleItem({
      itemId: "li-fail-1",
      campaignId: "camp-fail",
      variantId: "v-fail",
      title: "Failed LinkedIn post",
      scheduledAtUtc: "2026-08-02T12:00:00Z",
      publicationState: "failed",
      sourceState: "failed",
      critical: true,
      scheduleEditable: false,
      actions: [],
    });
    renderAuthed({
      initialWorkArea: "sistema",
      scheduleItems: [
        {
          item_id: failed.itemId,
          channel: failed.channel,
          campaign_id: failed.campaignId,
          variant_id: failed.variantId,
          title: failed.title,
          audience: null,
          scheduled_at_utc: failed.scheduledAtUtc,
          publication_state: failed.publicationState,
          source_state: failed.sourceState,
          blocked: false,
          critical: true,
          linkedin_api_published: false,
          linkedin_post_urn: null,
          calendar_item_id: null,
          schedule_editable: false,
          schedule_edit_block_reason: null,
          actions: [],
        },
      ],
    });
    expect(
      await screen.findByTestId("linkedin-health-affected-li-fail-1"),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId("linkedin-health-open-pub-li-fail-1"));
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });
  });

  it("Action Inbox LinkedIn Health destination opens real Health panel", async () => {
    const user = userEvent.setup();
    renderAuthed({
      initialWorkArea: "inicio",
      integrationFailures: [
        {
          campaign_id: "camp-tok",
          variant_id: "v-tok",
          publish_state: "failed",
          last_error_code: "linkedin_oauth_reauthorization_required",
        },
      ],
      oauth: {
        token_present: false,
        refresh_token_present: false,
        errors: ["linkedin_oauth_reauthorization_required"],
      },
    });
    expect(await screen.findByTestId("inicio-top-priority")).toHaveTextContent(
      "LinkedIn requiere reautorización",
    );
    await user.click(screen.getByTestId("inicio-open-top-priority"));
    expect(await screen.findByTestId("linkedin-health-panel")).toBeInTheDocument();
  });

  it("legacy LinkedIn destination lands on Calendar instead of a blank page", async () => {
    const user = userEvent.setup();
    renderAuthed({ initialWorkArea: "linkedin" });
    expect(await screen.findByTestId("work-area-title")).toHaveTextContent("Calendario");
    await user.click(screen.getByTestId("nav-sistema"));
    expect(await screen.findByTestId("linkedin-health-panel")).toBeInTheDocument();
  });

  it("path back to Action Inbox when token inbox items exist", async () => {
    const user = userEvent.setup();
    renderAuthed({
      initialWorkArea: "sistema",
      integrationFailures: [
        {
          campaign_id: "camp-tok",
          variant_id: "v-tok",
          publish_state: "failed",
          last_error_code: "linkedin_oauth_token_missing",
        },
      ],
      oauth: { token_present: false, refresh_token_present: false },
    });
    expect(await screen.findByTestId("linkedin-health-open-inbox")).toBeInTheDocument();
    await user.click(screen.getByTestId("linkedin-health-open-inbox"));
    expect(await screen.findByTestId("work-area-inicio")).toBeInTheDocument();
  });
});

describe("US-110 inbox wording regression", () => {
  it("keeps session vs LinkedIn wording without campaign expired", () => {
    const items = buildActionInboxItems({
      scheduleItems: [],
      integrationFailures: [
        {
          campaign_id: "c1",
          variant_id: "v1",
          publish_state: "failed",
          last_error_code: "oauth_reauth",
        },
      ],
      hiddenCriticalCount: 0,
      sessionState: "authenticated",
    });
    const token = items.find((i) => i.type === "linkedin_auth_token");
    expect(token).toBeTruthy();
    expect(assertNoFalseExpiryWording(`${token!.title} ${token!.reason}`)).toBe(
      true,
    );
  });
});
