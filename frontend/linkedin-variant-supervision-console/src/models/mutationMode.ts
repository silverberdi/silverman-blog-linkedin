/**
 * Preview vs real mutation copy (US-083) — shared across EventModal + ScheduleEditor.
 * Publish-now (US-086) uses dedicated banners/toasts so real mode is not mistaken
 * for “not a LinkedIn live publish.”
 */

export const PREVIEW_CHECKBOX_LABEL =
  "Vista previa: valida sin guardar";

export const PREVIEW_PUBLISH_CHECKBOX_LABEL =
  "Vista previa: valida sin enviar a LinkedIn";

export const REAL_CHECKBOX_HINT =
  "Desmarcado = cambio real; se guarda al confirmar";

export function dryRunModeBanner(dryRun: boolean): string {
  return dryRun
    ? "Modo: vista previa. No se guardará ningún cambio."
    : "Modo: cambio real. Se guardará al confirmar; no publica en LinkedIn por sí solo.";
}

/** US-086 publish-now mode banner (Preview ≠ Live; Real = LinkedIn API send). */
export function publishDryRunModeBanner(dryRun: boolean): string {
  return dryRun
    ? "Modo: vista previa. No se envía a LinkedIn; no debe tratarse como Publicada en LinkedIn."
    : "Modo: publicación real. Enviará a la API de LinkedIn al confirmar.";
}

export function mutationOutcomeToast(
  action: string,
  dryRun: boolean,
  identity: string,
): string {
  const isCancel =
    action === "Cancel" || action.toLowerCase().startsWith("cancel");
  if (dryRun) {
    if (isCancel) {
      return (
        `Vista previa: ${action} validado para ${identity}. ` +
        `No se guardó ningún cambio. No quedó cancelado en real. No está publicado en LinkedIn.`
      );
    }
    return (
      `Vista previa: ${action} validado para ${identity}. ` +
      `No se guardó ningún cambio. No está publicado en LinkedIn.`
    );
  }
  if (isCancel) {
    return (
      `Guardado: cancelación confirmada para ${identity}. ` +
      `La variante quedó cancelada y no se enviará; puedes reabrirla si aplica. No está publicada en LinkedIn.`
    );
  }
  return (
    `Guardado: ${action} confirmado para ${identity}. ` +
    `Metadata actualizada; no equivale a Publicada en LinkedIn.`
  );
}

/** US-086 publish-now outcome toast — preview never claims Live; real includes URN. */
export function publishOutcomeToast(opts: {
  dryRun: boolean;
  identity: string;
  urn: string | null;
}): string {
  if (opts.dryRun) {
    return (
      `Vista previa: publicar ahora validado para ${opts.identity}. ` +
      `No se envió a la API de LinkedIn. No está Publicada en LinkedIn.`
    );
  }
  const urnPart = opts.urn
    ? ` Identidad de publicación (URN): ${opts.urn}.`
    : " Verifica el estado en vivo después de actualizar si no llegó URN.";
  return (
    `Publicada en LinkedIn: envío exitoso para ${opts.identity}.${urnPart}`
  );
}

export function scheduleOutcomeToast(
  dryRun: boolean,
  itemId: string,
  detail: string,
): string {
  if (dryRun) {
    return (
      `Vista previa: cambio de agenda validado para ${itemId}. ` +
      `La agenda no se guardó. No está publicado en LinkedIn.`
    );
  }
  return (
    `Guardado: agenda confirmada para ${itemId}. ${detail} ` +
    `No está publicado en LinkedIn por este cambio.`
  );
}
