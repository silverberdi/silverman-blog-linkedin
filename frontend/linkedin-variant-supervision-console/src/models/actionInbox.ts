/**
 * US-107 — Action Inbox aggregation (frontend-only; no new publication truth).
 */
import {
  OPERATOR_ATTENTION_LABEL,
  OPERATOR_ENTITY,
} from "./operatorLabels";
import {
  publicationStateLabel,
  type ScheduleItem,
  type SupervisionSnapshot,
} from "./supervision";
import type {
  FlowBPendingDraftSummary,
  IntegrationFailureDto,
  SupervisionIssueDto,
} from "../api/types";
import type { SessionState } from "../api/session";
import type { WorkArea } from "./workArea";

export type ActionInboxType =
  | "critical_failure"
  | "linkedin_auth_token"
  | "blocked_publication"
  | "due_sequence_cadence"
  | "stale_incomplete_article"
  | "hidden_critical"
  | "ai_draft_approval"
  | "calendar_gap";

export type ActionInboxSeverity =
  | "critical"
  | "high"
  | "medium"
  | "low";

export type ActionInboxDestinationKind =
  | "publication"
  | "calendar_day"
  | "drafts_ia"
  | "backlog"
  | "articulos"
  | "sistema_recovery"
  | "sistema_linkedin_health"
  | "show_hidden_critical";

export interface ActionInboxDestination {
  kind: ActionInboxDestinationKind;
  workArea?: WorkArea;
  itemId?: string;
  dayKey?: string;
  campaignId?: string;
  /** US-112 — Flow B draft_id when inbox targets Drafts IA. */
  draftId?: string;
}

export interface ActionInboxItem {
  id: string;
  type: ActionInboxType;
  severity: ActionInboxSeverity;
  title: string;
  reason: string;
  entityLabel: string;
  observedAt: string | null;
  nextStep: string;
  destination: ActionInboxDestination;
  /** US-122 normalized alarm metadata for rendering, routing and audit. */
  evidence?: string;
  affectedEntity?: string;
  channel?: "blog" | "linkedin" | "x" | "system";
  route?: string;
  action?: string;
}

export interface CalendarGapDayInput {
  local_date: string;
  weekday?: string;
  coverage_count?: number;
}

export interface BuildActionInboxInput {
  scheduleItems: readonly ScheduleItem[];
  integrationFailures?: readonly IntegrationFailureDto[];
  scheduleIssues?: readonly SupervisionIssueDto[];
  pendingIssues?: readonly SupervisionIssueDto[];
  hiddenCriticalCount: number;
  pendingDrafts?: readonly FlowBPendingDraftSummary[];
  calendarGaps?: readonly CalendarGapDayInput[];
  linkedinPublicationEnabled?: boolean | null;
  sessionState?: SessionState;
  nowMs?: number;
  observedAtUtc?: string | null;
}

/** Highest-risk first (design D3). Lower rank = higher priority. */
export const ACTION_TYPE_RANK: Record<ActionInboxType, number> = {
  critical_failure: 0,
  linkedin_auth_token: 1,
  blocked_publication: 2,
  due_sequence_cadence: 3,
  stale_incomplete_article: 4,
  hidden_critical: 5,
  ai_draft_approval: 6,
  calendar_gap: 7,
};

export const SEVERITY_RANK: Record<ActionInboxSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const SEVERITY_LABEL: Record<ActionInboxSeverity, string> = {
  critical: "Crítico",
  high: "Alto",
  medium: "Medio",
  low: "Bajo",
};

const TOKEN_HINT =
  /oauth|token|reauth|re-auth|unauthorized|expired.?token|linkedin.?auth|refresh.?token/i;

const INCOMPLETE_HINT =
  /incomplete|stale|procesamiento|recovery|detenido|stuck|claim/i;

