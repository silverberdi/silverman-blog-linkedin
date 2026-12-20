/**
 * US-115 — campaign-level schedule repair from the console.
 */
import { describe, expect, it, vi } from "vitest";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import { REPAIR_CAMPAIGN_SCHEDULE_PATH } from "../api/types";
import { buildLinkedInActionMatrix } from "../models/actionAvailability";
import type { ScheduleItem } from "../models/supervision";

function scheduleItem(partial: Partial<ScheduleItem> = {}): ScheduleItem {
  return {
    itemId: "linkedin:camp-repair:short-provocative",
    channel: "linkedin",
    campaignId: "camp-repair",
    variantId: "short-provocative",
    title: "Blocked sequence target",
    audience: "short-provocative",
    scheduledAtUtc: "2026-08-17T15:02:00Z",
    publicationState: "deferred",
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
    failedRecovery: null,
    actions: [],
    statusColor: "#d6a24a",
    ...partial,
  };
}

describe("US-115 repair campaign schedule action", () => {
  it("shows repair for blocked/deferred LinkedIn campaign items", () => {
    const rows = buildLinkedInActionMatrix({
      item: scheduleItem(),
      hasSupervisionJoin: false,
      canMutate: true,
    });
    const repair = rows.find((row) => row.id === "repair_schedule");

    expect(repair?.available).toBe(true);
    expect(repair?.label).toMatch(/Reparar programación/);
    expect(repair?.reason).toMatch(/campaña completa|secuencia/i);
  });

  it("does not show repair for already live publications", () => {
    const rows = buildLinkedInActionMatrix({
      item: scheduleItem({
        publicationState: "published",
        sourceState: "published",
        linkedinApiPublished: true,
        sequenceConflict: false,
      }),
      hasSupervisionJoin: false,
      canMutate: true,
    });

    expect(rows.find((row) => row.id === "repair_schedule")).toBeUndefined();
  });

  it("posts repair preview/apply requests to the worker endpoint", async () => {
    const auth = new MemoryBearerAuthProvider();
    auth.setTokenForTests("test-token");
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || "{}"));
      return new Response(
        JSON.stringify({
          status: "completed",
          campaign_id: body.campaign_id,
          dry_run: body.dry_run !== false,
          metadata_written: body.dry_run === false,
          targets: [
            {
              campaign_id: body.campaign_id,
              variant_id: "technical-architect",
              publish_state: "pending",
              previous_scheduled_at_utc: "2026-07-25T14:00:00Z",
              proposed_scheduled_at_utc: "2026-08-12T14:00:00Z",
              outcome: "moved",
              reason: "planned",
              errors: [],
            },
          ],
          errors: [],
          warnings: [],
          repair_action: "repair_campaign_schedule",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    const client = new SupervisionApiClient(auth, fetchImpl as typeof fetch);

    const result = await client.repairLinkedInCampaignSchedule({
      campaign_id: "camp-repair",
      dry_run: true,
      actor: "authority-manager-console",
      source: "operator_ui",
      reason: "test",
    });

    expect(fetchImpl).toHaveBeenCalledWith(
      REPAIR_CAMPAIGN_SCHEDULE_PATH,
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("camp-repair"),
      }),
    );
    expect(result.targets[0]?.outcome).toBe("moved");
    expect(result.metadata_written).toBe(false);
  });
});
