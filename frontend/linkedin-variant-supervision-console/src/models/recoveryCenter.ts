/**
 * US-109 — Recovery Center aggregation and action gating.
 * Seeds candidates from existing console signals; inspect is authoritative SoT.
 * No new recovery taxonomy — maps BL-012 / operational-queue vocabulary only.
 */
import type {
  IncompleteCampaignRecoveryAttempt,
  IncompleteCampaignRecoveryResult,
  IncompleteCampaignRepairAction,
  SupervisionIssueDto,
} from "../api/types";
import { assertNoFalseExpiryWording } from "./actionInbox";
import type { ArticleRecord } from "./articleAdministration";
import { OPERATOR_ENTITY } from "./operatorLabels";

export type RecoveryOperatorClass =
  | "processing_stopped"
  | "retryable"
  | "repair_required"
  | "requeue_required"
  | "in_progress"
  | "manual_intervention_required"
  | "recovery_cancelled";

export type RecoveryRiskLevel = "low" | "medium" | "high" | "blocked";

export type RecoveryMutatingAction =
  | "resume"
  | "repair"
  | "clear_stale_execution_claim"
  | "cancel";

export const RECOVERY_OPERATOR_LABEL: Record<RecoveryOperatorClass, string> = {
  processing_stopped: "Procesamiento detenido",
  retryable: "Reintento disponible",
  repair_required: "Reparación requerida",
  requeue_required: "Requiere reencolar",
  in_progress: "En proceso",
  manual_intervention_required: "Intervención manual requerida",
  recovery_cancelled: "Recuperación cancelada",
};

const INCOMPLETE_HINT =
  /incomplete|stale|procesamiento|recovery|detenido|stuck|claim|requeue|repair|manual_intervention/i;

const STALE_HINT =
  /(?<!non[-_])\bstale\b|execution.?claim|claim.?stale/i;

export interface RecoveryCandidateSeed {
  campaignId: string;
  title: string;
  seedReason: string;
  source: "schedule_issue" | "pending_issue" | "articulo" | "deep_link";
}

export interface RecoveryCandidateView {
  campaignId: string;
  title: string;
  seedReason: string;
  source: RecoveryCandidateSeed["source"];
  operatorClass: RecoveryOperatorClass;
  operatorLabel: string;
  risk: RecoveryRiskLevel;
  whyStuck: string;
  recommendedActionLabel: string;
  commitEffect: string;
  /** Technical only — never primary copy. */
  technicalStaleNote: string | null;
}

export interface RecoveryEnabledActions {
  resume: boolean;
  repair: boolean;
  clearStaleClaim: boolean;
  cancel: boolean;
  nextSafeStep: string | null;
  blockedReason: string | null;
}

export interface RecoveryInspectView {
  campaignId: string;
  outcome: string;
  reasonCode: string;
  summary: string;
  classification: string;
  lastValidStage: string | null;
  nextStage: string | null;
  recommendedAction: string | null;
  cancelled: boolean;
  dryRun: boolean;
  attemptsNewestFirst: IncompleteCampaignRecoveryAttempt[];
  operatorClass: RecoveryOperatorClass;
  operatorLabel: string;
  risk: RecoveryRiskLevel;
  whyStuck: string;
  recommendedActionLabel: string;
  commitEffect: string;
  technicalStaleNote: string | null;
  actions: RecoveryEnabledActions;
  repairActionsAvailable: IncompleteCampaignRepairAction[];
}

export interface BuildRecoveryCandidatesInput {
  scheduleIssues?: SupervisionIssueDto[];
  pendingIssues?: SupervisionIssueDto[];
  articles?: ArticleRecord[];
  deepLinkCampaignIds?: string[];
  articleTitleByCampaignId?: Record<string, string>;
}

export function looksLikeRecoverySeed(reason: string | null | undefined): boolean {
  return Boolean(reason && INCOMPLETE_HINT.test(reason));
}

