/**
 * Operator-facing API error mapping for 401/403/5xx/422 and known US-017 codes.
 * Secrets must never appear in messages or logs.
 */

export const SUPERVISION_ERROR_MESSAGES: Record<string, string> = {
  linkedin_supervision_variant_not_pending:
    "Cannot postpone this state. Only Scheduled (pending) or En espera de envío (queued) can be rescheduled — reload, or use reopen for cancelled.",
  linkedin_supervision_defer_time_invalid:
    "New schedule must be strictly after now in your local time. Pick a future time and try again.",
  linkedin_supervision_defer_duplicate_slot:
    "Another variant in this campaign already uses that exact schedule instant. Pick a different time.",
  linkedin_supervision_defer_saturation:
    "Interim cadence: another campaign variant is already scheduled that local day within 72h. Choose a different day or time outside that window.",
  linkedin_supervision_edit_unchanged:
    "Draft content is unchanged or empty after normalize. Edit was not applied.",
  linkedin_supervision_idempotency_conflict:
    "Idempotency conflict: same key with a different payload.",
  linkedin_supervision_action_not_allowed:
    "Action is not allowed for the current variant state. Reload the item, or use reopen if it is already Cancelled.",
  linkedin_publish_cancel_not_allowed:
    "Cancel is not allowed for this state (for example already Publicada en LinkedIn). Reload the item — Live posts cannot be cancelled from this console.",
  linkedin_publish_not_enabled:
    "LinkedIn publication is not enabled (SILVERMAN_LINKEDIN_PUBLICATION_ENABLED is off). Real publish fails closed — turn enablement on for a controlled real send, or keep Preview. Not Publicada en LinkedIn.",
  linkedin_publish_blocked_sequence:
    "Blocked by sequence: an earlier campaign variant must publish (or leave the awaiting set) first. Wait, cancel/reopen earlier variants, or reload — not Publicada en LinkedIn.",
  linkedin_publish_blocked_cadence:
    "Blocked by audience cadence: another LinkedIn publish in this campaign is too recent. Wait for the cadence window, then retry — not Publicada en LinkedIn.",
  linkedin_publish_blocked_evidence_invalid:
    "Blocked: stored publication evidence is invalid or incomplete. Fix campaign evidence before publishing — not Publicada en LinkedIn.",
  linkedin_publish_config_invalid:
    "LinkedIn publication configuration is invalid. Fix worker LinkedIn settings/credentials, then retry — not Publicada en LinkedIn.",
  linkedin_publish_variant_not_queued:
    "Variant is not in En espera de envío (queued). For Scheduled items use publish now (auto-queue path), or queue first — not Publicada en LinkedIn.",
  linkedin_publish_variant_not_due:
    "Variant is not due yet (safety delay / publish_after). Use publish now only when you intend to bypass timing gates — not Publicada en LinkedIn.",
  linkedin_package_required:
    "Genera primero el paquete de LinkedIn antes de programar su publicación.",
  article_schedule_time_invalid:
    "La fecha de programación ya pasó. Elige una hora futura.",
  linkedin_before_blog:
    "LinkedIn no puede programarse antes que la publicación del blog.",
  article_schedule_invalid_campaign_state:
    "El artículo todavía no está listo para programar LinkedIn. Genera el paquete y vuelve a cargar la tabla.",
  linkedin_schedule_invalid_campaign_state:
    "El artículo todavía no está listo para programar LinkedIn. Genera el paquete y vuelve a cargar la tabla.",
  linkedin_schedule_metadata_mismatch:
    "El artículo ya tiene una programación distinta. Recarga la tabla antes de cambiarla.",
  linkedin_publish_auto_queue_skipped_supervision:
    "Skipped: deferred or supervision exclusion still applies. Publish now does not bypass a deferred future schedule — wait until due or change the schedule.",
  linkedin_publish_auto_queue_skipped_sequence:
    "Skipped: an earlier campaign variant is still awaiting publication. Resolve sequence first — not Publicada en LinkedIn.",
  linkedin_publish_auto_queue_skipped_not_due:
    "Skipped: scheduled time is not due. With publish now this should not apply for non-deferred schedules — reload and retry.",
  linkedin_publish_auto_queue_skipped_state:
    "Skipped: variant state is not eligible to auto-queue (for example already published, failed, or cancelled).",
  linkedin_publish_already_published:
    "Already published — once-only protection preserved the existing URN. Not a new LinkedIn send.",
  linkedin_publish_missing_source_public_url:
    "Missing source public URL on the campaign. Fix campaign metadata, then retry — not Publicada en LinkedIn.",
  linkedin_reopen_not_allowed:
    "This cancelled variant cannot be reopened (recovery cancel or ineligible state). Use the recovery path when applicable — cancel remains irreversible except via reopen for eligible cancellations.",
  calendar_item_not_found: "Calendar item was not found.",
  calendar_schedule_time_invalid:
    "New calendar due time must be after now in your local time. Pick a future time and try again.",
  calendar_schedule_duplicate_slot:
    "Another blog calendar item already occupies that local day (interim 1/day). Choose another day.",
  calendar_schedule_saturation:
    "Target local day is saturated under interim blog density rules. Choose another day.",
  calendar_schedule_unsupported_state:
    "Calendar item status does not allow schedule mutation (published/historical).",
  calendar_schedule_idempotency_conflict:
    "Calendar schedule idempotency conflict: same key with a different payload.",
  calendar_completion_concurrent_update:
    "Calendar changed concurrently. Reload and retry the schedule update.",
  linkedin_supervision_local_day_density:
    "LinkedIn already has 2 publications on this day. Choose another LinkedIn day; Blog capacity is independent.",
  calendar_schedule_local_day_density:
    "Blog capacity is full for this day. LinkedIn capacity is independent; choose another Blog day.",
  x_publication_not_enabled:
    "La publicación en X está apagada. Activa SILVERMAN_X_PUBLICATION_ENABLED solo cuando Buffer esté configurado.",
  x_buffer_api_key_missing:
    "Falta la API key de Buffer. Configura SILVERMAN_BUFFER_API_KEY en el worker.",
  x_buffer_channel_missing:
    "Falta el canal X de Buffer. Configura SILVERMAN_BUFFER_X_CHANNEL_ID.",
  x_buffer_api_error:
    "Buffer no completó la solicitud. Reintenta o revisa el estado del proveedor.",
  x_buffer_content_invalid:
    "Buffer rechazó el contenido. Si el proveedor dice que no puede leer la imagen, valida que x-assets.silverman.pro responda 200 para esa imagen y reintenta.",
  x_buffer_permission_denied:
    "Buffer denegó permisos para este canal X. Revisa el canal conectado y la API key.",
  x_buffer_rate_limited:
    "Buffer aplicó rate limit. Espera unos minutos y reintenta.",
  x_buffer_unauthorized:
    "Buffer rechazó la autenticación. Revisa la API key sin exponerla en consola.",
  x_public_image_url_missing:
    "La publicación X no tiene imagen pública. Revisa la publicación del asset en x-assets.silverman.pro antes de enviar.",
  x_public_image_handoff_failed:
    "No se pudo publicar la imagen X. Revisa el gateway público de assets o la configuración anterior del repo público.",
  x_public_asset_config_invalid:
    "Falta configuración del gateway público de imágenes X. Revisa SILVERMAN_X_PUBLIC_ASSET_* y SILVERMAN_MINIO_*.",
  x_public_asset_bucket_failed:
    "No se pudo preparar el bucket MinIO de imágenes X. Revisa credenciales MinIO y el bucket silverman-x-public.",
  x_public_asset_upload_failed:
    "No se pudo subir la imagen X a MinIO. Reintenta o revisa el estado de MinIO.",
  x_image_generation_failed:
    "No se pudo generar la imagen X. Revisa ComfyUI y vuelve a generar la distribución.",
  x_draft_invalid:
    "El texto X es inválido: debe estar dentro del límite y contener exactamente una URL del blog.",
  x_post_not_publishable:
    "Esta publicación X no está en un estado publicable.",
  x_post_not_due:
    "La publicación X todavía no vence. Usa Publicar ahora solo si quieres enviarla de inmediato.",
  x_schedule_time_invalid:
    "La nueva fecha de X no es válida. Elige una fecha futura en formato correcto.",
  operator_timezone_required:
    "Operator timezone is required. Schedule was not changed.",
  operator_timezone_invalid:
    "Operator timezone is invalid. Schedule was not changed.",
  dependency_cycle:
    "Those dependencies would create a cycle. Remove one of the circular links and try again.",
  dependency_not_found:
    "One of the selected dependencies no longer exists. Reload the backlog and pick again.",
  dependency_self:
    "An item cannot depend on itself. Clear that selection and try again.",
  dependency_duplicate:
    "Dependency list has a duplicate. Remove the duplicate and try again.",
  depends_on_item_ids_invalid:
    "Dependencies are invalid. Select existing backlog items only.",
  queue_rank_invalid:
    "Queue order must be a non-negative whole number.",
  reorder_invalid:
    "Could not reorder the queue. Reload and try again.",
};

