/**
 * US-104 — resolve sequence blockers from the console (implementation evidence).
 * Does NOT mark Story accepted — Visual DoD + operator walkthrough remain gated.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { SupervisionApiClient } from "../api/client";
import { MemoryBearerAuthProvider } from "../api/auth";
import type {
  ScheduleVisibilityItemDto,
  ScheduleVisibilityResponse,
} from "../api/types";
import { publishNowEligibility } from "../models/actionAvailability";
import {
  SEQUENCE_RESOLVE_DOES_NOT_RELEASE_COPY,
  SEQUENCE_RESOLVE_RELEASES_COPY,
  SEQUENCE_RESOLVE_RESIDUAL_GUARDS_COPY,
  resolveSequenceBlockingSibling,
} from "../models/sequenceResolveGuidance";
import {
  linkedinItemId,
  normalizeScheduleItem,
  type ScheduleItem,
} from "../models/supervision";

function weekAnchoredIso(daysFromMonday: number, hourUtc = 15): string {
  const now = new Date();
  const day = now.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  monday.setUTCDate(monday.getUTCDate() + mondayOffset + daysFromMonday);
  monday.setUTCHours(hourUtc, 0, 0, 0);
  return monday.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function baseItem(
  overrides: Partial<ScheduleVisibilityItemDto> = {},
): ScheduleVisibilityItemDto {
  return {
    item_id: "linkedin:camp-1:v1",
    channel: "linkedin",
    campaign_id: "camp-1",
    variant_id: "v1",
    title: "Sequence-blocked scheduled",
    audience: "eng",
    scheduled_at_utc: weekAnchoredIso(1),
    publication_state: "pending",
    source_state: "pending",
    blocked: false,
    critical: false,
    linkedin_api_published: false,
    schedule_editable: true,
    cadence_conflict: false,
    cadence_conflict_code: null,
    cadence_earliest_feasible_at_utc: null,
    sequence_conflict: false,
    sequence_conflict_code: null,
    sequence_blocking_variant_id: null,
    sequence_block_reason: null,
    ...overrides,
  };
}

type ClientOptions = {
  scheduleItems: ScheduleVisibilityItemDto[];
  /** When set, schedule-visibility returns this list after the first load (post-mutation refresh). */
  refreshedScheduleItems?: ScheduleVisibilityItemDto[];
  linkedinPublicationEnabled?: boolean;
  cancelHandler?: (body: unknown) => Response;
  publishHandler?: (body: unknown) => Response;
};

function makeClient(options: ClientOptions) {
  const {
    scheduleItems,
    refreshedScheduleItems,
    linkedinPublicationEnabled = true,
    cancelHandler,
    publishHandler,
  } = options;
  let useRefreshed = false;
  const pendingFrom = (items: ScheduleVisibilityItemDto[]) => ({
    status: "ok" as const,
    observed_at_utc: "2026-07-18T12:00:00Z",
    read_only: false,
    linkedin_publication_enabled: linkedinPublicationEnabled,
    variants: items
      .filter(
        (i) =>
          i.source_state === "pending" ||
          i.source_state === "queued" ||
          i.publication_state === "pending" ||
          i.publication_state === "queued",
      )
      .map((i) => ({
        campaign_id: i.campaign_id!,
        variant_id: i.variant_id!,
        audience: i.audience,
        scheduled_at_utc: i.scheduled_at_utc,
        publish_state:
          i.source_state === "queued" || i.publication_state === "queued"
            ? ("queued" as const)
            : ("pending" as const),
        calendar_item_id: i.calendar_item_id ?? null,
        calendar_title: i.title,
        calendar_due_at_utc: i.scheduled_at_utc,
        calendar_status: "planned",
        operator_supervision_last_action: null,
        auto_queue_eligible: true,
        operator_supervision_reason: null,
        draft_content: "Draft body",
      })),
    issues: [],
    integration_failures: [],
  });
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-token");
  const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const activeItems =
      useRefreshed && refreshedScheduleItems
        ? refreshedScheduleItems
        : scheduleItems;
    if (url.includes("pending-supervision")) {
      return new Response(JSON.stringify(pendingFrom(activeItems)), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("schedule-visibility")) {
      const schedule: ScheduleVisibilityResponse = {
        status: "ok",
        observed_at_utc: "2026-07-18T12:00:00Z",
        read_only: true,
        year: new Date().getUTCFullYear(),
        month: new Date().getUTCMonth() + 1,
        from_utc: "2026-07-01T00:00:00Z",
        to_utc: "2026-07-31T23:59:59Z",
        linkedin_publication_enabled: linkedinPublicationEnabled,
        items: activeItems,
        issues: [],
      };
      return new Response(JSON.stringify(schedule), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("cancel-linkedin-publication") && cancelHandler) {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      const response = cancelHandler(body);
      // Flip to refreshed projection only after a real (non-dry-run) cancel.
      if (body.dry_run === false && refreshedScheduleItems) {
        useRefreshed = true;
      }
      return response;
    }
    if (url.includes("publish-linkedin-due-variants") && publishHandler) {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      const response = publishHandler(body);
      if (body.dry_run === false && refreshedScheduleItems) {
        useRefreshed = true;
      }
      return response;
    }
    return new Response("{}", { status: 404 });
  });
  return new SupervisionApiClient(auth, fetchImpl as typeof fetch);
}