export function mapRecoveryOperatorClass(input: {
  classification?: string | null;
  recommendedAction?: string | null;
  cancelled?: boolean;
  seedReason?: string | null;
  outcome?: string | null;
  reasonCode?: string | null;
}): RecoveryOperatorClass {
  if (input.cancelled || input.recommendedAction === "cancel_recovery") {
    return "recovery_cancelled";
  }
  const classification = (input.classification ?? "").toLowerCase();
  const recommended = (input.recommendedAction ?? "").toLowerCase();
  const reason = `${input.seedReason ?? ""} ${input.reasonCode ?? ""}`.toLowerCase();

  // Prefer En proceso when active non-stale claim evidence is present.
  if (
    /active.?non[-_]?stale|non[-_]?stale.?processing|already_claimed/i.test(
      reason,
    )
  ) {
    return "in_progress";
  }

  if (
    classification === "manual_intervention_required" ||
    recommended === "manual_intervention" ||
    /manual_intervention/.test(reason)
  ) {
    return "manual_intervention_required";
  }

  if (classification === "requeue_required" || recommended === "requeue") {
    return "requeue_required";
  }
  if (classification === "repair_required" || recommended === "repair") {
    return "repair_required";
  }
  if (classification === "retryable" || recommended === "resume") {
    return "retryable";
  }
  if (/processing/.test(reason) && !STALE_HINT.test(reason)) {
    return "in_progress";
  }
  return "processing_stopped";
}

export function riskForClass(cls: RecoveryOperatorClass): RecoveryRiskLevel {
  switch (cls) {
    case "in_progress":
    case "manual_intervention_required":
    case "recovery_cancelled":
      return "blocked";
    case "requeue_required":
    case "repair_required":
      return "high";
    case "retryable":
      return "medium";
    default:
      return "medium";
  }
}

export function recommendedActionLabelFor(
  cls: RecoveryOperatorClass,
  recommended?: string | null,
): string {
  if (recommended === "resume") return "Reanudar etapas pendientes (resume)";
  if (recommended === "repair") return "Reparar evidencia / metadatos (repair)";
  if (recommended === "requeue") return "Reencolar explícitamente antes de reanudar";
  if (recommended === "manual_intervention") {
    return "Intervención manual — no reintentar a ciegas";
  }
  if (recommended === "cancel_recovery") {
    return "Recuperación cancelada — no reanudar ni reparar";
  }
  switch (cls) {
    case "retryable":
      return "Reanudar etapas pendientes (resume)";
    case "repair_required":
      return "Reparar evidencia / metadatos (repair)";
    case "requeue_required":
      return "Reencolar explícitamente antes de reanudar";
    case "in_progress":
      return "Esperar a que termine el procesamiento activo";
    case "manual_intervention_required":
      return "Intervención manual — no reintentar a ciegas";
    case "recovery_cancelled":
      return "Recuperación cancelada — no reanudar ni reparar";
    default:
      return "Inspeccionar y elegir la acción recomendada";
  }
}

export function commitEffectFor(
  cls: RecoveryOperatorClass,
  action?: RecoveryMutatingAction | null,
): string {
  if (action === "cancel") {
    return "Marca la recuperación como cancelada. No mueve archivos ni inventa éxito de etapas; resume/repair quedan bloqueados.";
  }
  if (action === "clear_stale_execution_claim") {
    return "Libera el claim de ejecución obsoleto a idle sin borrar evidencia de etapas.";
  }
  if (action === "repair") {
    return "Aplica solo una reparación allowlisted cuando la evidencia es inequívoca (sin inventar publish/package/schedule).";
  }
  if (action === "resume") {
    return "Reanuda etapas worker pendientes con idempotencia; no publica en LinkedIn API ni hace push Git.";
  }
  switch (cls) {
    case "retryable":
      return "Si se confirma resume: avanza etapas pendientes sin repetir hitos ya evidenciados.";
    case "repair_required":
      return "Si se confirma repair: corrige solo inconsistencias allowlisted.";
    case "requeue_required":
      return "Resume no reencola en silencio; hace falta reencolar explícitamente primero.";
    case "recovery_cancelled":
      return "No hay mutación de recuperación disponible (cancel ya aplicado).";
    case "in_progress":
    case "manual_intervention_required":
      return "No hay mutación segura mientras el claim activo o el bloqueo persista.";
    default:
      return "Tras inspeccionar, una mutación confirmada sigue las reglas del worker (dry-run por defecto).";
  }
}

export function technicalStaleNoteFrom(reason: string | null | undefined): string | null {
  if (!reason || !STALE_HINT.test(reason)) {
    return null;
  }
  return `Detalle técnico: ${reason}`;
}

