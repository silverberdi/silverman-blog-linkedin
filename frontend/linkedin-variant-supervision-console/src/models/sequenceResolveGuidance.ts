import type { ScheduleItem } from "./supervision";

/**
 * US-104 — console resolve guidance for sequence-blocked followers.
 * Consumes US-103 projection fields; does not reimplement sequence evaluation.
 */

export const SEQUENCE_RESOLVE_NEXT_STEP_TITLE =
  "Next step — free the earlier awaiting variant";

/** What releases the chain (US-020). */
export const SEQUENCE_RESOLVE_RELEASES_COPY =
  "What releases the chain: publish the earlier awaiting variant for real (Publicada en LinkedIn with valid evidence), leave it failed, or cancel it (not-yet-Live withdraw).";

/** What does not release the chain. */
export const SEQUENCE_RESOLVE_DOES_NOT_RELEASE_COPY =
  "What does not release the chain: Publish now on this follower alone while the earlier variant still awaits; preview/dry-run of any mutation; postpone/reschedule of the earlier variant while it remains awaiting (pending including deferred, or queued). Cadence replan alone does not free sequence.";

/** Residual guards after sequence may clear. */
export const SEQUENCE_RESOLVE_RESIDUAL_GUARDS_COPY =
  "After sequence clears, enablement, OAuth/config, cadence, density, and timing can still block send — do not assume healthy auto-send solely because sequence cleared.";

export const SEQUENCE_RESOLVE_UNRESOLVED_COPY =
  "The blocking earlier variant is not openable from this loaded schedule model. Clear filters, widen the visible range, or Refresh, then open the earlier awaiting variant and publish or cancel it. Do not invent a mutation target from this follower alone.";

export type SequenceBlockerResolve =
  | { kind: "resolvable"; blocker: ScheduleItem }
  | { kind: "unresolved"; reason: "null_id" | "missing_sibling" };

/**
 * Resolve the US-103 blocking earlier variant in the shared schedule model
 * for the same campaign (match campaignId + variantId).
 */
export function resolveSequenceBlockingSibling(
  items: ScheduleItem[] | undefined | null,
  campaignId: string | null | undefined,
  blockingVariantId: string | null | undefined,
): SequenceBlockerResolve {
  const blockerId =
    typeof blockingVariantId === "string" && blockingVariantId.trim()
      ? blockingVariantId.trim()
      : null;
  if (!blockerId) {
    return { kind: "unresolved", reason: "null_id" };
  }
  if (!campaignId || !items?.length) {
    return { kind: "unresolved", reason: "missing_sibling" };
  }
  const blocker = items.find(
    (row) =>
      row.channel === "linkedin" &&
      row.campaignId === campaignId &&
      row.variantId === blockerId,
  );
  if (!blocker) {
    return { kind: "unresolved", reason: "missing_sibling" };
  }
  return { kind: "resolvable", blocker };
}