function entityPublication(item: ScheduleItem): string {
  const entity =
    item.channel === "x"
      ? OPERATOR_ENTITY.xPublication
      : OPERATOR_ENTITY.linkedInPublication;
  const title = item.title?.trim();
  if (title) {
    return `${entity}: ${title}`;
  }
  if (item.variantId) {
    return `${entity} (${item.variantId})`;
  }
  return entity;
}

function entityArticle(campaignId: string | null): string {
  if (campaignId) {
    return `${OPERATOR_ENTITY.article} (${campaignId})`;
  }
  return OPERATOR_ENTITY.article;
}

function looksLikeLinkedInTokenProblem(
  code: string | null | undefined,
  extra?: string | null,
): boolean {
  const blob = `${code ?? ""} ${extra ?? ""}`;
  return TOKEN_HINT.test(blob);
}

function looksLikeIncomplete(reason: string | null | undefined): boolean {
  return Boolean(reason && INCOMPLETE_HINT.test(reason));
}

function isNotYetLiveLinkedIn(item: ScheduleItem): boolean {
  return (
    item.channel === "linkedin" &&
    !item.linkedinApiPublished &&
    item.publicationState !== "published" &&
    item.publicationState !== "cancelled" &&
    item.publicationState !== "completed"
  );
}

function isNotYetLiveX(item: ScheduleItem): boolean {
  return (
    item.channel === "x" &&
    item.publicationState !== "published" &&
    item.publicationState !== "cancelled" &&
    item.publicationState !== "completed"
  );
}

function isDueOrPast(item: ScheduleItem, nowMs: number): boolean {
  if (!item.scheduledAtUtc) {
    return false;
  }
  const t = Date.parse(item.scheduledAtUtc);
  return !Number.isNaN(t) && t <= nowMs;
}

export function compareActionInboxItems(
  a: ActionInboxItem,
  b: ActionInboxItem,
): number {
  const sev = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
  if (sev !== 0) {
    return sev;
  }
  const type = ACTION_TYPE_RANK[a.type] - ACTION_TYPE_RANK[b.type];
  if (type !== 0) {
    return type;
  }
  const aObs = a.observedAt ? Date.parse(a.observedAt) : 0;
  const bObs = b.observedAt ? Date.parse(b.observedAt) : 0;
  return bObs - aObs;
}

/**
 * Session expiry copy must never claim campaign/article expiry
 * or LinkedIn token expiry.
 */
export function sessionExpiryInboxWording(sessionState: SessionState): string {
  if (sessionState === "expired") {
    return "Tu sesión de operador expiró. Vuelve a iniciar sesión para continuar.";
  }
  if (sessionState === "anonymous") {
    return "No hay sesión de operador activa. Inicia sesión para ver y actuar.";
  }
  if (sessionState === "forbidden") {
    return "Sesión de operador no autorizada. Usa una cuenta permitida.";
  }
  if (sessionState === "service_unavailable") {
    return "El servicio no está disponible. Reintenta cuando el worker responda.";
  }
  return "Sesión de operador autenticada.";
}

export function linkedInTokenInboxWording(): {
  title: string;
  reason: string;
  nextStep: string;
} {
  return {
    title: "LinkedIn requiere reautorización",
    reason:
      "El acceso OAuth/token de LinkedIn necesita atención. No confundir con la sesión del operador ni con un artículo detenido.",
    nextStep: "Revisa LinkedIn Health / Sistema y completa la reautorización de LinkedIn.",
  };
}

export function incompleteArticleInboxWording(): {
  title: string;
  reason: string;
} {
  return {
    title: OPERATOR_ATTENTION_LABEL.processingStopped,
    reason: `${OPERATOR_ATTENTION_LABEL.needsAttention}: el procesamiento del ${OPERATOR_ENTITY.article.toLowerCase()} está incompleto o detenido — no uses el término de caducidad de campaña.`,
  };
}

