import type { ScheduleItem } from "./supervision";

/**
 * US-104 — console resolve guidance for sequence-blocked followers.
 * Consumes US-103 projection fields; does not reimplement sequence evaluation.
 */

export const SEQUENCE_RESOLVE_NEXT_STEP_TITLE =
  "Siguiente paso — liberar la variante anterior pendiente";

/** What releases the chain (US-020). */
export const SEQUENCE_RESOLVE_RELEASES_COPY =
  "Qué libera la cadena: publicar realmente la variante anterior pendiente (Publicada en LinkedIn con evidencia válida), dejarla fallida o cancelarla si aún no está en vivo.";

/** What does not release the chain. */
export const SEQUENCE_RESOLVE_DOES_NOT_RELEASE_COPY =
  "Qué no libera la cadena: publicar solo esta variante mientras la anterior sigue pendiente; ejecutar una vista previa; aplazar o reprogramar la anterior mientras siga pendiente, aplazada o en cola. Replanificar cadencia por sí solo no libera la secuencia.";

/** Residual guards after sequence may clear. */
export const SEQUENCE_RESOLVE_RESIDUAL_GUARDS_COPY =
  "Después de liberar la secuencia, la habilitación, OAuth/configuración, cadencia, densidad y horario todavía pueden bloquear el envío. No asumas envío sano solo porque la secuencia quedó libre.";

export const SEQUENCE_RESOLVE_UNRESOLVED_COPY =
  "La variante anterior que bloquea no se puede abrir desde la agenda cargada. Limpia filtros, amplía el rango visible o actualiza; luego abre la variante anterior pendiente y publícala o cancélala. No inventes una acción desde esta variante aislada.";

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
