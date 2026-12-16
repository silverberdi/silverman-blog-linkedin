/**
 * US-114 — clear responsive operational UX.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import type { ScheduleItem } from "../models/supervision";

const NOW = "2026-08-05T18:00:00Z";

function baseScheduleItem(
  overrides: Partial<ScheduleItem> & Pick<ScheduleItem, "itemId">,
): ScheduleItem {
  return {
    channel: "linkedin",
    campaignId: "camp-ux",
    variantId: "short-provocative",
    title: "UX clarity article",
    audience: null,
    scheduledAtUtc: "2026-08-05T15:00:00Z",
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
    failedRecovery: null,
    actions: ["edit", "defer", "cancel"],
    statusColor: "#66d9c7",
    ...overrides,
  };
}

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
    cadence_conflict: item.cadenceConflict,
    sequence_conflict: item.sequenceConflict,
    sequence_blocking_variant_id: item.sequenceBlockingVariantId,
    failed_recovery: item.failedRecovery,
  };
}

function previewOk() {
  return {
    status: "preview_ok",
    dry_run: true,
    ok: true,
    normalized_filename: "clarity-article.md",
    title: "Clarity Article",
    slug: "clarity-article",
    publication_date: "2026-08-05",
    target_intake_location: "blog-posts/ready",
    selected_strategy: "flow_a_staggered",
    campaign_id: "flow-a-2026-08-05-clarity-article",
    planned_linkedin_schedule: {
      "technical-architect": "2026-08-05T15:00:00Z",
    },
  };
}

function fetchFor(opts?: {
  scheduleItems?: ScheduleItem[];
  onQueue?: (body: Record<string, unknown>) => void;
  onPublish?: (body: Record<string, unknown>) => void;
}) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("pending-supervision")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          observed_at_utc: NOW,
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
          observed_at_utc: NOW,
          read_only: false,
          year: 2026,
          month: 8,
          from_utc: "2026-08-01T00:00:00Z",
          to_utc: "2026-08-31T23:59:59Z",
          linkedin_publication_enabled: true,
          items: (opts?.scheduleItems ?? []).map(dtoFromItem),
          issues: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("/authority-manager/articles/upload/preview")) {
      return new Response(JSON.stringify(previewOk()), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/authority-manager/articles/upload/commit")) {
      return new Response(
        JSON.stringify({
          ...previewOk(),
          status: "committed",
          dry_run: false,
          mode: "process_now",
          ok: true,
          timeline: [
            { step: "generate_image", status: "completed" },
            { step: "schedule_linkedin", status: "completed" },
          ],
          next_safe_step: "Open Calendar and verify scheduled LinkedIn slots.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("/queue-linkedin-publication")) {
      const body = JSON.parse(String(init?.body || "{}"));
      opts?.onQueue?.(body);
      return new Response(
        JSON.stringify({
          status: "completed",
          campaign_id: body.campaign_id,
          variant: body.variant,
          state: "distribution_scheduled",
          publish_state: "failed",
          dry_run: body.dry_run !== false,
          publish_after_utc: body.publish_after_utc,
          errors: [],
          warnings: [],
          metadata_written: false,
          recovery_classification: "uncertain",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("/publish-linkedin-due-variants")) {
      const body = JSON.parse(String(init?.body || "{}"));
      opts?.onPublish?.(body);
      return new Response(
        JSON.stringify({
          status: "completed",
          dry_run: body.dry_run !== false,
          errors: [],
          warnings: [],
          results: [
            {
              campaign_id: body.campaign_id,
              variant: body.variant,
              status: "completed",
              publish_state: "published",
              skipped: false,
              linkedin_post_urn: "urn:li:share:recovered-now",
              published_at: "2026-08-05T18:01:00Z",
              errors: [],
              warnings: [],
            },
          ],
          auto_queue_results: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ status: "ok", drafts: [], gaps: [], items: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
}

function renderConsole(opts?: {
  initialWorkArea?: "inicio" | "articulos" | "calendario";
  scheduleItems?: ScheduleItem[];
  onQueue?: (body: Record<string, unknown>) => void;
  onPublish?: (body: Record<string, unknown>) => void;
}) {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(
    auth,
    fetchFor({
      scheduleItems: opts?.scheduleItems,
      onQueue: opts?.onQueue,
      onPublish: opts?.onPublish,
    }) as typeof fetch,
    "http://worker.test",
  );
  return render(
    <App
      client={client}
      initialSessionState="authenticated"
      initialWorkArea={opts?.initialWorkArea ?? "inicio"}
    />,
  );
}

describe("US-114 operational UX redesign", () => {
  it("turns Inicio into a decision-oriented command center", async () => {
    renderConsole({
      scheduleItems: [
        baseScheduleItem({
          itemId: "failed-post",
          publicationState: "failed",
          sourceState: "failed",
          critical: true,
          title: "Failed publication",
        }),
      ],
    });

    expect(await screen.findByTestId("inicio-hero-badges")).toHaveTextContent(
      /urgente/i,
    );
    expect(screen.getByTestId("inicio-quick-actions")).toHaveTextContent(
      /Subir Markdown/,
    );
    const priority = await screen.findByTestId("inicio-top-priority");
    expect(priority).toHaveTextContent(/Qué pasó/i);
    expect(priority).toHaveTextContent(/Qué hacer ahora/i);
    expect(priority).toHaveTextContent(/Ver detalle/i);
    expect(screen.getByTestId("inicio-ops-counts")).toHaveTextContent(/Fallidas/);
    expect(screen.getByTestId("inicio-ops-counts").textContent).not.toMatch(
      /engagement|reach|impresiones/i,
    );
  });

  it("shows article summary, status badges, and structured problem-solving detail", async () => {
    const user = userEvent.setup();
    renderConsole({
      initialWorkArea: "articulos",
      scheduleItems: [
        baseScheduleItem({
          itemId: "article-blocked",
          campaignId: "camp-ux-blocked",
          title: "Blocked UX Article",
          blocked: true,
          critical: true,
          publicationState: "blocked",
          sourceState: "incomplete_stale",
          scheduleEditBlockReason: "stale execution claim",
        }),
      ],
    });

    expect(await screen.findByTestId("articulos-operational-summary")).toHaveTextContent(
      /Requieren atención/,
    );
    const row = await screen.findByTestId("articulos-row-camp-ux-blocked");
    expect(row).toHaveTextContent(/Procesamiento detenido|Requiere recuperación/);
    await user.click(row);
    const message = await screen.findByTestId("articulos-detail-operational-message");
    expect(message).toHaveTextContent(/Qué pasó/i);
    expect(message).toHaveTextContent(/Qué hacer ahora/i);
    expect(message).toHaveTextContent(/Recovery Center/i);
    expect(message.textContent).not.toMatch(/\bCampaign\b/);
  });

  it("redesigns US-113 upload as a clear stepper with operational messages", async () => {
    const user = userEvent.setup();
    renderConsole({ initialWorkArea: "articulos" });
    await user.click(await screen.findByTestId("articulos-upload-markdown"));

    expect(screen.getByTestId("article-upload-stepper")).toHaveTextContent(/Archivo/);
    expect(screen.getByTestId("article-upload-file-guidance")).toHaveTextContent(
      /Qué pasó/,
    );

    const input = screen.getByTestId("article-upload-file-input");
    await user.upload(input, new File(["ok"], "clarity-article.md", { type: "text/markdown" }));
    await user.click(screen.getByTestId("article-upload-run-preview"));
    expect(await screen.findByTestId("article-upload-preview-guidance")).toHaveTextContent(
      /Markdown validado/,
    );

    await user.click(screen.getByTestId("article-upload-continue-mode"));
    expect(screen.getByTestId("article-upload-mode-guidance")).toHaveTextContent(
      /Ninguna opción publica directamente en vivo en LinkedIn/,
    );
    await user.click(screen.getByTestId("article-upload-mode-process"));
    await user.click(screen.getByTestId("article-upload-dry-run-toggle"));
    await user.click(screen.getByTestId("article-upload-confirm-commit"));

    const result = await screen.findByTestId("article-upload-result-status");
    expect(result).toHaveTextContent(/Qué pasó/i);
    expect(result).toHaveTextContent(/Programado en LinkedIn no significa publicado/i);
    expect(screen.getByTestId("article-upload-timeline")).toHaveTextContent(
      /generate_image/,
    );
  });

  it("shows failed LinkedIn draft evidence before manual recovery requeue", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-08-05T18:00:00Z"));
    const user = userEvent.setup();
    const queueSpy = vi.fn();
    const publishSpy = vi.fn();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    try {
      renderConsole({
        initialWorkArea: "calendario",
        onQueue: queueSpy,
        onPublish: publishSpy,
        scheduleItems: [
          baseScheduleItem({
          itemId: "linkedin:camp-ux:technical-architect",
          campaignId: "camp-ux",
          variantId: "technical-architect",
          title: "Deferring is not avoiding",
          publicationState: "failed",
          sourceState: "failed",
          critical: true,
          scheduleEditable: false,
          scheduleEditBlockReason: "linkedin_supervision_variant_not_pending",
          actions: [],
          failedRecovery: {
            recovery_classification: "uncertain",
            required_confirmation: "linkedin_post_absence_verified",
            last_error_code: "linkedin_publish_api_error",
            http_status: null,
            last_failed_at: "2026-07-30T14:00:01Z",
            retryable: true,
            publication_attempt_count: 1,
            source_public_url:
              "https://silverman.pro/2026/07/10/deferring-is-not-avoiding-it-can-be-architecture/",
            draft_content: "The exact failed LinkedIn draft body",
            draft_unavailable_reason: null,
            artifact_relative_path:
              "linkedin-posts/generated/camp-ux/technical-architect.md",
            derivative_content_sha256: "abc123",
          },
          }),
        ],
      });

    await user.click(await screen.findByTestId("load-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("week-view")).toBeInTheDocument();
    });
    const open = await screen.findByTestId("week-event-chip");
    await user.click(open);
    expect(await screen.findByTestId("event-failed-draft-preview")).toHaveTextContent(
      /exact failed LinkedIn draft body/i,
    );

    await user.click(screen.getByTestId("row-recover-failed"));
    expect(await screen.findByTestId("recover-guidance")).toHaveTextContent(
      /no hará scraping/i,
    );
    expect(screen.getByTestId("recover-draft-preview")).toHaveTextContent(
      /exact failed LinkedIn draft body/i,
    );
    expect(screen.getByTestId("recover-schedule-suggestion")).toHaveTextContent(
      /Sugerencia de reencolado/i,
    );
    expect(screen.getByTestId("schedule-datetime")).toHaveValue(
      "2026-08-05T16:00",
    );

    await user.click(screen.getByTestId("recover-submit"));
    expect(await screen.findByTestId("event-modal-error")).toHaveTextContent(
      /verificaste LinkedIn/i,
    );

    await user.click(screen.getByTestId("recover-confirmation"));
    await user.clear(screen.getByTestId("schedule-datetime"));
    await user.type(screen.getByTestId("schedule-datetime"), "2026-08-06T09:00");
    await user.click(screen.getByTestId("recover-submit"));
      await waitFor(() => {
        expect(queueSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            campaign_id: "camp-ux",
            variant: "technical-architect",
            dry_run: true,
            publish_after_utc: "2026-08-06T14:00:00Z",
            recovery_confirmation: "linkedin_post_absence_verified",
          }),
        );
      });

      await user.click(screen.getByTestId("recover-dry-run"));
      await user.click(screen.getByTestId("recover-publish-now"));
      await waitFor(() => {
        expect(queueSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            campaign_id: "camp-ux",
            variant: "technical-architect",
            dry_run: false,
            recovery_confirmation: "linkedin_post_absence_verified",
          }),
        );
        expect(publishSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            campaign_id: "camp-ux",
            variant: "technical-architect",
            dry_run: false,
            publish_now: true,
          }),
        );
      });
    } finally {
      confirmSpy.mockRestore();
      vi.useRealTimers();
    }
  });
});
