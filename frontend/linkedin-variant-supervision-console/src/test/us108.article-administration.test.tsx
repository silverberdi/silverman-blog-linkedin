/**
 * US-108 — Article Administration (Artículos list/detail).
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import {
  assertNoExpiredCampaignWording,
  buildArticleRecords,
  filterArticleRecords,
  DEFAULT_ARTICLE_FILTERS,
  slugDerivedTitle,
  type ArticleFilterState,
} from "../models/articleAdministration";
import { OPERATOR_ATTENTION_LABEL } from "../models/operatorLabels";
import type { ScheduleItem } from "../models/supervision";

const NOW = "2026-08-03T18:00:00Z";

function baseScheduleItem(
  overrides: Partial<ScheduleItem> & Pick<ScheduleItem, "itemId">,
): ScheduleItem {
  return {
    channel: "linkedin",
    campaignId: "2026-07-10-a-bounded-context-is-not-a-folder",
    variantId: "v1",
    title: "A Bounded Context Is Not a Folder",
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

const emptyPending = {
  status: "ok",
  observed_at_utc: NOW,
  read_only: false,
  linkedin_publication_enabled: true,
  variants: [],
  issues: [],
  integration_failures: [],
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

function dtoFromItem(item: ScheduleItem) {
  return {
    item_id: item.itemId,
    channel: item.channel,
    campaign_id: item.campaignId,
    variant_id: item.variantId,
    title: item.title,
    audience: item.audience,
    scheduled_at_utc: item.scheduledAtUtc,
    publication_state: item.publicationState,
    source_state: item.sourceState,
    blocked: item.blocked,
    critical: item.critical,
    linkedin_api_published: item.linkedinApiPublished,
    calendar_item_id: item.calendarItemId,
    schedule_editable: item.scheduleEditable,
    schedule_edit_block_reason: item.scheduleEditBlockReason,
  };
}

function fetchFor(opts?: {
  scheduleItems?: ScheduleItem[];
  pendingIssues?: unknown[];
  derivativeItems?: unknown[];
}) {
  const mutateSpy = vi.fn();
  const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method ?? "GET").toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
      mutateSpy({ url, method });
    }
    if (url.includes("pending-supervision")) {
      return new Response(
        JSON.stringify({
          ...emptyPending,
          issues: opts?.pendingIssues ?? [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("schedule-visibility")) {
      return new Response(
        JSON.stringify({
          ...emptySchedule,
          items: (opts?.scheduleItems ?? []).map(dtoFromItem),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("derivative-queue")) {
      if (method === "POST") {
        return new Response(
          JSON.stringify({
            status: url.includes("dry_run=false") ? "committed" : "preview",
            dry_run: !url.includes("dry_run=false"),
            action: "retry",
            item: opts?.derivativeItems?.[0] ?? {},
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({ status: "ok", count: opts?.derivativeItems?.length ?? 0, items: opts?.derivativeItems ?? [] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (
      url.includes("pending-approval-drafts") ||
      url.includes("calendar-gaps") ||
      url.includes("content-backlog") ||
      url.includes("gap-operator-settings")
    ) {
      return new Response(
        JSON.stringify({
          status: "ok",
          drafts: [],
          gaps: [],
          items: [],
          observed_at_utc: NOW,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response("not found", { status: 404 });
  });
  return { fetchImpl, mutateSpy };
}

function renderAuthed(opts?: {
  scheduleItems?: ScheduleItem[];
  derivativeItems?: unknown[];
  initialWorkArea?: "inicio" | "articulos" | "calendario";
  initialArticleId?: string | null;
}) {
  const { fetchImpl, mutateSpy } = fetchFor({
    scheduleItems: opts?.scheduleItems,
    derivativeItems: opts?.derivativeItems,
  });
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(auth, fetchImpl as typeof fetch);
  render(
    <App
      client={client}
      initialSessionState="authenticated"
      initialWorkArea={opts?.initialWorkArea ?? "articulos"}
      initialArticleId={opts?.initialArticleId}
    />,
  );
  return { fetchImpl, mutateSpy };
}

describe("US-108 article aggregation model", () => {
  it("groups LinkedIn publications under one Artículo by campaignId", () => {
    const camp = "camp-group";
    const records = buildArticleRecords({
      scheduleItems: [
        baseScheduleItem({
          itemId: "blog-1",
          channel: "blog",
          campaignId: camp,
          title: "Grouped Post",
          publicationState: "completed",
          sourceState: "completed",
        }),
        baseScheduleItem({
          itemId: "li-1",
          campaignId: camp,
          variantId: "v1",
          title: "Grouped Post",
          publicationState: "pending",
        }),
        baseScheduleItem({
          itemId: "li-2",
          campaignId: camp,
          variantId: "v2",
          title: "Grouped Post",
          publicationState: "queued",
          scheduledAtUtc: "2026-08-07T15:00:00Z",
        }),
      ],
    });
    expect(records).toHaveLength(1);
    expect(records[0].linkedInPublicationCount).toBe(2);
    expect(records[0].publications.map((p) => p.variantId)).toEqual([
      "v1",
      "v2",
    ]);
    expect(records[0].blogStatusLabel).toBe("Publicada en blog");
    expect(records[0].linkedInPackageScheduleLabel).toBe("En espera de envío");
  });

  it("uses slug-derived title and distinct blog vs LinkedIn vocabulary", () => {
    expect(slugDerivedTitle("2026-07-10-a-bounded-context")).toMatch(
      /Bounded Context/i,
    );
    const records = buildArticleRecords({
      scheduleItems: [
        baseScheduleItem({
          itemId: "b1",
          channel: "blog",
          title: null,
          publicationState: "completed",
        }),
        baseScheduleItem({
          itemId: "l1",
          title: null,
          publicationState: "published",
          linkedinApiPublished: true,
        }),
      ],
    });
    expect(records[0].title).toMatch(/Bounded Context/i);
    expect(records[0].blogStatusLabel).toBe("Publicada en blog");
    expect(records[0].linkedInPackageScheduleLabel).toBe(
      "Publicada en LinkedIn",
    );
    expect(records[0].blogStatusLabel).not.toBe(
      records[0].linkedInPackageScheduleLabel,
    );
  });

  it("labels incomplete as Procesamiento detenido / Requiere recuperación — never expired campaign", () => {
    const stopped = buildArticleRecords({
      scheduleItems: [
        baseScheduleItem({
          itemId: "b-stop",
          channel: "blog",
          critical: true,
          sourceState: "incomplete_stale",
          scheduleEditBlockReason: "stale execution claim",
        }),
      ],
    });
    expect(stopped[0].attentionLabel).toMatch(
      /Procesamiento detenido|Requiere recuperación/,
    );
    expect(
      assertNoExpiredCampaignWording(
        `${stopped[0].attentionLabel} ${stopped[0].title}`,
      ),
    ).toBe(true);
    expect(OPERATOR_ATTENTION_LABEL.requiresRecovery).toBe(
      "Requiere recuperación",
    );

    const recovery = buildArticleRecords({
      scheduleItems: [
        baseScheduleItem({
          itemId: "b-rec",
          channel: "blog",
          scheduleEditBlockReason: "repair_required",
        }),
      ],
    });
    expect(recovery[0].attentionLabel).toBe(
      OPERATOR_ATTENTION_LABEL.requiresRecovery,
    );
  });

  it("filters by title, status, origin, attention, and date window", () => {
    const records = buildArticleRecords({
      scheduleItems: [
        baseScheduleItem({
          itemId: "a",
          campaignId: "camp-a",
          title: "Alpha Topic",
          publicationState: "pending",
          scheduledAtUtc: "2026-08-05T12:00:00Z",
        }),
        baseScheduleItem({
          itemId: "b",
          campaignId: "camp-b",
          title: "Beta Topic",
          publicationState: "failed",
          critical: true,
          scheduledAtUtc: "2026-08-20T12:00:00Z",
        }),
      ],
    });
    const byTitle = filterArticleRecords(records, {
      ...DEFAULT_ARTICLE_FILTERS,
      titleQuery: "alpha",
    });
    expect(byTitle.map((r) => r.campaignId)).toEqual(["camp-a"]);

    const byAttention: ArticleFilterState = {
      ...DEFAULT_ARTICLE_FILTERS,
      attentionRequiredOnly: true,
    };
    expect(filterArticleRecords(records, byAttention)).toHaveLength(1);

    const byDate = filterArticleRecords(records, {
      ...DEFAULT_ARTICLE_FILTERS,
      dateFromUtc: "2026-08-10T00:00:00Z",
      dateToUtc: "2026-08-31T23:59:59Z",
    });
    expect(byDate.map((r) => r.campaignId)).toEqual(["camp-b"]);
  });
});

describe("US-108 Artículos UI", () => {
  it("lists articles with operator labels and no Campaign primary copy", async () => {
    renderAuthed({
      scheduleItems: [
        baseScheduleItem({
          itemId: "blog-1",
          channel: "blog",
          publicationState: "completed",
          sourceState: "completed",
        }),
        baseScheduleItem({ itemId: "li-1", publicationState: "pending" }),
        baseScheduleItem({
          itemId: "li-2",
          variantId: "v2",
          publicationState: "queued",
          scheduledAtUtc: "2026-08-08T15:00:00Z",
        }),
      ],
    });

    const area = await screen.findByTestId("work-area-articulos");
    expect(area.textContent).not.toMatch(/\bCampaign\b/i);
    expect(area.textContent).toMatch(/Artículos/);

    const row = await screen.findByTestId(
      "articulos-row-2026-07-10-a-bounded-context-is-not-a-folder",
    );
    expect(row.textContent).toMatch(/A Bounded Context Is Not a Folder/);
    expect(row.textContent).toMatch(/Publicada en blog/);
    expect(row.textContent).toMatch(/Programada|En espera/);
    expect(within(row).getByText(/ID técnico/i)).toBeInTheDocument();
  });

  it("shows pipeline, grouped pubs, gated diagnostics, and safe actions", async () => {
    const user = userEvent.setup();
    const { mutateSpy } = renderAuthed({
      scheduleItems: [
        baseScheduleItem({
          itemId: "blog-1",
          channel: "blog",
          publicationState: "completed",
          sourceState: "completed",
          calendarItemId: "cal-1",
        }),
        baseScheduleItem({ itemId: "li-1", variantId: "v1" }),
        baseScheduleItem({
          itemId: "li-2",
          variantId: "v2",
          publicationState: "queued",
          scheduledAtUtc: "2026-08-09T15:00:00Z",
        }),
      ],
    });

    const row = await screen.findByTestId(
      "articulos-row-2026-07-10-a-bounded-context-is-not-a-folder",
    );
    await user.click(row);

    expect(
      await screen.findByTestId(
        "articulos-detail-2026-07-10-a-bounded-context-is-not-a-folder",
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("articulos-pipeline")).toBeInTheDocument();
    expect(
      screen.getByTestId("articulos-pipeline-blog_handoff_or_live"),
    ).toHaveAttribute("data-evidenced", "true");
    expect(screen.getByTestId("articulos-pubs").children.length).toBe(2);

    expect(screen.getByTestId("articulos-diagnostics-collapsed")).toBeInTheDocument();
    expect(screen.queryByTestId("articulos-diagnostics")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("articulos-view-diagnostics"));
    expect(screen.getByTestId("articulos-diagnostics")).toBeInTheDocument();
    expect(screen.getByTestId("articulos-diag-technical-id").textContent).toBe(
      "2026-07-10-a-bounded-context-is-not-a-folder",
    );

    const actions = screen.getByTestId("articulos-actions");
    expect(
      within(actions).getByTestId("articulos-open-calendar"),
    ).toBeInTheDocument();
    expect(
      within(actions).getByTestId("articulos-detail-refresh"),
    ).toBeInTheDocument();
    expect(
      within(actions).queryByText(/publish now|publicar ahora/i),
    ).toBeNull();

    // Opening/listing must not mutate
    expect(mutateSpy).not.toHaveBeenCalled();
  });

  it("shows derivative diagnostics and requires explicit confirmation for retry", async () => {
    const user = userEvent.setup();
    const queueItem = {
      queue_id: "linkedin:camp-queue:technical-architect",
      article_id: "2026-07-10-a-bounded-context-is-not-a-folder",
      campaign_id: "2026-07-10-a-bounded-context-is-not-a-folder",
      derivative_kind: "linkedin:technical-architect",
      artifact_id: "linkedin-posts/generated/camp-queue/technical-architect.md",
      state: "retryable_failed",
      failure_class: "timeout",
      attempts: 1,
      max_attempts: 3,
      next_retry_at_utc: null,
      diagnostics: "provider timed out",
    };
    const { mutateSpy } = renderAuthed({
      scheduleItems: [baseScheduleItem({ itemId: "li-queue" })],
      derivativeItems: [queueItem],
    });
    await user.click(await screen.findByTestId("articulos-row-2026-07-10-a-bounded-context-is-not-a-folder"));
    expect(screen.getByTestId("derivative-diagnostics-linkedin:camp-queue:technical-architect")).toBeInTheDocument();
    await user.click(screen.getByTestId("derivative-action-linkedin:camp-queue:technical-architect"));
    expect(await screen.findByTestId("derivative-action-message")).toHaveTextContent("Vista previa lista");
    expect(screen.getByText("Confirmar cambio")).toBeInTheDocument();
    expect(mutateSpy).toHaveBeenCalledTimes(1);
    await user.click(screen.getByText("Confirmar cambio"));
    await waitFor(() => expect(mutateSpy).toHaveBeenCalledTimes(2));
  });

  it("keeps derivative queue controls usable at mobile width", async () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    const queueItem = {
      queue_id: "x:camp-mobile:angle-01",
      article_id: "camp-mobile",
      campaign_id: "camp-mobile",
      derivative_kind: "x:angle-01",
      artifact_id: "x-posts/generated/camp-mobile/angle-01.md",
      state: "retryable_failed",
      failure_class: "timeout",
      attempts: 1,
      max_attempts: 3,
      next_retry_at_utc: null,
      diagnostics: "timeout while generating image",
    };
    renderAuthed({
      scheduleItems: [
        baseScheduleItem({
          itemId: "mobile-queue",
          campaignId: "camp-mobile",
          title: "Mobile Queue Article",
        }),
      ],
      derivativeItems: [queueItem],
      initialArticleId: "camp-mobile",
    });
    const panel = await screen.findByTestId("articulos-detail-derivative-queue");
    expect(panel).toHaveTextContent("x:angle-01");
    expect(within(panel).getByTestId("derivative-action-x:camp-mobile:angle-01")).toBeVisible();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  });

  it("shows useful empty state", async () => {
    renderAuthed({ scheduleItems: [] });
    expect(await screen.findByTestId("articulos-empty")).toBeInTheDocument();
    expect(screen.getByTestId("articulos-empty").textContent).not.toMatch(
      /Campaign/i,
    );
  });

  it("selects article from initialArticleId deep link", async () => {
    renderAuthed({
      scheduleItems: [
        baseScheduleItem({
          itemId: "li-1",
          campaignId: "camp-known",
          title: "Known Article",
        }),
      ],
      initialArticleId: "camp-known",
    });
    expect(
      await screen.findByTestId("articulos-detail-camp-known"),
    ).toBeInTheDocument();
  });

  it("shows not-found framing for missing ID técnico", async () => {
    renderAuthed({
      scheduleItems: [
        baseScheduleItem({ itemId: "li-1", campaignId: "camp-other" }),
      ],
      initialArticleId: "camp-missing",
    });
    expect(await screen.findByTestId("articulos-not-found")).toBeInTheDocument();
    expect(screen.getByTestId("articulos-not-found").textContent).toMatch(
      /camp-missing/,
    );
  });

  it("Action Inbox articulos destination selects the article", async () => {
    const user = userEvent.setup();
    const items = [
      baseScheduleItem({
        itemId: "blog-inc",
        channel: "blog",
        campaignId: "camp-inbox",
        title: "Inbox Article",
        critical: true,
        blocked: true,
        sourceState: "incomplete",
        scheduleEditBlockReason: "stale claim",
        publicationState: "blocked",
      }),
    ];
    const { fetchImpl } = fetchFor({ scheduleItems: items });
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-key");
    const client = new SupervisionApiClient(auth, fetchImpl as typeof fetch);
    render(
      <App
        client={client}
        initialSessionState="authenticated"
        initialWorkArea="inicio"
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("action-inbox-list")).toBeInTheDocument();
    });
    const incomplete = screen.getAllByTestId(
      "action-inbox-item-stale_incomplete_article",
    )[0];
    const activate = within(incomplete).getByTestId("inicio-open-top-priority");
    await user.click(activate);

    expect(await screen.findByTestId("work-area-articulos")).toBeInTheDocument();
    expect(
      await screen.findByTestId("articulos-detail-camp-inbox"),
    ).toBeInTheDocument();
  });

  it("supports narrow viewport smoke for list/detail", async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 390,
    });
    renderAuthed({
      scheduleItems: [
        baseScheduleItem({
          itemId: "li-1",
          campaignId: "camp-mobile",
          title: "Mobile Article",
        }),
      ],
    });
    const row = await screen.findByTestId("articulos-row-camp-mobile");
    await user.click(row);
    expect(screen.getByTestId("articulos-detail-camp-mobile")).toBeInTheDocument();
    expect(screen.getByTestId("articulos-detail-back")).toBeInTheDocument();
  });
});