function scheduleItem(partial: Partial<ScheduleItem> = {}): ScheduleItem {
  return {
    itemId: "linkedin:camp-1:follower",
    channel: "linkedin",
    campaignId: "camp-1",
    variantId: "short-provocative",
    title: "Follower",
    audience: "eng",
    scheduledAtUtc: "2026-07-20T15:00:00Z",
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
    sequenceConflict: true,
    sequenceConflictCode: "linkedin_publish_blocked_sequence",
    sequenceBlockingVariantId: "technical-architect",
    sequenceBlockReason: "earlier_variant_awaiting_publication",
    actions: [],
    statusColor: "#888",
    ...partial,
  };
}

describe("US-104 sequence resolve guidance helpers", () => {
  it("resolves blocking sibling by campaign + variant id", () => {
    const blocker = scheduleItem({
      itemId: linkedinItemId("camp-1", "technical-architect"),
      variantId: "technical-architect",
      sequenceConflict: false,
      sequenceBlockingVariantId: null,
    });
    const follower = scheduleItem();
    const result = resolveSequenceBlockingSibling(
      [blocker, follower],
      "camp-1",
      "technical-architect",
    );
    expect(result.kind).toBe("resolvable");
    if (result.kind === "resolvable") {
      expect(result.blocker.variantId).toBe("technical-architect");
    }
  });

  it("returns unresolved for null id or missing sibling", () => {
    expect(
      resolveSequenceBlockingSibling([scheduleItem()], "camp-1", null).kind,
    ).toBe("unresolved");
    expect(
      resolveSequenceBlockingSibling(
        [scheduleItem()],
        "camp-1",
        "technical-architect",
      ).kind,
    ).toBe("unresolved");
  });

  it("publish now on sequence-conflicted follower is not eligible", () => {
    const eligibility = publishNowEligibility(scheduleItem(), {
      canMutate: true,
    });
    expect(eligibility.eligible).toBe(false);
    if (!eligibility.eligible) {
      expect(eligibility.reason).toMatch(/no libera la cadena/i);
      expect(eligibility.reason).toMatch(/secuencia/i);
    }
  });
});

