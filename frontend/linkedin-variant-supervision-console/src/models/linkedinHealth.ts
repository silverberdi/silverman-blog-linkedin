/**
 * US-110 — LinkedIn Health / publication readiness aggregation.
 * Frontend-only mapping over safe OAuth status + store signals.
 * MUST NOT surface token cleartext, client secrets, or refresh tokens.
 */
import type { LinkedInOAuthStatusResponse } from "../api/types";
import type { SessionState } from "../api/session";
import type { IntegrationFailureDto } from "../api/types";
import { assertNoFalseExpiryWording } from "./actionInbox";
import type { ScheduleItem } from "./supervision";

export type LinkedInHealthBlockerClass =
  | "operator_session_expired"
  | "linkedin_access_token_expired"
  | "linkedin_refresh_missing_or_expired"
  | "oauth_reauthorization_required"
  | "publication_guard_disabled"
  | "insufficient_permission"
  | "missing_member_urn"
  | "linkedin_api_or_publish_failure";

export type LinkedInHealthSeverity = "ok" | "info" | "warn" | "critical";

export interface LinkedInHealthBlocker {
  id: string;
  classId: LinkedInHealthBlockerClass;
  severity: LinkedInHealthSeverity;
  title: string;
  nextStep: string;
  /** Affected schedule item ids when known. */
  affectedItemIds: string[];
}

export interface LinkedInHealthAffectedPublication {
  itemId: string;
  title: string;
  campaignId: string | null;
  variantId: string | null;
  publicationState: string;
}

export interface LinkedInHealthLastSuccess {
  itemId: string;
  title: string;
  atUtc: string | null;
  linkedinPostUrnPresent: boolean;
}

export interface LinkedInHealthViewModel {
  overallSeverity: LinkedInHealthSeverity;
  overallLabel: string;
  oauthTokenLabel: string;
  memberIdentityLabel: string;
  scopesLabel: string | null;
  publishGuardEnabled: boolean;
  publishGuardLabel: string;
  publishGuardHint: string;
  lastSuccessfulPublication: LinkedInHealthLastSuccess | null;
  blockers: LinkedInHealthBlocker[];
  affectedPublications: LinkedInHealthAffectedPublication[];
  reauthRequired: boolean;
  reauthAvailable: boolean;
  hasLinkedInAuthInboxItems: boolean;
  /** Diagnostic member URN presence only — never secrets. */
  memberUrnPresent: boolean;
  tokenPresent: boolean;
  refreshPresent: boolean;
  accessExpiresAt: string | null;
  refreshExpiresAt: string | null;
}

const REQUIRED_SCOPES = ["openid", "profile", "w_member_social"] as const;

const SECRET_HINT =
  /access_token|refresh_token|client_secret|api[_-]?key|bearer\s+[a-z0-9._\-]+|sk-[a-z0-9]+/i;

const PERMISSION_HINT =
  /insufficient.?permission|permission.?denied|scope|forbidden|w_member_social|unauthorized.?scope/i;

const REAUTH_HINT =
  /reauth|re-auth|oauth.?reauthorization|linkedin_oauth_reauthorization|token.?missing|action_required/i;

export function sanitizeHealthText(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  let out = value;
  out = out.replace(
    /(access_token|refresh_token|client_secret|api[_-]?key)\s*[:=]\s*\S+/gi,
    "$1=[redacted]",
  );
  out = out.replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, "Bearer [redacted]");
  out = out.replace(/sk-[A-Za-z0-9]+/g, "[redacted]");
  return out;
}

export function containsSecretLikePayload(value: unknown): boolean {
  if (value == null) {
    return false;
  }
  if (typeof value === "string") {
    return SECRET_HINT.test(value);
  }
  if (Array.isArray(value)) {
    return value.some((v) => containsSecretLikePayload(v));
  }
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).some(([k, v]) => {
      if (/access_token|refresh_token|client_secret/i.test(k) && v) {
        return true;
      }
      return containsSecretLikePayload(v);
    });
  }
  return false;
}

function isExpiredAt(iso: string | null | undefined, nowMs: number): boolean {
  if (!iso) {
    return false;
  }
  const t = Date.parse(iso);
  return !Number.isNaN(t) && t <= nowMs;
}

