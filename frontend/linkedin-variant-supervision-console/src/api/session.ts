/**
 * Operator-facing session states (US-040D).
 *
 * Derived at the auth/client boundary — list / calendar / ScheduleEditor
 * consume capabilities and banners, not raw HTTP status parsing.
 */

import type { ApiError } from "./errors";

export type SessionState =
  | "anonymous"
  | "authenticated"
  | "expired"
  | "forbidden"
  | "service_unavailable";

export interface SessionCapabilities {
  canRead: boolean;
  canMutate: boolean;
}

/**
 * On-demand ADR / pending-≠-LinkedIn-API-published honesty (US-100).
 * Not rendered as permanent authenticated chrome — account menu / diagnostics.
 */
export function sessionHonestyDetailText(options?: {
  googleAuthEnabled?: boolean;
}): string {
  return sessionBannerText("authenticated", options);
}

/** Initials for compact account chrome (US-100). */
export function accountInitials(email: string | null | undefined): string {
  if (!email || !email.trim()) {
    return "OP";
  }
  const local = email.trim().split("@")[0] ?? "";
  const parts = local.split(/[._+\-]+/).filter(Boolean);
  if (parts.length >= 2) {
    const a = parts[0]![0];
    const b = parts[1]![0];
    if (a && b) {
      return `${a}${b}`.toUpperCase();
    }
  }
  const alnum = local.replace(/[^a-zA-Z0-9]/g, "");
  if (alnum.length >= 2) {
    return alnum.slice(0, 2).toUpperCase();
  }
  if (alnum.length === 1) {
    return alnum.toUpperCase();
  }
  return "OP";
}

/** Operator copy for each session state (qualified language; no LinkedIn API published claim). */
export function sessionBannerText(
  state: SessionState,
  options?: { googleAuthEnabled?: boolean },
): string {
  const google = Boolean(options?.googleAuthEnabled);
  switch (state) {
    case "anonymous":
      return google
        ? "Sesión no iniciada. Inicia sesión con Google para cargar pendientes y programación. Solo las cuentas permitidas pueden operar."
        : "Sesión no iniciada. Ingresa la credencial del worker para esta sesión del navegador y cargar pendientes/programación.";
    case "authenticated":
      return google
        ? "Sesión iniciada con una cuenta Google permitida. Las acciones usan el worker por HTTP según ADR-0001. Pendiente/en cola no equivale a publicado en LinkedIn."
        : "Sesión iniciada para este navegador. Las acciones usan el worker por HTTP según ADR-0001. Pendiente/en cola no equivale a publicado en LinkedIn.";
    case "expired":
      return (
        "Sesión expirada. Inicia sesión de nuevo para continuar. La lista/calendario puede estar desactualizada; los borradores sin guardar permanecen en memoria."
      );
    case "forbidden":
      return google
        ? "Acceso no permitido: tu cuenta Google no está en la lista de operadores autorizados."
        : "Acceso no permitido: la credencial fue reconocida, pero el worker rechazó la autorización.";
    case "service_unavailable":
      return (
        "Servicio no disponible: el worker no respondió correctamente. Intenta de nuevo cuando el servicio esté accesible."
      );
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

export function sessionBannerKind(
  state: SessionState,
): "info" | "ok" | "warn" | "error" {
  switch (state) {
    case "authenticated":
      return "ok";
    case "anonymous":
      return "info";
    case "expired":
    case "forbidden":
      return "warn";
    case "service_unavailable":
      return "error";
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

/**
 * Map a typed API error to a session state.
 * Returns null when the error is not session-related (e.g. 422 validation).
 */
export function sessionStateFromApiError(err: ApiError): SessionState | null {
  switch (err.kind) {
    case "auth_missing":
      return "anonymous";
    case "unauthorized":
      return "expired";
    case "forbidden":
      return "forbidden";
    case "mutation_denied":
      // Read-only capability — keep authenticated identity if already signed in;
      // caller decides whether to change session. Prefer leaving session alone.
      return null;
    case "network":
      return "service_unavailable";
    case "http":
      if (err.httpStatus != null && err.httpStatus >= 500) {
        return "service_unavailable";
      }
      return null;
    default:
      return null;
  }
}

/** Effective UI capabilities from provider + session. */
export function effectiveCapabilities(
  providerCanRead: boolean,
  providerCanMutate: boolean,
  session: SessionState,
): SessionCapabilities {
  if (session === "anonymous" || session === "expired") {
    return { canRead: false, canMutate: false };
  }
  if (session === "forbidden") {
    return { canRead: providerCanRead, canMutate: false };
  }
  // authenticated or service_unavailable: honor provider capabilities
  return {
    canRead: providerCanRead,
    canMutate: providerCanMutate && session === "authenticated",
  };
}
