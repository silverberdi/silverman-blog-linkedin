import type { ScheduleItem } from "./supervision";

/**
 * EventModal “What you can do now” matrix (US-083 / US-084 / US-085 / US-086).
 * Available rows reflect real eligibility; unavailable expected controls stay visible
 * with plain-language reasons.
 */

export type ActionAvailabilityId =
  | "edit"
  | "reschedule"
  | "cancel_pending"
  | "cancel_queued"
  | "reopen"
  | "publish_now"
  | "repair_schedule";

export interface ActionAvailabilityRow {
  id: ActionAvailabilityId;
  label: string;
  available: boolean;
  reason: string;
}

export interface ActionAvailabilityInput {
  item: ScheduleItem;
  /** Pending-supervision join present (required for edit/cancel-pending). */
  hasSupervisionJoin: boolean;
  canMutate: boolean;
  /** Schedule-visibility enablement flag (worker remains authoritative on real publish). */
  linkedinPublicationEnabled?: boolean;
  /** Optional clock for deferred-future checks (tests). */
  nowMs?: number;
}

function blockReasonPlain(code: string | null): string {
  if (!code) {
    return "Schedule cannot be changed for this item. Choose a Scheduled or En-espera-de-envío item, or use reopen for cancelled.";
  }
  if (code === "linkedin_supervision_variant_not_pending") {
    return "Cannot postpone — only Scheduled (pending) or En espera de envío (queued) can be rescheduled. Live, failed, cancelled, or in-flight items need another path (reopen for cancelled).";
  }
  if (code.startsWith("calendar_schedule")) {
    return `Schedule blocked: ${code.replace(/_/g, " ")}. Choose another editable item or fix the calendar status.`;
  }
  return `Schedule blocked: ${code}. Reload the item or choose another local day/time.`;
}

/** Underlying wire publish_state when display state is remapped (e.g. enablement-off → blocked). */
export function linkedInWirePublishState(item: ScheduleItem): string | null {
  if (item.sourceState) {
    return item.sourceState;
  }
  if (
    item.publicationState === "pending" ||
    item.publicationState === "queued" ||
    item.publicationState === "published" ||
    item.publicationState === "cancelled" ||
    item.publicationState === "failed"
  ) {
    return item.publicationState;
  }
  return null;
}

/**
 * Deferred with a future scheduled_at_utc — publish_now must not bypass (worker skips).
 */
export function isDeferredFutureNotDue(
  item: ScheduleItem,
  nowMs: number = Date.now(),
): boolean {
  if (item.publicationState !== "deferred") {
    return false;
  }
  if (!item.scheduledAtUtc) {
    return true;
  }
  const scheduledMs = Date.parse(item.scheduledAtUtc);
  if (Number.isNaN(scheduledMs)) {
    return true;
  }
  return scheduledMs > nowMs;
}

export type PublishNowEligibility =
  | { eligible: true; path: "queued" | "pending" }
  | { eligible: false; reason: string };

/**
 * Whether publish now is a working control for this LinkedIn item (US-086).
 */
export function publishNowEligibility(
  item: ScheduleItem,
  opts: { canMutate: boolean; nowMs?: number } = { canMutate: true },
): PublishNowEligibility {
  const nowMs = opts.nowMs ?? Date.now();
  const isLive =
    item.publicationState === "published" || item.linkedinApiPublished === true;
  if (isLive) {
    return {
      eligible: false,
      reason:
        "No disponible: ya está Publicada en LinkedIn. Publicar ahora no se ofrece para evitar duplicados.",
    };
  }
  if (item.publicationState === "cancelled") {
    return {
      eligible: false,
      reason:
        "No disponible: está cancelada. Primero usa Reabrir y reprogramar; luego publica cuando sea elegible.",
    };
  }
  const wire = linkedInWirePublishState(item);
  if (wire === "failed" || item.publicationState === "failed") {
    return {
      eligible: false,
      reason:
        "No disponible: una publicación fallida requiere recuperación o cancelación; no la trates como Publicada en LinkedIn.",
    };
  }
  if (!item.campaignId || !item.variantId) {
    return {
      eligible: false,
      reason:
        "No disponible: falta identidad de artículo o variante. Actualiza la agenda.",
    };
  }
  if (!opts.canMutate) {
    return {
      eligible: false,
      reason:
        "Bloqueado: esta sesión no puede hacer cambios. Inicia sesión con permiso de mutación y vuelve a intentar.",
    };
  }
  if (item.sequenceConflict) {
    return {
      eligible: false,
      reason:
        "Bloqueado por secuencia: una variante anterior del mismo artículo todavía espera publicación. Abre esa variante y publícala, déjala fallida o cancélala primero. Publicar esta variante sola no libera la cadena.",
    };
  }
  if (isDeferredFutureNotDue(item, nowMs)) {
    return {
      eligible: false,
      reason:
        "No disponible: la hora aplazada todavía no vence. Publicar ahora no salta una agenda aplazada; espera la nueva hora o aplaza de nuevo.",
    };
  }
  if (wire === "queued" || item.publicationState === "queued") {
    return { eligible: true, path: "queued" };
  }
  if (
    wire === "pending" ||
    item.publicationState === "pending" ||
    item.publicationState === "deferred" ||
    item.publicationState === "blocked"
  ) {
    // Enablement-off remaps pending/queued to blocked display; wire state still drives path.
    if (wire === "queued") {
      return { eligible: true, path: "queued" };
    }
    if (wire === "pending" || item.publicationState === "pending" || item.publicationState === "deferred") {
      return { eligible: true, path: "pending" };
    }
    // blocked without pending/queued wire — not a publish-now target
    return {
      eligible: false,
      reason:
        "No disponible: esta publicación no está Programada ni En espera de envío. Actualiza si el estado parece viejo.",
    };
  }
  return {
    eligible: false,
    reason:
      "No disponible: esta publicación no está Programada ni En espera de envío. Actualiza si el estado parece viejo.",
  };
}