const DENSITY_CODES = new Set([
  "linkedin_supervision_local_day_density",
  "calendar_schedule_local_day_density",
]);

const LOCAL_DAY_FULL_PRIMARY =
  "LinkedIn already has 2 publications on this day. Choose another LinkedIn day; Blog capacity is independent.";

const BLOG_DAY_FULL_PRIMARY =
  "Blog capacity is full for this day. LinkedIn capacity is independent; choose another Blog day.";

function densityMessage(code: string): string {
  return code === "calendar_schedule_local_day_density"
    ? BLOG_DAY_FULL_PRIMARY
    : LOCAL_DAY_FULL_PRIMARY;
}

export type ApiErrorKind =
  | "unauthorized"
  | "forbidden"
  | "mutation_denied"
  | "validation"
  | "business"
  | "http"
  | "network"
  | "auth_missing";

export interface ApiError {
  kind: ApiErrorKind;
  message: string;
  httpStatus?: number;
  codes: string[];
}

/**
 * Operator-facing explanation of worker error codes.
 * Density codes prefer the plain human sentence as the primary display
 * (raw codes remain available via ApiError.codes / diagnostics).
 */
export function explainErrorCodes(codes: string[]): string {
  if (!codes.length) {
    return "Request failed without a structured error code.";
  }
  if (codes.some((code) => DENSITY_CODES.has(code))) {
    const densityCode = codes.find((code) => DENSITY_CODES.has(code))!;
    const primary = densityMessage(densityCode);
    const others = codes.filter((code) => !DENSITY_CODES.has(code));
    if (!others.length) {
      return primary;
    }
    const rest = others
      .map((code) => {
        const known = SUPERVISION_ERROR_MESSAGES[code];
        return known ? `${code} — ${known}` : code;
      })
      .join("; ");
    return `${primary} (${rest})`;
  }
  return codes
    .map((code) => {
      const known = SUPERVISION_ERROR_MESSAGES[code];
      return known ? `${code} — ${known}` : code;
    })
    .join("; ");
}