/** Rejects affirmative false-expiry claims; allows explicit negation copy. */
export function assertNoFalseExpiryWording(text: string): boolean {
  if (/no\s+(es|seas|uses).{0,40}(campaign\s+expired|artículo\s+caducad|campaña\s+expir)/i.test(text)) {
    return true;
  }
  if (/no\s+confundir.{0,40}sesión/i.test(text)) {
    return !/campaign\s+expired|artículo\s+caducad|campaña\s+expir/i.test(text);
  }
  return !/campaign\s+expired|artículo\s+caducad|campaña\s+expir/i.test(text);
}

export function buildActionInboxItems(
  input: BuildActionInboxInput,
): ActionInboxItem[] {
  const nowMs = input.nowMs ?? Date.now();
  const observedFallback = input.observedAtUtc ?? null;
  const items: ActionInboxItem[] = [];
  const seen = new Set<string>();

  function push(item: ActionInboxItem) {
    if (seen.has(item.id)) {
      return;
    }
    seen.add(item.id);
    const destination = item.destination;
    const channel = destination.kind.includes("linkedin")
      ? "linkedin"
      : destination.kind === "publication"
        ? "system"
        : destination.kind === "articulos"
          ? "blog"
          : "system";
    items.push({
      ...item,
      evidence: item.evidence ?? item.reason,
      affectedEntity: item.affectedEntity ?? item.entityLabel,
      channel: item.channel ?? channel,
      route: item.route ?? destination.workArea ?? "inicio",
      action: item.action ?? item.nextStep,
    });
  }

  // 1) Critical failures (schedule + integration)
  for (const item of input.scheduleItems) {
    if (
      (item.channel === "linkedin" || item.channel === "x") &&
      (item.publicationState === "failed" || item.critical)
    ) {
      const channelLabel =
        item.channel === "x"
          ? OPERATOR_ENTITY.xPublication.toLowerCase()
          : OPERATOR_ENTITY.linkedInPublication.toLowerCase();
      push({
        id: `critical:${item.itemId}`,
        type: "critical_failure",
        severity: "critical",
        title: `Fallida: ${item.title?.trim() || item.variantId || "publicación"}`,
        reason: `La ${channelLabel} está en estado ${publicationStateLabel(item.publicationState, item.linkedinApiPublished, item.channel)} y requiere atención.`,
        entityLabel: entityPublication(item),
        observedAt: item.scheduledAtUtc ?? observedFallback,
        nextStep:
          item.channel === "x"
            ? "Abre el detalle para revisar el texto, imagen, agenda y evidencia Buffer antes de reintentar."
            : "Abre el detalle de la publicación para revisar el fallo y el siguiente paso seguro.",
        destination: {
          kind: "publication",
          workArea: "calendario",
          itemId: item.itemId,
        },
      });
    }
  }

  for (const fail of input.integrationFailures ?? []) {
    const code = fail.last_error_code ?? "";
    if (looksLikeLinkedInTokenProblem(code)) {
      continue; // handled as linkedin_auth_token
    }
    const id = `integration:${fail.campaign_id}:${fail.variant_id}`;
    push({
      id,
      type: "critical_failure",
      severity: "critical",
      title: "Fallo de integración LinkedIn",
      reason:
        "Hay un fallo de integración asociado a una publicación. Revisa el detalle sin tratarlo como Publicada en LinkedIn.",
      entityLabel: fail.variant_id
        ? `${OPERATOR_ENTITY.linkedInPublication} (${fail.variant_id})`
        : entityArticle(fail.campaign_id),
      observedAt: observedFallback,
      nextStep: "Abre LinkedIn / detalle de la publicación afectada y confirma el estado real.",
      destination: {
        kind: "publication",
        workArea: "calendario",
        campaignId: fail.campaign_id,
      },
    });
  }

  // 2) LinkedIn auth/token
  let tokenSurfaced = false;
  for (const fail of input.integrationFailures ?? []) {
    if (looksLikeLinkedInTokenProblem(fail.last_error_code)) {
      const copy = linkedInTokenInboxWording();
      push({
        id: `linkedin-token:${fail.campaign_id}:${fail.variant_id}`,
        type: "linkedin_auth_token",
        severity: "critical",
        title: copy.title,
        reason: copy.reason,
        entityLabel: "LinkedIn OAuth / token",
        observedAt: observedFallback,
        nextStep: copy.nextStep,
        destination: { kind: "sistema_linkedin_health", workArea: "sistema" },
      });
      tokenSurfaced = true;
    }
  }
  for (const item of input.scheduleItems) {
    if (
      isNotYetLiveLinkedIn(item) &&
      looksLikeLinkedInTokenProblem(item.scheduleEditBlockReason)
    ) {
      const copy = linkedInTokenInboxWording();
      push({
        id: `linkedin-token-item:${item.itemId}`,
        type: "linkedin_auth_token",
        severity: "critical",
        title: copy.title,
        reason: copy.reason,
        entityLabel: entityPublication(item),
        observedAt: item.scheduledAtUtc ?? observedFallback,
        nextStep: copy.nextStep,
        destination: { kind: "sistema_linkedin_health", workArea: "sistema" },
      });
      tokenSurfaced = true;
    }
  }
  void tokenSurfaced;

  // 3) Blocked publications
  for (const item of input.scheduleItems) {
    if (
      (isNotYetLiveLinkedIn(item) || isNotYetLiveX(item)) &&
      (item.blocked || item.publicationState === "blocked")
    ) {
      push({
        id: `blocked:${item.itemId}`,
        type: "blocked_publication",
        severity: "high",
        title: `${OPERATOR_ATTENTION_LABEL.blocked}: ${item.title?.trim() || item.variantId || "publicación"}`,
        reason:
          item.channel === "x"
            ? `La publicación X está bloqueada (${publicationStateLabel(item.publicationState, item.linkedinApiPublished, "x")}) y Buffer no recibirá este post hasta resolver credenciales, canal o imagen pública.`
            : `La publicación está bloqueada (${publicationStateLabel(item.publicationState)}) y no puede enviarse hasta resolver el bloqueo.`,
        entityLabel: entityPublication(item),
        observedAt: item.scheduledAtUtc ?? observedFallback,
        nextStep:
          item.channel === "x"
            ? "Abre el detalle de X para revisar texto, imagen, enlace público y estado Buffer."
            : "Abre el detalle de la publicación para ver el motivo y la acción disponible.",
        destination: {
          kind: "publication",
          workArea: "calendario",
          itemId: item.itemId,
        },
      });
    }
  }

  for (const item of input.scheduleItems) {
    if (
      isNotYetLiveX(item) &&
      isDueOrPast(item, nowMs) &&
      (item.publicationState === "pending" ||
        item.publicationState === "queued" ||
        item.publicationState === "planned")
    ) {
      push({
        id: `x-due-not-sent:${item.itemId}`,
        type: "due_sequence_cadence",
        severity: "high",
        title: "X vencida y aún no enviada",
        reason:
          "La publicación X ya cumplió su horario en Silverman, pero no tiene evidencia de publicación Buffer/X.",
        entityLabel: entityPublication(item),
        observedAt: item.scheduledAtUtc ?? observedFallback,
        nextStep:
          "Abre el detalle para publicar ahora, reprogramar o cancelar sin tocar LinkedIn.",
        destination: {
          kind: "publication",
          workArea: "calendario",
          itemId: item.itemId,
        },
      });
    }
  }

  // 4) Due / sequence / cadence blockers
  for (const item of input.scheduleItems) {
    if (!isNotYetLiveLinkedIn(item)) {
      continue;
    }
    if (item.sequenceConflict || item.cadenceConflict) {
      const due = isDueOrPast(item, nowMs);
      const actionableConflict =
        due || item.blocked || item.critical || item.publicationState === "blocked";
      if (!actionableConflict) {
        continue;
      }
      const kindLabel = item.sequenceConflict
        ? "secuencia"
        : "cadencia";
      push({
        id: `blocker:${item.itemId}:${item.sequenceConflict ? "seq" : "cad"}`,
        type: "due_sequence_cadence",
        severity: due || item.blocked || item.critical ? "high" : "medium",
        title: due
          ? `Bloqueo de ${kindLabel} (vencida)`
          : `Bloqueo de ${kindLabel}`,
        reason: item.sequenceConflict
          ? "El envío está bloqueado por secuencia: una variante anterior del mismo artículo aún espera publicación."
          : "El envío choca con la regla de cadencia (72h). No está Publicada en LinkedIn.",
        entityLabel: entityPublication(item),
        observedAt: item.scheduledAtUtc ?? observedFallback,
        nextStep: item.sequenceConflict
          ? "Abre la publicación y resuelve la variante que bloquea la secuencia."
          : "Abre la publicación para aplazar, replanificar o revisar la cadencia.",
        destination: {
          kind: "publication",
          workArea: "calendario",
          itemId: item.itemId,
        },
      });
    } else if (
      isDueOrPast(item, nowMs) &&
      (item.publicationState === "pending" ||
        item.publicationState === "queued")
    ) {
      push({
        id: `due-not-sent:${item.itemId}`,
        type: "due_sequence_cadence",
        severity: "high",
        title: "Vencida y aún no enviada",
        reason: `La publicación está ${publicationStateLabel(item.publicationState)} con horario vencido — En espera de envío no significa Publicada en LinkedIn.`,
        entityLabel: entityPublication(item),
        observedAt: item.scheduledAtUtc ?? observedFallback,
        nextStep: "Abre el detalle para publicar ahora, cancelar o corregir el horario.",
        destination: {
          kind: "publication",
          workArea: "calendario",
          itemId: item.itemId,
        },
      });
    }
  }

  // 5) Stale / incomplete articles (evidenced only)
  const issuePools = [
    ...(input.scheduleIssues ?? []),
    ...(input.pendingIssues ?? []),
  ];
  for (const issue of issuePools) {
    if (!looksLikeIncomplete(issue.reason)) {
      continue;
    }
    const copy = incompleteArticleInboxWording();
    const campaignId = issue.identifier;
    push({
      id: `incomplete:${issue.source}:${campaignId ?? issue.reason}`,
      type: "stale_incomplete_article",
      severity: "medium",
      title: copy.title,
      reason: copy.reason,
      entityLabel: entityArticle(campaignId),
      observedAt: observedFallback,
      nextStep: "Abre Artículos o Sistema (Recovery) para inspeccionar el estado detenido.",
      destination: {
        kind: "sistema_recovery",
        workArea: "sistema",
        campaignId: campaignId ?? undefined,
      },
    });
  }
  for (const item of input.scheduleItems) {
    if (
      item.channel === "blog" &&
      (item.critical || item.blocked) &&
      looksLikeIncomplete(item.scheduleEditBlockReason ?? item.sourceState)
    ) {
      const copy = incompleteArticleInboxWording();
      push({
        id: `incomplete-blog:${item.itemId}`,
        type: "stale_incomplete_article",
        severity: "medium",
        title: copy.title,
        reason: copy.reason,
        entityLabel: entityArticle(item.campaignId),
        observedAt: item.scheduledAtUtc ?? observedFallback,
        nextStep: "Abre Artículos para revisar el pipeline del artículo.",
        destination: {
          kind: "articulos",
          workArea: "articulos",
          campaignId: item.campaignId ?? undefined,
        },
      });
    }
  }

  // 6) Hidden by filters
  if (input.hiddenCriticalCount > 0) {
    const n = input.hiddenCriticalCount;
    push({
      id: "hidden-critical",
      type: "hidden_critical",
      severity: "critical",
      title:
        n === 1
          ? "1 fallo crítico oculto por filtros"
          : `${n} fallos críticos ocultos por filtros`,
      reason:
        "Hay fallos críticos fuera de la vista filtrada actual. No necesitas saber qué filtro los oculta.",
      entityLabel: "Filtros activos",
      observedAt: observedFallback,
      nextStep: "Mostrar críticos / restablecer filtros desde Inicio.",
      destination: { kind: "show_hidden_critical" },
    });
  }

  // 7) AI drafts waiting approval
  for (const draft of input.pendingDrafts ?? []) {
    const status = String(draft.status ?? "");
    if (
      status === "pending_approval" ||
      status === "pending_approval_image_failed" ||
      status.startsWith("pending_approval")
    ) {
      push({
        id: `draft:${draft.draft_id}`,
        type: "ai_draft_approval",
        severity: "low",
        title: `Borrador IA pendiente: ${draft.title || draft.slug}`,
        reason: "Un borrador de Flow B espera aprobación del operador.",
        entityLabel: `Drafts IA: ${draft.slug}`,
        observedAt: draft.generated_at_utc ?? observedFallback,
        nextStep: "Abre Drafts IA para aprobar, rechazar o revisar el borrador.",
        destination: {
          kind: "drafts_ia",
          workArea: "drafts-ia",
          draftId: draft.draft_id,
        },
      });
    }
  }

  // 8) Calendar gaps
  for (const gap of input.calendarGaps ?? []) {
    push({
      id: `gap:${gap.local_date}`,
      type: "calendar_gap",
      severity: "low",
      title: `Hueco de calendario: ${gap.local_date}`,
      reason:
        "No hay cobertura LinkedIn planificada ese día en la ventana detectada (sensor de huecos).",
      entityLabel: `Calendario ${gap.local_date}`,
      observedAt: observedFallback,
      nextStep: "Abre el día en Calendario o Drafts IA / Backlog según el plan editorial.",
      destination: {
        kind: "calendar_day",
        workArea: "calendario",
        dayKey: gap.local_date,
      },
    });
  }

  return items.sort(compareActionInboxItems);
}