function parseScopes(raw: string | null | undefined): string[] {
  if (!raw || !raw.trim()) {
    return [];
  }
  return raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function scopesStatusLabel(scopes: string | null | undefined): string | null {
  if (scopes == null || !String(scopes).trim()) {
    return null;
  }
  const list = parseScopes(scopes);
  const missing = REQUIRED_SCOPES.filter((s) => !list.includes(s));
  if (missing.length === 0) {
    return `Alcances OK: ${list.join(", ")}`;
  }
  return `Alcances incompletos (faltan: ${missing.join(", ")})`;
}

function isLiveLinkedIn(item: ScheduleItem): boolean {
  return (
    item.channel === "linkedin" &&
    (item.linkedinApiPublished === true || item.publicationState === "published")
  );
}

function findLastSuccessfulPublication(
  items: ScheduleItem[],
): LinkedInHealthLastSuccess | null {
  const live = items
    .filter(isLiveLinkedIn)
    .filter((i) => i.linkedinApiPublished || i.linkedinPostUrn)
    .slice()
    .sort((a, b) => {
      const ta = Date.parse(a.scheduledAtUtc ?? "") || 0;
      const tb = Date.parse(b.scheduledAtUtc ?? "") || 0;
      return tb - ta;
    });
  const top = live[0];
  if (!top) {
    return null;
  }
  return {
    itemId: top.itemId,
    title: top.title?.trim() || top.variantId || top.itemId,
    atUtc: top.scheduledAtUtc,
    linkedinPostUrnPresent: Boolean(top.linkedinPostUrn),
  };
}

function collectAffected(
  items: ScheduleItem[],
  failures: IntegrationFailureDto[],
): LinkedInHealthAffectedPublication[] {
  const out: LinkedInHealthAffectedPublication[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    if (item.channel !== "linkedin") {
      continue;
    }
    const bad =
      item.publicationState === "failed" ||
      item.publicationState === "blocked" ||
      item.blocked ||
      item.critical;
    if (!bad || item.linkedinApiPublished) {
      continue;
    }
    if (seen.has(item.itemId)) {
      continue;
    }
    seen.add(item.itemId);
    out.push({
      itemId: item.itemId,
      title: item.title?.trim() || item.variantId || item.itemId,
      campaignId: item.campaignId,
      variantId: item.variantId,
      publicationState: item.publicationState,
    });
  }

  for (const fail of failures) {
    const match = items.find(
      (i) =>
        i.channel === "linkedin" &&
        i.campaignId === fail.campaign_id &&
        (fail.variant_id == null || i.variantId === fail.variant_id),
    );
    if (match && !seen.has(match.itemId)) {
      seen.add(match.itemId);
      out.push({
        itemId: match.itemId,
        title: match.title?.trim() || fail.variant_id || match.itemId,
        campaignId: fail.campaign_id,
        variantId: fail.variant_id,
        publicationState: fail.publish_state || match.publicationState,
      });
    }
  }

  return out;
}

export interface BuildLinkedInHealthInput {
  oauthStatus: LinkedInOAuthStatusResponse | null;
  sessionState: SessionState;
  linkedinPublicationEnabled: boolean | null;
  scheduleItems: ScheduleItem[];
  integrationFailures?: IntegrationFailureDto[];
  hasLinkedInAuthInboxItems?: boolean;
  authorizeAvailable?: boolean;
  nowMs?: number;
}

export function buildLinkedInHealthViewModel(
  input: BuildLinkedInHealthInput,
): LinkedInHealthViewModel {
  const nowMs = input.nowMs ?? Date.now();
  const status = input.oauthStatus;
  const blockers: LinkedInHealthBlocker[] = [];
  const affected = collectAffected(
    input.scheduleItems,
    input.integrationFailures ?? [],
  );
  const affectedIds = affected.map((a) => a.itemId);

  const sessionActionRequired =
    input.sessionState === "expired" ||
    input.sessionState === "anonymous" ||
    input.sessionState === "forbidden";

  if (sessionActionRequired) {
    blockers.push({
      id: "blocker-operator-session",
      classId: "operator_session_expired",
      severity: "critical",
      title:
        input.sessionState === "forbidden"
          ? "Sesión del operador sin permiso"
          : "Sesión del operador expirada o no autenticada",
      nextStep:
        "Inicia sesión de nuevo en Authority Manager (sesión del operador). Esto no reautoriza LinkedIn por sí solo.",
      affectedItemIds: [],
    });
  }

  const tokenPresent = Boolean(status?.token_present);
  const refreshPresent = Boolean(status?.refresh_token_present);
  const accessExpired = isExpiredAt(status?.access_token_expires_at, nowMs);
  const refreshExpired = isExpiredAt(status?.refresh_expires_at, nowMs);
  const errors = (status?.errors ?? []).map(sanitizeHealthText);
  const errorBlob = errors.join(" ");

  const storeConfigured = status?.token_store_configured !== false;
  const reauthFromErrors = REAUTH_HINT.test(errorBlob);
  const permissionFromErrors = PERMISSION_HINT.test(errorBlob);
  const scopes = status?.scopes ?? null;
  const scopeList = parseScopes(scopes);
  const missingRequiredScopes =
    scopeList.length > 0 &&
    REQUIRED_SCOPES.some((s) => !scopeList.includes(s));

  const memberUrn = status?.member_urn?.trim() || "";
  const memberUrnPresent = Boolean(memberUrn);

  if (status) {
    if (tokenPresent && accessExpired) {
      blockers.push({
        id: "blocker-access-expired",
        classId: "linkedin_access_token_expired",
        severity: "critical",
        title: "Token de acceso LinkedIn expirado",
        nextStep: refreshPresent && !refreshExpired
          ? "El refresh puede renovar el acceso; si la publicación falla, usa Reconectar LinkedIn."
          : "Reconecta LinkedIn para obtener un nuevo token de acceso.",
        affectedItemIds: affectedIds,
      });
    }

    if (
      (accessExpired || !tokenPresent) &&
      (!refreshPresent || refreshExpired)
    ) {
      blockers.push({
        id: "blocker-refresh",
        classId: "linkedin_refresh_missing_or_expired",
        severity: "critical",
        title: refreshExpired
          ? "Refresh token LinkedIn expirado"
          : "Refresh token LinkedIn ausente o no usable",
        nextStep: "Reconecta LinkedIn (OAuth) — el refresh no puede renovar el acceso.",
        affectedItemIds: affectedIds,
      });
    }

    const needsReauth =
      reauthFromErrors ||
      !tokenPresent ||
      (accessExpired && (!refreshPresent || refreshExpired)) ||
      (!storeConfigured && status.token_store_configured === false);

    if (needsReauth && !sessionActionRequired) {
      blockers.push({
        id: "blocker-reauth",
        classId: "oauth_reauthorization_required",
        severity: "critical",
        title: "Reautorización OAuth de LinkedIn requerida",
        nextStep:
          input.authorizeAvailable === false
            ? "Completa la reautorización OAuth por el flujo documentado del operador — la consola no puede fingir que LinkedIn quedó conectado."
            : "Usa Reconectar LinkedIn para iniciar el flujo OAuth existente.",
        affectedItemIds: affectedIds,
      });
    }

    if (permissionFromErrors || missingRequiredScopes) {
      blockers.push({
        id: "blocker-permission",
        classId: "insufficient_permission",
        severity: "warn",
        title: "Permisos o alcances LinkedIn insuficientes",
        nextStep:
          "Revisa los alcances OAuth (openid, profile, w_member_social) y reautoriza si hace falta.",
        affectedItemIds: affectedIds,
      });
    }

    if (tokenPresent && !memberUrnPresent) {
      blockers.push({
        id: "blocker-urn",
        classId: "missing_member_urn",
        severity: "critical",
        title: "Falta la identidad de miembro LinkedIn (URN)",
        nextStep:
          "Completa OAuth / configuración de miembro para obtener el URN antes de publicar por API.",
        affectedItemIds: affectedIds,
      });
    }
  }

  const guardEnabled =
    input.linkedinPublicationEnabled ??
    status?.publication_enabled ??
    false;

  if (!guardEnabled) {
    blockers.push({
      id: "blocker-guard",
      classId: "publication_guard_disabled",
      severity: "warn",
      title: "Publicación API deshabilitada",
      nextStep:
        "La guardia SILVERMAN_LINKEDIN_PUBLICATION_ENABLED está off. Esta consola no la activa — contacta operaciones si debe habilitarse. Programada / En espera de envío no significa Publicada en LinkedIn.",
      affectedItemIds: affectedIds,
    });
  }

  const apiFailures = (input.integrationFailures ?? []).filter((f) => {
    const code = f.last_error_code ?? "";
    return (
      code &&
      !REAUTH_HINT.test(code) &&
      !/oauth|token|reauth/i.test(code)
    );
  });
  const failedItems = input.scheduleItems.filter(
    (i) =>
      i.channel === "linkedin" &&
      (i.publicationState === "failed" || i.critical) &&
      !i.linkedinApiPublished,
  );
  if (apiFailures.length > 0 || failedItems.length > 0) {
    blockers.push({
      id: "blocker-api-fail",
      classId: "linkedin_api_or_publish_failure",
      severity: "critical",
      title: "Fallos de API / publicación LinkedIn",
      nextStep:
        "Abre las publicaciones afectadas para ver el estado real y el siguiente paso — no asumas Publicada en LinkedIn.",
      affectedItemIds: affectedIds,
    });
  }

  // Deduplicate by classId keeping first (most specific order already)
  const seenClass = new Set<string>();
  const uniqueBlockers = blockers.filter((b) => {
    if (seenClass.has(b.classId)) {
      return false;
    }
    seenClass.add(b.classId);
    return true;
  });

  for (const b of uniqueBlockers) {
    if (!assertNoFalseExpiryWording(`${b.title} ${b.nextStep}`)) {
      b.title = sanitizeHealthText(b.title);
      b.nextStep = sanitizeHealthText(b.nextStep);
    }
  }

  const reauthRequired = uniqueBlockers.some(
    (b) =>
      b.classId === "oauth_reauthorization_required" ||
      b.classId === "linkedin_access_token_expired" ||
      b.classId === "linkedin_refresh_missing_or_expired",
  );

  let overallSeverity: LinkedInHealthSeverity = "ok";
  for (const b of uniqueBlockers) {
    if (b.severity === "critical") {
      overallSeverity = "critical";
      break;
    }
    if (b.severity === "warn" && overallSeverity === "ok") {
      overallSeverity = "warn";
    }
    if (b.severity === "info" && overallSeverity === "ok") {
      overallSeverity = "info";
    }
  }
  let oauthTokenLabel = "Estado OAuth desconocido";
  if (!status) {
    oauthTokenLabel = "No se pudo cargar el estado OAuth";
  } else if (!tokenPresent) {
    oauthTokenLabel = "Sin token LinkedIn almacenado";
  } else if (accessExpired) {
    oauthTokenLabel = "Token de acceso expirado";
  } else {
    oauthTokenLabel = "Token de acceso presente";
  }

  const memberIdentityLabel = !status
    ? "Identidad de miembro desconocida"
    : memberUrnPresent
      ? "Identidad de miembro presente"
      : "Identidad de miembro ausente (URN)";

  const overallLabel =
    overallSeverity === "ok"
      ? "LinkedIn listo para publicación API (según evidencias)"
      : overallSeverity === "warn"
        ? "LinkedIn con advertencias de preparación"
        : "LinkedIn no listo — hay bloqueos";

  return {
    overallSeverity,
    overallLabel,
    oauthTokenLabel,
    memberIdentityLabel,
    scopesLabel: scopesStatusLabel(scopes),
    publishGuardEnabled: Boolean(guardEnabled),
    publishGuardLabel: guardEnabled
      ? "Publicación automática/API habilitada"
      : "Publicación API deshabilitada",
    publishGuardHint:
      "Programada o En espera de envío no significa Publicada en LinkedIn. Esta vista no cambia la guardia de publicación.",
    lastSuccessfulPublication: findLastSuccessfulPublication(input.scheduleItems),
    blockers: uniqueBlockers,
    affectedPublications: affected,
    reauthRequired,
    reauthAvailable: input.authorizeAvailable !== false && reauthRequired,
    hasLinkedInAuthInboxItems: Boolean(input.hasLinkedInAuthInboxItems),
    memberUrnPresent,
    tokenPresent,
    refreshPresent,
    accessExpiresAt: status?.access_token_expires_at ?? null,
    refreshExpiresAt: status?.refresh_expires_at ?? null,
  };
}