export function buildRecoveryCandidateSeeds(
  input: BuildRecoveryCandidatesInput,
): RecoveryCandidateSeed[] {
  const byId = new Map<string, RecoveryCandidateSeed>();
  const titles = input.articleTitleByCampaignId ?? {};

  function upsert(seed: RecoveryCandidateSeed) {
    const existing = byId.get(seed.campaignId);
    if (!existing) {
      byId.set(seed.campaignId, seed);
      return;
    }
    // Prefer articulo title / richer reason when merging.
    byId.set(seed.campaignId, {
      ...existing,
      title:
        seed.title && seed.title !== seed.campaignId ? seed.title : existing.title,
      seedReason: existing.seedReason || seed.seedReason,
      source:
        existing.source === "articulo" || seed.source === "articulo"
          ? "articulo"
          : existing.source,
    });
  }

  for (const issue of [
    ...(input.scheduleIssues ?? []),
    ...(input.pendingIssues ?? []),
  ]) {
    if (!looksLikeRecoverySeed(issue.reason) || !issue.identifier) {
      continue;
    }
    upsert({
      campaignId: issue.identifier,
      title: titles[issue.identifier] ?? issue.identifier,
      seedReason: issue.reason,
      source: issue.source?.includes("pending") ? "pending_issue" : "schedule_issue",
    });
  }

  for (const article of input.articles ?? []) {
    if (
      article.attention !== "requires_recovery" &&
      article.attention !== "processing_stopped"
    ) {
      continue;
    }
    upsert({
      campaignId: article.campaignId,
      title: article.title || article.campaignId,
      seedReason:
        article.attentionLabel ??
        (article.attention === "requires_recovery"
          ? "requires_recovery"
          : "processing_stopped"),
      source: "articulo",
    });
  }

  for (const id of input.deepLinkCampaignIds ?? []) {
    if (!id) continue;
    upsert({
      campaignId: id,
      title: titles[id] ?? id,
      seedReason: "deep_link",
      source: "deep_link",
    });
  }

  return [...byId.values()].sort((a, b) =>
    a.title.localeCompare(b.title, "es", { sensitivity: "base" }),
  );
}

export function candidateViewFromSeed(
  seed: RecoveryCandidateSeed,
): RecoveryCandidateView {
  const operatorClass = mapRecoveryOperatorClass({
    seedReason: seed.seedReason,
  });
  const technicalStaleNote = technicalStaleNoteFrom(seed.seedReason);
  const view: RecoveryCandidateView = {
    campaignId: seed.campaignId,
    title: seed.title || seed.campaignId,
    seedReason: seed.seedReason,
    source: seed.source,
    operatorClass,
    operatorLabel: RECOVERY_OPERATOR_LABEL[operatorClass],
    risk: riskForClass(operatorClass),
    whyStuck:
      operatorClass === "processing_stopped"
        ? `El ${OPERATOR_ENTITY.article.toLowerCase()} tiene procesamiento incompleto o detenido.`
        : `Clasificación provisional: ${RECOVERY_OPERATOR_LABEL[operatorClass]}.`,
    recommendedActionLabel: recommendedActionLabelFor(operatorClass),
    commitEffect: commitEffectFor(operatorClass),
    technicalStaleNote,
  };
  assertNoFalseExpiryWording(view.operatorLabel);
  assertNoFalseExpiryWording(view.whyStuck);
  return view;
}