export function nextScheduledPublications(
  scheduleItems: readonly ScheduleItem[],
  options?: { nowMs?: number; limit?: number },
): ScheduleItem[] {
  const nowMs = options?.nowMs ?? Date.now();
  const limit = options?.limit ?? 5;
  return scheduleItems
    .filter(
      (item) =>
        item.channel === "linkedin" &&
        !item.linkedinApiPublished &&
        (item.publicationState === "pending" ||
          item.publicationState === "queued") &&
        item.scheduledAtUtc != null &&
        Date.parse(item.scheduledAtUtc) >= nowMs,
    )
    .sort(
      (a, b) =>
        Date.parse(a.scheduledAtUtc!) - Date.parse(b.scheduledAtUtc!),
    )
    .slice(0, limit);
}

export function buildActionInboxFromSnapshots(args: {
  scheduleItems: readonly ScheduleItem[];
  snapshot: SupervisionSnapshot | null;
  hiddenCriticalCount: number;
  pendingDrafts?: readonly FlowBPendingDraftSummary[];
  calendarGaps?: readonly CalendarGapDayInput[];
  sessionState?: SessionState;
  nowMs?: number;
}): ActionInboxItem[] {
  return buildActionInboxItems({
    scheduleItems: args.scheduleItems,
    integrationFailures: args.snapshot?.integrationFailures,
    pendingIssues: args.snapshot?.issues,
    hiddenCriticalCount: args.hiddenCriticalCount,
    pendingDrafts: args.pendingDrafts,
    calendarGaps: args.calendarGaps,
    linkedinPublicationEnabled: args.snapshot?.linkedinPublicationEnabled,
    sessionState: args.sessionState,
    nowMs: args.nowMs,
    observedAtUtc: args.snapshot?.observedAtUtc ?? null,
  });
}