/**
 * Build the LinkedIn action availability matrix for an opened EventModal item.
 * Blog items return an empty list (matrix is LinkedIn-only).
 */
export function buildLinkedInActionMatrix(
  input: ActionAvailabilityInput,
): ActionAvailabilityRow[] {
  const { item, hasSupervisionJoin, canMutate } = input;
  if (item.channel !== "linkedin") {
    return [];
  }

  const state = item.publicationState;
  const isLive =
    state === "published" || item.linkedinApiPublished === true;
  const isCancelled = state === "cancelled";
  const wire = linkedInWirePublishState(item);
  const isQueued = wire === "queued" || state === "queued";
  const isPendingLike =
    !isLive &&
    !isCancelled &&
    (state === "pending" ||
      state === "deferred" ||
      state === "blocked" ||
      wire === "pending");
  const canEdit =
    hasSupervisionJoin && item.actions.includes("edit") && isPendingLike && !isQueued;
  const canCancelPending =
    hasSupervisionJoin &&
    item.actions.includes("cancel") &&
    isPendingLike &&
    !isQueued &&
    wire !== "queued";
  const hasCancelIdentity = Boolean(item.campaignId && item.variantId);
  const canCancelQueued = isQueued && hasCancelIdentity;
  const canReopen =
    isCancelled &&
    item.reopenEligible &&
    hasCancelIdentity;

  const rows: ActionAvailabilityRow[] = [];

  // Edit draft — expected for pre-send; omit once cancelled/live (reopen path owns restore).
  if (!isCancelled && !isLive) {
    if (canEdit && canMutate) {
      rows.push({
        id: "edit",
        label: "Editar borrador",
        available: true,
        reason: "Disponible: está en ventana pendiente de supervisión.",
      });
    } else if (canEdit && !canMutate) {
      rows.push({
        id: "edit",
        label: "Editar borrador",
        available: false,
        reason:
          "Bloqueado: esta sesión no puede hacer cambios. Inicia sesión con permiso de mutación.",
      });
    } else {
      rows.push({
        id: "edit",
        label: "Editar borrador",
        available: false,
        reason: isQueued
          ? "No disponible: En espera de envío ya pasó la ventana de edición; no está en vivo en LinkedIn."
          : "No disponible: no está en la ventana pendiente de supervisión.",
      });
    }
  }

  // Postpone / reschedule — deliberate control for Scheduled + En espera de envío (US-084).
  if (!isLive) {
    if (item.scheduleEditable && canMutate) {
      rows.push({
        id: "reschedule",
        label: "Aplazar / reprogramar",
        available: true,
        reason:
          "Disponible: elige una hora local futura y valida o aplica el cambio. No cancela publicaciones en espera.",
      });
    } else if (item.scheduleEditable && !canMutate) {
      rows.push({
        id: "reschedule",
        label: "Aplazar / reprogramar",
        available: false,
        reason:
          "Bloqueado: la agenda es editable, pero esta sesión no puede hacer cambios. Inicia sesión con permiso de mutación.",
      });
    } else {
      rows.push({
        id: "reschedule",
        label: "Aplazar / reprogramar",
        available: false,
        reason: blockReasonPlain(item.scheduleEditBlockReason),
      });
    }
  }

  // Cancel while scheduled (US-017 / US-085) — show for pre-send; omit when cancelled/live.
  if (isPendingLike && !isQueued) {
    if (canCancelPending && canMutate) {
      rows.push({
        id: "cancel_pending",
        label: "Cancelar programada",
        available: true,
        reason:
          "Disponible: cancela con confirmación. Retira la variante antes del envío; no despublica nada en LinkedIn.",
      });
    } else if (canCancelPending && !canMutate) {
      rows.push({
        id: "cancel_pending",
        label: "Cancelar programada",
        available: false,
        reason:
          "Bloqueado: esta sesión no puede hacer cambios. Inicia sesión con permiso de mutación.",
      });
    } else {
      rows.push({
        id: "cancel_pending",
        label: "Cancelar programada",
        available: false,
        reason: "No disponible: falta la unión de supervisión para cancelar.",
      });
    }
  }

  // Cancel while waiting to send — working control via schedule identity (US-085).
  if (isQueued) {
    if (canCancelQueued && canMutate) {
      rows.push({
        id: "cancel_queued",
        label: "Cancelar en espera",
        available: true,
        reason:
          "Disponible: cancela con confirmación. Retira el envío pendiente; no aplaza ni despublica en LinkedIn.",
      });
    } else if (canCancelQueued && !canMutate) {
      rows.push({
        id: "cancel_queued",
        label: "Cancelar en espera",
        available: false,
        reason:
          "Bloqueado: esta sesión no puede hacer cambios. Inicia sesión con permiso de mutación.",
      });
    } else {
      rows.push({
        id: "cancel_queued",
        label: "Cancelar en espera",
        available: false,
        reason:
          "No disponible: falta identidad de artículo o variante para cancelar. Actualiza la agenda.",
      });
    }
  }

  // Reopen — only when cancelled (omit otherwise).
  if (isCancelled) {
    if (canReopen && canMutate) {
      rows.push({
        id: "reopen",
        label: "Reabrir y reprogramar",
        available: true,
        reason:
          "Disponible: reabre y elige una nueva hora local. Vuelve a Programada editable; no queda en cola ni en vivo.",
      });
    } else if (canReopen && !canMutate) {
      rows.push({
        id: "reopen",
        label: "Reabrir y reprogramar",
        available: false,
        reason:
          "Bloqueado: se puede reabrir, pero esta sesión no puede hacer cambios. Inicia sesión con permiso de mutación.",
      });
    } else {
      rows.push({
        id: "reopen",
        label: "Reabrir y reprogramar",
        available: false,
        reason:
          "No disponible: esta cancelación no es elegible para reapertura.",
      });
    }
  }

  // Publish now — working control when eligible (US-086); omit when already Live.
  if (!isLive) {
    const pub = publishNowEligibility(item, {
      canMutate,
      nowMs: input.nowMs,
    });
    if (pub.eligible) {
      const enablementNote =
        input.linkedinPublicationEnabled === false
          ? " La publicación LinkedIn está deshabilitada: un envío real será rechazado por el worker."
          : "";
      const pathNote =
        pub.path === "queued"
          ? "Envía desde En espera de envío."
          : "Encola y envía la publicación programada en una sola acción.";
      rows.push({
        id: "publish_now",
        label: "Publicar ahora",
        available: true,
        reason: `Disponible: abre Publicar ahora y valida o aplica con confirmación. ${pathNote} Es distinto de aplazar o cancelar.${enablementNote}`,
      });
    } else {
      rows.push({
        id: "publish_now",
        label: "Publicar ahora",
        available: false,
        reason: pub.reason,
      });
    }
  }

  const canRepairCampaignSchedule = Boolean(
    item.campaignId &&
      !isLive &&
      !isCancelled &&
      state !== "failed" &&
      (item.sequenceConflict ||
        item.cadenceConflict ||
        state === "deferred" ||
        state === "blocked"),
  );
  if (canRepairCampaignSchedule) {
    rows.push({
      id: "repair_schedule",
      label: "Reparar programación",
      available: canMutate,
      reason: canMutate
        ? "Disponible — revisa y reordena la campaña completa según estrategia. Libera bloqueos de secuencia/cadencia sin publicar en LinkedIn."
        : "Bloqueado — esta sesión no puede cambiar metadata. Inicia sesión con permiso de mutación para reparar la programación.",
    });
  }

  return rows;
}