/** Plain-language primary toast text (density → full-day sentence). */
export function explainErrorCodesPlain(codes: string[]): string {
  if (!codes.length) {
    return "Request failed without a structured error code.";
  }
  if (codes.some((code) => DENSITY_CODES.has(code))) {
    const densityCode = codes.find((code) => DENSITY_CODES.has(code))!;
    return densityMessage(densityCode);
  }
  return explainErrorCodes(codes);
}

export function unauthorizedError(): ApiError {
  return {
    kind: "unauthorized",
    message:
      "Unauthorized (401). Session expired or credential rejected. Sign in again and retry.",
    httpStatus: 401,
    codes: [],
  };
}

export function forbiddenError(): ApiError {
  return {
    kind: "forbidden",
    message:
      "Forbidden (403). Authenticated but not authorized for this action. This is not a successful schedule or content change.",
    httpStatus: 403,
    codes: [],
  };
}

export function mutationDeniedError(): ApiError {
  return {
    kind: "mutation_denied",
    message:
      "Read-only session: edit, defer, cancel, reopen, and calendar schedule-update are not allowed.",
    codes: [],
  };
}

export function validationError(detail: string): ApiError {
  return {
    kind: "validation",
    message: detail || "Validation failed (422).",
    httpStatus: 422,
    codes: [],
  };
}

export function businessFailureError(codes: string[]): ApiError {
  return {
    kind: "business",
    message: explainErrorCodes(codes),
    codes,
  };
}

export function httpError(status: number): ApiError {
  if (status >= 500) {
    return {
      kind: "http",
      message: `Servicio no disponible (HTTP ${status}). El worker no completó la solicitud. Abre Diagnóstico para revisar el detalle técnico.`,
      httpStatus: status,
      codes: [],
    };
  }
  return {
    kind: "http",
    message: `La solicitud no se completó (HTTP ${status}). Abre Diagnóstico para revisar el detalle técnico.`,
    httpStatus: status,
    codes: [],
  };
}

export function networkError(reason: string): ApiError {
  return {
    kind: "network",
    message:
      reason ||
      "No se pudo contactar al servicio. Es un problema de disponibilidad, distinto de una falta de autenticación. Abre Diagnóstico para revisar el detalle técnico.",
    codes: [],
  };
}

export function authMissingError(context: "load" | "mutate"): ApiError {
  return {
    kind: "auth_missing",
    message:
      context === "load"
        ? "Se requiere autenticación. Inicia sesión para cargar la supervisión pendiente o la visibilidad de agenda."
        : "Se requiere autenticación antes de editar, posponer, cancelar, reabrir o actualizar la agenda.",
    codes: [],
  };
}

/** Parse FastAPI 422 detail into a short operator message (no secrets). */
export function format422Detail(body: unknown): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string") {
      return `La validación falló (422). Abre Diagnóstico para revisar el detalle: ${detail}`;
    }
    if (
      detail &&
      typeof detail === "object" &&
      "errors" in detail &&
      Array.isArray((detail as { errors: unknown }).errors)
    ) {
      const parts = (detail as { errors: unknown[] }).errors
        .map((item) => {
          if (!item || typeof item !== "object") {
            return null;
          }
          const row = item as {
            field?: unknown;
            code?: unknown;
            message?: unknown;
          };
          if (typeof row.message === "string" && row.message.trim()) {
            return row.message;
          }
          if (typeof row.code === "string" && row.code.trim()) {
            return row.code;
          }
          return null;
        })
        .filter(Boolean);
      if (parts.length) {
        return `La validación falló (422). Abre Diagnóstico para revisar el detalle: ${parts.join("; ")}`;
      }
    }
    if (Array.isArray(detail)) {
      const parts = detail
        .map((item) => {
          if (item && typeof item === "object" && "msg" in item) {
            return String((item as { msg: unknown }).msg);
          }
          return null;
        })
        .filter(Boolean);
      if (parts.length) {
        return `La validación falló (422). Abre Diagnóstico para revisar el detalle: ${parts.join("; ")}`;
      }
    }
  }
  return "La validación falló (422). Abre Diagnóstico para revisar el detalle técnico.";
}