describe("US-104 EventModal next-step and open-blocker", () => {
  it("shows release vs non-release next-step copy and opens blocking earlier variant", async () => {
    const user = userEvent.setup();
    const blocker = baseItem({
      item_id: linkedinItemId("camp-1", "technical-architect"),
      variant_id: "technical-architect",
      title: "Earlier blocker",
      scheduled_at_utc: weekAnchoredIso(0),
      sequence_conflict: false,
    });
    const follower = baseItem({
      item_id: linkedinItemId("camp-1", "short-provocative"),
      variant_id: "short-provocative",
      title: "Follower blocked",
      scheduled_at_utc: weekAnchoredIso(1),
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    render(<App client={makeClient({ scheduleItems: [blocker, follower] })}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(2);
    });
    await user.click(screen.getByTestId("load-btn"));
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(2);
    });
    const chips = screen.getAllByTestId("week-event-chip");
    const followerChip = chips.find(
      (el) => el.getAttribute("data-item-id") === follower.item_id,
    )!;
    await user.click(followerChip);
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });

    const nextSteps = screen.getByTestId("event-modal-sequence-next-steps");
    expect(nextSteps).toHaveTextContent(SEQUENCE_RESOLVE_RELEASES_COPY);
    expect(nextSteps).toHaveTextContent(SEQUENCE_RESOLVE_DOES_NOT_RELEASE_COPY);
    expect(nextSteps).toHaveTextContent(/aplazar o reprogramar/i);
    expect(nextSteps).toHaveTextContent(SEQUENCE_RESOLVE_RESIDUAL_GUARDS_COPY);
    expect(nextSteps.textContent).not.toMatch(/LinkedIn API published/i);
    expect(
      screen.getByTestId("event-modal-open-sequence-blocker"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("action-matrix-publish_now"),
    ).toHaveAttribute("data-available", "false");
    expect(screen.getByTestId("action-matrix-publish_now")).toHaveTextContent(
      /no libera la cadena/i,
    );

    await user.click(screen.getByTestId("event-modal-open-sequence-blocker"));
    await waitFor(() => {
      expect(
        within(screen.getByTestId("event-modal")).getByRole("heading", {
          level: 2,
        }),
      ).toHaveTextContent("Earlier blocker");
    });
    expect(screen.queryByTestId("event-modal-sequence-conflict")).toBeNull();
    expect(screen.getByTestId("action-matrix-publish_now")).toHaveAttribute(
      "data-available",
      "true",
    );
    expect(screen.getByTestId("action-matrix-cancel_pending")).toHaveAttribute(
      "data-available",
      "true",
    );
    expect(screen.getByTestId("action-matrix-reschedule")).toHaveAttribute(
      "data-available",
      "true",
    );
    expect(screen.getByTestId("row-cancel")).toBeInTheDocument();
  });

  it("null blocking id keeps stable reason and does not fake open", async () => {
    const user = userEvent.setup();
    const follower = baseItem({
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: null,
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    render(<App client={makeClient({ scheduleItems: [follower] })}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getByTestId("week-event-chip")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("week-event-chip"));
    await waitFor(() => {
      expect(screen.getByTestId("event-modal-sequence-conflict")).toBeInTheDocument();
    });
    expect(screen.getByTestId("event-modal-sequence-reason")).toHaveTextContent(
      "earlier_variant_awaiting_publication",
    );
    expect(
      screen.queryByTestId("event-modal-open-sequence-blocker"),
    ).toBeNull();
    expect(
      screen.getByTestId("event-modal-sequence-blocker-unresolved"),
    ).toHaveTextContent(/no se puede abrir/i);
  });

  it("unresolved sibling id shows honesty without inventing open target", async () => {
    const user = userEvent.setup();
    const follower = baseItem({
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    render(<App client={makeClient({ scheduleItems: [follower] })}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getByTestId("week-event-chip")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("week-event-chip"));
    await waitFor(() => {
      expect(screen.getByTestId("event-modal-sequence-blocker")).toHaveTextContent(
        "technical-architect",
      );
    });
    expect(
      screen.queryByTestId("event-modal-open-sequence-blocker"),
    ).toBeNull();
    expect(
      screen.getByTestId("event-modal-sequence-blocker-unresolved"),
    ).toBeInTheDocument();
  });

  it("dry-run cancel on earlier variant does not claim sequence released", async () => {
    const user = userEvent.setup();
    window.confirm = vi.fn(() => true);
    const blocker = baseItem({
      item_id: linkedinItemId("camp-1", "technical-architect"),
      variant_id: "technical-architect",
      title: "Earlier blocker",
      scheduled_at_utc: weekAnchoredIso(0),
    });
    const follower = baseItem({
      item_id: linkedinItemId("camp-1", "short-provocative"),
      variant_id: "short-provocative",
      title: "Follower blocked",
      scheduled_at_utc: weekAnchoredIso(1),
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    const client = makeClient({
      scheduleItems: [blocker, follower],
      cancelHandler: () =>
        new Response(
          JSON.stringify({
            status: "completed",
            campaign_id: "camp-1",
            variant: "technical-architect",
            state: "distribution_scheduled",
            publish_state: "pending",
            dry_run: true,
            phase: "pre_queue",
            errors: [],
            warnings: [],
            metadata_written: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    });
    render(<App client={client}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(2);
    });
    await user.click(screen.getByTestId("load-btn"));
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(2);
    });
    const followerChip = screen
      .getAllByTestId("week-event-chip")
      .find((el) => el.getAttribute("data-item-id") === follower.item_id)!;
    await user.click(followerChip);
    await user.click(screen.getByTestId("event-modal-open-sequence-blocker"));
    await waitFor(() => {
      expect(screen.getByTestId("row-cancel")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("row-cancel"));
    await waitFor(() => {
      expect(screen.getByTestId("cancel-dry-run")).toBeInTheDocument();
    });
    const dryRun = screen.getByTestId("cancel-dry-run") as HTMLInputElement;
    if (!dryRun.checked) {
      await user.click(dryRun);
    }
    await user.click(screen.getByTestId("cancel-submit"));
    await waitFor(() => {
      expect(screen.getByTestId("toast-host")).toHaveTextContent(/Vista previa|No se guardó ningún cambio/i);
    });
    const toastText = screen.getByTestId("toast-host").textContent || "";
    expect(toastText).toMatch(/Vista previa|No quedó cancelado en real/i);
    expect(toastText).not.toMatch(/sequence (cleared|released)/i);
    expect(toastText).not.toMatch(/is Publicada en LinkedIn|already Publicada en LinkedIn/i);
    await user.click(screen.getByTestId("event-modal-close"));
    await user.click(followerChip);
    await waitFor(() => {
      expect(screen.getByTestId("event-modal-sequence-conflict")).toBeInTheDocument();
    });
  });

  it("after mocked real cancel + refreshed model, follower sequence banner clears", async () => {
    const user = userEvent.setup();
    window.confirm = vi.fn(() => true);
    const blocker = baseItem({
      item_id: linkedinItemId("camp-1", "technical-architect"),
      variant_id: "technical-architect",
      title: "Earlier blocker",
      scheduled_at_utc: weekAnchoredIso(0),
    });
    const follower = baseItem({
      item_id: linkedinItemId("camp-1", "short-provocative"),
      variant_id: "short-provocative",
      title: "Follower blocked",
      scheduled_at_utc: weekAnchoredIso(1),
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    const blockerCancelled = {
      ...blocker,
      publication_state: "cancelled",
      source_state: "cancelled",
      schedule_editable: false,
      cancelled_at_utc: "2026-07-20T12:00:00Z",
      cancellation_phase: "pre_queue",
      cancellation_reason: "operator_cancel",
      reopen_eligible: true,
    };
    const followerClear = {
      ...follower,
      sequence_conflict: false,
      sequence_conflict_code: null,
      sequence_blocking_variant_id: null,
      sequence_block_reason: null,
    };
    const client = makeClient({
      scheduleItems: [blocker, follower],
      refreshedScheduleItems: [blockerCancelled, followerClear],
      cancelHandler: () =>
        new Response(
          JSON.stringify({
            status: "completed",
            campaign_id: "camp-1",
            variant: "technical-architect",
            state: "distribution_scheduled",
            publish_state: "cancelled",
            dry_run: false,
            phase: "pre_queue",
            errors: [],
            warnings: [],
            metadata_written: true,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    });
    render(<App client={client}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(2);
    });
    await user.click(screen.getByTestId("load-btn"));
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(2);
    });
    const followerChip = screen
      .getAllByTestId("week-event-chip")
      .find((el) => el.getAttribute("data-item-id") === follower.item_id)!;
    expect(
      within(followerChip).getByTestId("sequence-conflict-indicator"),
    ).toBeInTheDocument();
    await user.click(followerChip);
    await user.click(screen.getByTestId("event-modal-open-sequence-blocker"));
    await user.click(screen.getByTestId("row-cancel"));
    await waitFor(() => {
      expect(screen.getByTestId("cancel-dry-run")).toBeInTheDocument();
    });
    const dryRun = screen.getByTestId("cancel-dry-run") as HTMLInputElement;
    if (dryRun.checked) {
      await user.click(dryRun);
    }
    await user.click(screen.getByTestId("cancel-submit"));
    await waitFor(() => {
      expect(screen.getByTestId("toast-host")).toHaveTextContent(/Cancel/i);
    });
    // Real cancel closes modal via existing mutation path and refreshes schedule
    await waitFor(() => {
      expect(screen.queryByTestId("event-modal")).toBeNull();
    });
    await waitFor(() => {
      const refreshedFollowerChip = screen
        .getAllByTestId("week-event-chip")
        .find((el) => el.getAttribute("data-item-id") === follower.item_id)!;
      expect(
        within(refreshedFollowerChip).queryByTestId(
          "sequence-conflict-indicator",
        ),
      ).toBeNull();
    });
    const refreshedFollowerChip = screen
      .getAllByTestId("week-event-chip")
      .find((el) => el.getAttribute("data-item-id") === follower.item_id)!;
    await user.click(refreshedFollowerChip);
    await waitFor(() => {
      expect(screen.getByTestId("event-modal")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("event-modal-sequence-conflict")).toBeNull();
  });

  it("residual cadence messaging remains after sequence clears; cadence banner distinct", async () => {
    const user = userEvent.setup();
    const follower = baseItem({
      item_id: linkedinItemId("camp-1", "short-provocative"),
      variant_id: "short-provocative",
      title: "Cadence residual",
      sequence_conflict: false,
      cadence_conflict: true,
      cadence_conflict_code: "linkedin_publish_blocked_cadence",
      cadence_earliest_feasible_at_utc: "2026-07-25T12:00:00Z",
    });
    render(<App client={makeClient({ scheduleItems: [follower] })}  initialWorkArea="calendario" />);
    await waitFor(() => {
      expect(screen.getByTestId("week-event-chip")).toBeInTheDocument();
    });
    expect(
      within(screen.getByTestId("week-event-chip")).queryByTestId(
        "sequence-conflict-indicator",
      ),
    ).toBeNull();
    expect(
      within(screen.getByTestId("week-event-chip")).getByTestId(
        "cadence-conflict-indicator",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId("week-event-chip"));
    await waitFor(() => {
      expect(screen.getByTestId("event-modal-cadence-conflict")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("event-modal-sequence-conflict")).toBeNull();
    expect(screen.getByTestId("event-modal-cadence-conflict")).toHaveTextContent(
      /Cadence conflict/i,
    );
    expect(screen.getByTestId("event-modal-cadence-replan")).toBeInTheDocument();
  });

  it("enablement residual is honest on earlier-variant publish panel", async () => {
    const user = userEvent.setup();
    const blocker = baseItem({
      item_id: linkedinItemId("camp-1", "technical-architect"),
      variant_id: "technical-architect",
      title: "Earlier blocker",
      scheduled_at_utc: weekAnchoredIso(0),
    });
    const follower = baseItem({
      item_id: linkedinItemId("camp-1", "short-provocative"),
      variant_id: "short-provocative",
      title: "Follower blocked",
      scheduled_at_utc: weekAnchoredIso(1),
      sequence_conflict: true,
      sequence_conflict_code: "linkedin_publish_blocked_sequence",
      sequence_blocking_variant_id: "technical-architect",
      sequence_block_reason: "earlier_variant_awaiting_publication",
    });
    render(
      <App
        client={makeClient({
          scheduleItems: [blocker, follower],
          linkedinPublicationEnabled: false,
        })}
       initialWorkArea="calendario" />,
    );
    await waitFor(() => {
      expect(screen.getAllByTestId("week-event-chip").length).toBe(2);
    });
    const followerChip = screen
      .getAllByTestId("week-event-chip")
      .find((el) => el.getAttribute("data-item-id") === follower.item_id)!;
    await user.click(followerChip);
    await user.click(screen.getByTestId("event-modal-open-sequence-blocker"));
    await user.click(screen.getByTestId("row-publish"));
    await waitFor(() => {
      expect(screen.getByTestId("publish-enablement-warn")).toBeInTheDocument();
    });
    expect(screen.getByTestId("publish-enablement-warn")).toHaveTextContent(
      /enablement is off/i,
    );
    expect(screen.getByTestId("publish-enablement-warn").textContent).not.toMatch(
      /Publicada en LinkedIn/i,
    );
  });

  it("US-103 sequence indicator still shows when conflicted alongside next steps", async () => {
    const conflicted = normalizeScheduleItem(
      baseItem({
        sequence_conflict: true,
        sequence_conflict_code: "linkedin_publish_blocked_sequence",
        sequence_blocking_variant_id: "technical-architect",
        sequence_block_reason: "earlier_variant_awaiting_publication",
      }),
    );
    expect(conflicted.sequenceConflict).toBe(true);
    const user = userEvent.setup();
    render(
      <App
        client={makeClient({
          scheduleItems: [
            baseItem({
              item_id: linkedinItemId("camp-1", "technical-architect"),
              variant_id: "technical-architect",
              title: "Earlier",
              scheduled_at_utc: weekAnchoredIso(0),
            }),
            baseItem({
              item_id: linkedinItemId("camp-1", "short-provocative"),
              variant_id: "short-provocative",
              title: "Follower",
              sequence_conflict: true,
              sequence_conflict_code: "linkedin_publish_blocked_sequence",
              sequence_blocking_variant_id: "technical-architect",
              sequence_block_reason: "earlier_variant_awaiting_publication",
            }),
          ],
        })}
       initialWorkArea="calendario" />,
    );
    await waitFor(() => {
      expect(screen.getAllByTestId("sequence-conflict-indicator").length).toBeGreaterThan(0);
    });
    const followerChip = screen
      .getAllByTestId("week-event-chip")
      .find(
        (el) =>
          el.getAttribute("data-item-id") ===
          linkedinItemId("camp-1", "short-provocative"),
      )!;
    await user.click(followerChip);
    expect(screen.getByTestId("event-modal-sequence-next-steps")).toBeInTheDocument();
    expect(screen.getByTestId("event-modal-open-sequence-blocker")).toBeInTheDocument();
  });
});