export function deriveEnabledActions(
  inspect: IncompleteCampaignRecoveryResult | null | undefined,
): RecoveryEnabledActions {
  if (!inspect) {
    return {
      resume: false,
      repair: false,
      clearStaleClaim: false,
      cancel: false,
      nextSafeStep: "Inspecciona el artículo para ver acciones seguras.",
      blockedReason: null,
    };
  }

  const cancelled = Boolean(inspect.recovery_cancel?.cancelled);
  const recommended = inspect.recommended_recovery_action ?? null;
  const classification = inspect.recovery_classification ?? "";
  const reason = `${inspect.reason_code ?? ""} ${inspect.block_reason ?? ""} ${inspect.summary ?? ""}`;
  const ambiguous =
    /ambiguous|evidence_ambiguous|flow_a_recovery_evidence_ambiguous/i.test(
      reason,
    );
  const activeNonStale =
    /active.?non[-_]?stale|non[-_]?stale.?processing|already_claimed|flow_a_recovery_active_non_stale/i.test(
      reason,
    ) ||
    ((classification === "manual_intervention_required" ||
      recommended === "manual_intervention") &&
      /processing|claim/i.test(reason) &&
      !STALE_HINT.test(reason.replace(/non[-_]?stale/gi, "")));
  const requeue =
    classification === "requeue_required" || recommended === "requeue";
  const staleEligible =
    STALE_HINT.test(reason) ||
    /clear_stale|execution_state.?stale|stale.?claim/i.test(reason) ||
    recommended === "repair";

  if (cancelled) {
    return {
      resume: false,
      repair: false,
      clearStaleClaim: false,
      cancel: false,
      nextSafeStep:
        "La recuperación está cancelada. No hay reopen/uncancel; resume y repair permanecen bloqueados.",
      blockedReason: inspect.reason_code || "flow_a_recovery_cancelled",
    };
  }

  if (activeNonStale) {
    return {
      resume: false,
      repair: false,
      clearStaleClaim: false,
      cancel: true,
      nextSafeStep:
        "Hay procesamiento activo no obsoleto. Espera a que termine o, si procede, cancela la recuperación — no reanudes ni reclaims a ciegas.",
      blockedReason: inspect.block_reason || inspect.reason_code,
    };
  }

  if (requeue) {
    return {
      resume: false,
      repair: false,
      clearStaleClaim: false,
      cancel: true,
      nextSafeStep:
        "Requiere reencolar explícitamente (ubicación error). Resume no reencola en silencio.",
      blockedReason: inspect.reason_code,
    };
  }

  if (ambiguous) {
    return {
      resume: false,
      repair: recommended === "repair",
      clearStaleClaim: false,
      cancel: true,
      nextSafeStep:
        "Evidencia ambigua: no inventes éxito de etapas. Usa repair allowlisted solo si el worker lo recomienda, o cancela.",
      blockedReason: inspect.reason_code,
    };
  }

  const resume =
    recommended === "resume" || classification === "retryable";
  const repair =
    recommended === "repair" || classification === "repair_required";
  const clearStaleClaim =
    (repair || staleEligible) &&
    (STALE_HINT.test(reason) || recommended === "repair");

  return {
    resume,
    repair,
    clearStaleClaim,
    cancel: true,
    nextSafeStep: null,
    blockedReason: null,
  };
}

export function repairActionsForInspect(
  inspect: IncompleteCampaignRecoveryResult | null | undefined,
  actions: RecoveryEnabledActions,
): IncompleteCampaignRepairAction[] {
  const out: IncompleteCampaignRepairAction[] = [];
  if (!inspect || (!actions.repair && !actions.clearStaleClaim)) {
    return out;
  }
  if (actions.clearStaleClaim) {
    out.push("clear_stale_execution_claim");
  }
  if (actions.repair) {
    out.push("sync_location_from_filesystem");
    out.push("complete_partial_source_move");
  }
  return out;
}

export function buildInspectView(
  result: IncompleteCampaignRecoveryResult,
): RecoveryInspectView {
  const cancelled = Boolean(result.recovery_cancel?.cancelled);
  const operatorClass = mapRecoveryOperatorClass({
    classification: result.recovery_classification,
    recommendedAction: result.recommended_recovery_action,
    cancelled,
    seedReason: result.summary,
    outcome: result.outcome,
    reasonCode: result.reason_code,
  });
  const actions = deriveEnabledActions(result);
  const attempts = [...(result.recovery_attempts ?? [])].reverse();
  const technicalStaleNote = technicalStaleNoteFrom(
    `${result.summary} ${result.reason_code} ${result.block_reason ?? ""}`,
  );

  return {
    campaignId: result.campaign_id,
    outcome: result.outcome,
    reasonCode: result.reason_code,
    summary: result.summary,
    classification: result.recovery_classification,
    lastValidStage: result.last_valid_stage ?? null,
    nextStage: result.next_stage ?? null,
    recommendedAction: result.recommended_recovery_action ?? null,
    cancelled,
    dryRun: Boolean(result.dry_run),
    attemptsNewestFirst: attempts,
    operatorClass,
    operatorLabel: RECOVERY_OPERATOR_LABEL[operatorClass],
    risk: riskForClass(operatorClass),
    whyStuck: result.summary || RECOVERY_OPERATOR_LABEL[operatorClass],
    recommendedActionLabel: recommendedActionLabelFor(
      operatorClass,
      result.recommended_recovery_action,
    ),
    commitEffect: commitEffectFor(operatorClass),
    technicalStaleNote,
    actions,
    repairActionsAvailable: repairActionsForInspect(result, actions),
  };
}

export function mutationModeLabel(dryRun: boolean): string {
  return dryRun ? "Vista previa (dry-run)" : "Commit real";
}

export function strongerCancelConfirmMessage(campaignId: string): string {
  return (
    `Cancel recovery eligibility for ${campaignId}? ` +
    `This is irreversible from the console (no uncancel). ` +
    `It does not move files or invent stage success, but resume/repair stay blocked.`
  );
}
