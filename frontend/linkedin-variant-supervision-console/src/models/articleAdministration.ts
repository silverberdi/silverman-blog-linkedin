/**
 * US-108 — Article administration model (frontend aggregation).
 * Artículo ≡ existing campaign_id (ID técnico). No new SoT.
 */
import {
  OPERATOR_ATTENTION_LABEL,
} from "./operatorLabels";
import { publicationStateLabel, type ScheduleItem } from "./supervision";
import type { ArticleActionCapabilities, PublicationDisplayState } from "../api/types";

/** Minimal issue shape for attention / diagnostics (schedule + pending). */
export type ArticleIssueInput = {
  source?: string;
  identifier?: string | null;
  reason?: string;
};

export type ArticleOrigin = "flow_a" | "flow_b_origin" | "unknown";

export type ArticleAttention =
  | "none"
  | "needs_attention"
  | "processing_stopped"
  | "requires_recovery";

export type PipelineStageId =
  | "approved_ready"
  | "queued"
  | "blog_handoff_or_live"
  | "linkedin_package"
  | "distribution_scheduled"
  | "source_processed"
  | "failures_recovery";

export interface PipelineStage {
  id: PipelineStageId;
  label: string;
  evidenced: boolean;
  detail: string | null;
}

export interface ArticleLinkedInPublication {
  itemId: string;
  variantId: string | null;
  title: string | null;
  publicationState: PublicationDisplayState;
  operatorStateLabel: string;
  scheduledAtUtc: string | null;
  blocked: boolean;
  critical: boolean;
  linkedinApiPublished: boolean;
  nextAction: string;
}

export interface ArticleDiagnostics {
  technicalId: string;
  flowState: string | null;
  sourcePaths: string[];
  technicalEvidence: string[];
  rawReasonCodes: string[];
}

export interface ArticleRecord {
  campaignId: string;
  title: string;
  origin: ArticleOrigin;
  originLabel: string;
  blogStatusLabel: string;
  linkedInPackageScheduleLabel: string;
  linkedInPublicationCount: number;
  xScheduleLabel: string;
  xPublicationCount: number;
  nextScheduledAtUtc: string | null;
  attention: ArticleAttention;
  attentionLabel: string | null;
  requiresAttention: boolean;
  pipeline: PipelineStage[];
  publications: ArticleLinkedInPublication[];
  xPublications: ArticleLinkedInPublication[];
  diagnostics: ArticleDiagnostics;
  activityAtUtc: string | null;
  createdAtUtc?: string | null;
  channelStatus?: { blog: string; linkedin: string; x: string };
  linkedinPackageReady?: boolean;
  linkedinPublishedCount?: number;
  linkedinTotalCount?: number;
  sourceRelativePath?: string | null;
  actionCapabilities?: ArticleActionCapabilities;
}

export interface ArticleFilterState {
  titleQuery: string;
  status:
    | "all"
    | "blog_live"
    | "linkedin_live"
    | "scheduled"
    | "waiting"
    | "failed"
    | "blocked"
    | "attention";
  origin: "all" | ArticleOrigin;
  attentionRequiredOnly: boolean;
  dateFromUtc: string | null;
  dateToUtc: string | null;
}

export const DEFAULT_ARTICLE_FILTERS: ArticleFilterState = {
  titleQuery: "",
  status: "all",
  origin: "all",
  attentionRequiredOnly: false,
  dateFromUtc: null,
  dateToUtc: null,
};

export const ARTICLE_ORIGIN_LABEL: Record<ArticleOrigin, string> = {
  flow_a: "Human",
  flow_b_origin: "IA",
  unknown: "Origen desconocido",
};

const INCOMPLETE_RE =
  /incomplete|stale|procesamiento|recovery|detenido|stuck|claim|requeue|repair|manual_intervention/i;

const FLOW_B_RE = /flow_b|spill_a|flow-b|pending-approval/i;

const RECOVERY_RE =
  /repair_required|requeue_required|manual_intervention|recovery|requiere recuper/i;

/** Humanize campaign_id / slug when title is missing. */
export function slugDerivedTitle(campaignId: string): string {
  const withoutDate = campaignId.replace(/^\d{4}-\d{2}-\d{2}-/, "");
  const spaced = withoutDate.replace(/[-_]+/g, " ").trim();
  if (!spaced) {
    return campaignId;
  }
  return spaced.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function bestArticleTitle(
  items: ScheduleItem[],
  campaignId: string,
): string {
  for (const item of items) {
    const t = item.title?.trim();
    if (t) {
      return t;
    }
  }
  return slugDerivedTitle(campaignId);
}

function inferOrigin(items: ScheduleItem[], issues: ArticleIssueInput[]): ArticleOrigin {
  for (const item of items) {
    const blob = `${item.sourceState ?? ""} ${item.scheduleEditBlockReason ?? ""} ${item.audience ?? ""}`;
    if (FLOW_B_RE.test(blob)) {
      return "flow_b_origin";
    }
  }
  for (const issue of issues) {
    if (FLOW_B_RE.test(`${issue.reason ?? ""} ${issue.source ?? ""}`)) {
      return "flow_b_origin";
    }
  }
  if (items.length > 0) {
    return "flow_a";
  }
  return "unknown";
}

function looksIncomplete(text: string | null | undefined): boolean {
  return Boolean(text && INCOMPLETE_RE.test(text));
}

function publicationNextAction(item: ScheduleItem): string {
  if (item.linkedinApiPublished || item.publicationState === "published") {
    return "Revisa el detalle de la publicación (ya Publicada en LinkedIn).";
  }
  if (item.publicationState === "failed") {
    return "Abre el detalle para revisar el fallo y el siguiente paso seguro.";
  }
  if (item.blocked || item.publicationState === "blocked") {
    return "Abre el detalle para ver el bloqueo (secuencia/cadencia/guardia).";
  }
  if (item.publicationState === "cancelled") {
    return "Abre el detalle si necesitas reabrir o confirmar la cancelación.";
  }
  if (
    item.publicationState === "pending" ||
    item.publicationState === "queued"
  ) {
    return "Abre el detalle o el calendario para supervisar el envío.";
  }
  return "Abre el detalle de la publicación LinkedIn.";
}

function deriveAttention(
  items: ScheduleItem[],
  issues: ArticleIssueInput[],
): { attention: ArticleAttention; label: string | null } {
  const reasons = [
    ...items.map(
      (i) =>
        `${i.scheduleEditBlockReason ?? ""} ${i.sourceState ?? ""} ${i.cancellationReason ?? ""}`,
    ),
    ...issues.map((i) => i.reason ?? ""),
  ].join(" ");

  if (RECOVERY_RE.test(reasons) || items.some((i) => looksIncomplete(i.scheduleEditBlockReason))) {
    return {
      attention: "requires_recovery",
      label: OPERATOR_ATTENTION_LABEL.requiresRecovery,
    };
  }

  if (
    items.some(
      (i) =>
        looksIncomplete(i.sourceState) ||
        looksIncomplete(i.scheduleEditBlockReason) ||
        (i.channel === "blog" && (i.critical || i.blocked) && looksIncomplete(i.sourceState ?? i.scheduleEditBlockReason)),
    ) ||
    issues.some((i) => looksIncomplete(i.reason))
  ) {
    return {
      attention: "processing_stopped",
      label: OPERATOR_ATTENTION_LABEL.processingStopped,
    };
  }

  if (
    items.some(
      (i) =>
        i.critical ||
        i.blocked ||
        i.publicationState === "failed" ||
        i.publicationState === "blocked",
    )
  ) {
    return {
      attention: "needs_attention",
      label: OPERATOR_ATTENTION_LABEL.needsAttention,
    };
  }

  return { attention: "none", label: null };
}

function blogStatusLabel(blogItems: ScheduleItem[]): string {
  if (blogItems.length === 0) {
    return "Sin evidencia de blog en el rango cargado";
  }
  const live = blogItems.find(
    (i) =>
      i.publicationState === "completed" || i.sourceState === "completed",
  );
  if (live) {
    return publicationStateLabel("completed");
  }
  const failed = blogItems.find(
    (i) => i.publicationState === "failed" || i.publicationState === "blocked",
  );
  if (failed) {
    return publicationStateLabel(failed.publicationState, false);
  }
  const queued = blogItems.find((i) => i.publicationState === "queued");
  if (queued) {
    return publicationStateLabel("queued");
  }
  return publicationStateLabel(blogItems[0].publicationState, false);
}

function linkedInPackageScheduleLabel(liItems: ScheduleItem[]): string {
  if (liItems.length === 0) {
    return "Sin paquete/calendario LinkedIn evidenciado";
  }
  if (liItems.some((i) => i.linkedinApiPublished || i.publicationState === "published")) {
    return publicationStateLabel("published", true);
  }
  if (liItems.some((i) => i.publicationState === "queued")) {
    return publicationStateLabel("queued");
  }
  if (liItems.some((i) => i.publicationState === "pending")) {
    return publicationStateLabel("pending");
  }
  if (liItems.some((i) => i.publicationState === "failed")) {
    return publicationStateLabel("failed");
  }
  if (liItems.some((i) => i.blocked || i.publicationState === "blocked")) {
    return publicationStateLabel("blocked");
  }
  if (liItems.some((i) => i.publicationState === "cancelled")) {
    return publicationStateLabel("cancelled");
  }
  return "Paquete LinkedIn evidenciado";
}

function xScheduleLabel(xItems: ScheduleItem[]): string {
  if (xItems.length === 0) {
    return "Sin publicaciones X evidenciadas";
  }
  if (xItems.some((i) => i.publicationState === "published")) {
    return "Publicada en X";
  }
  if (xItems.some((i) => i.publicationState === "pending")) {
    return publicationStateLabel("pending", false, "x");
  }
  if (xItems.some((i) => i.publicationState === "failed")) {
    return publicationStateLabel("failed");
  }
  if (xItems.some((i) => i.blocked || i.publicationState === "blocked")) {
    return publicationStateLabel("blocked");
  }
  return "Plan X evidenciado";
}

function nextScheduledUtc(liItems: ScheduleItem[]): string | null {
  const upcoming = liItems
    .filter(
      (i) =>
        i.scheduledAtUtc &&
        (i.publicationState === "pending" ||
          i.publicationState === "queued" ||
          i.publicationState === "planned"),
    )
    .map((i) => i.scheduledAtUtc as string)
    .sort();
  return upcoming[0] ?? null;
}

function activityAtUtc(items: ScheduleItem[]): string | null {
  const stamps = items
    .map((i) => i.scheduledAtUtc)
    .filter((s): s is string => Boolean(s))
    .sort();
  return stamps[stamps.length - 1] ?? null;
}

export function buildPipelineStages(
  blogItems: ScheduleItem[],
  liItems: ScheduleItem[],
  attention: ArticleAttention,
): PipelineStage[] {
  const anyItem = blogItems.length + liItems.length > 0;
  const anyQueued = [...blogItems, ...liItems].some(
    (i) => i.publicationState === "queued",
  );
  const blogLive = blogItems.some(
    (i) =>
      i.publicationState === "completed" || i.sourceState === "completed",
  );
  const packageEvidenced = liItems.length > 0;
  const distributionScheduled = liItems.some(
    (i) =>
      i.publicationState === "pending" ||
      i.publicationState === "queued" ||
      i.publicationState === "planned",
  );
  const sourceProcessed = [...blogItems, ...liItems].some(
    (i) =>
      i.sourceState === "completed" ||
      i.sourceState === "processed" ||
      i.publicationState === "completed",
  );
  const failures =
    attention !== "none" ||
    [...blogItems, ...liItems].some(
      (i) =>
        i.publicationState === "failed" ||
        i.publicationState === "blocked" ||
        i.critical,
    );

  return [
    {
      id: "approved_ready",
      label: "Aprobado / listo",
      evidenced: anyItem,
      detail: anyItem ? "Evidencia en calendario/pendientes" : null,
    },
    {
      id: "queued",
      label: "En cola",
      evidenced: anyQueued,
      detail: anyQueued ? publicationStateLabel("queued") : null,
    },
    {
      id: "blog_handoff_or_live",
      label: "Blog: entrega / Publicada en blog",
      evidenced: blogLive,
      detail: blogLive ? publicationStateLabel("completed") : null,
    },
    {
      id: "linkedin_package",
      label: "Paquete LinkedIn generado",
      evidenced: packageEvidenced,
      detail: packageEvidenced
        ? `${liItems.length} publicación(es) LinkedIn`
        : null,
    },
    {
      id: "distribution_scheduled",
      label: "Distribución programada",
      evidenced: distributionScheduled,
      detail: distributionScheduled
        ? "Programada / En espera de envío (no es Publicada en LinkedIn)"
        : null,
    },
    {
      id: "source_processed",
      label: "Fuente procesada",
      evidenced: sourceProcessed,
      detail: sourceProcessed ? "Evidencia de fuente procesada" : null,
    },
    {
      id: "failures_recovery",
      label: "Fallos / recuperación",
      evidenced: failures,
      detail: failures
        ? attention === "requires_recovery"
          ? OPERATOR_ATTENTION_LABEL.requiresRecovery
          : attention === "processing_stopped"
            ? OPERATOR_ATTENTION_LABEL.processingStopped
            : OPERATOR_ATTENTION_LABEL.needsAttention
        : null,
    },
  ];
}

function buildDiagnostics(
  campaignId: string,
  items: ScheduleItem[],
  issues: ArticleIssueInput[],
): ArticleDiagnostics {
  const sourceStates = [
    ...new Set(
      items
        .map((i) => i.sourceState)
        .filter((s): s is string => Boolean(s)),
    ),
  ];
  const paths: string[] = [];
  const evidence: string[] = [];
  for (const item of items) {
    evidence.push(
      `${item.channel}:${item.itemId}:${item.publicationState}${item.variantId ? `:${item.variantId}` : ""}`,
    );
    if (item.calendarItemId) {
      paths.push(`calendar_item:${item.calendarItemId}`);
    }
  }
  const rawReasonCodes = [
    ...items
      .flatMap((i) => [
        i.scheduleEditBlockReason,
        i.cadenceConflictCode,
        i.sequenceConflictCode,
        i.cancellationReason,
      ])
      .filter((c): c is string => Boolean(c)),
    ...issues.map((i) => i.reason).filter((r): r is string => Boolean(r)),
  ];

  return {
    technicalId: campaignId,
    flowState: sourceStates.length > 0 ? sourceStates.join(", ") : null,
    sourcePaths: [...new Set(paths)],
    technicalEvidence: evidence,
    rawReasonCodes: [...new Set(rawReasonCodes)],
  };
}

export interface BuildArticlesInput {
  scheduleItems: ScheduleItem[];
  issues?: ArticleIssueInput[];
}

/**
 * Group schedule (+ issue) evidence by campaignId into Artículo records.
 * Items without campaignId are skipped (cannot form an Artículo identity).
 */
export function buildArticleRecords(input: BuildArticlesInput): ArticleRecord[] {
  const byCampaign = new Map<string, ScheduleItem[]>();
  for (const item of input.scheduleItems) {
    const id = item.campaignId?.trim();
    if (!id) {
      continue;
    }
    const list = byCampaign.get(id) ?? [];
    list.push(item);
    byCampaign.set(id, list);
  }

  const allIssues = input.issues ?? [];
  const records: ArticleRecord[] = [];

  for (const [campaignId, items] of byCampaign) {
    const relatedIssues = allIssues.filter(
      (iss) =>
        iss.identifier === campaignId ||
        (iss.identifier != null &&
          items.some(
            (it) =>
              it.variantId === iss.identifier || it.itemId === iss.identifier,
          )),
    );
    const blogItems = items.filter((i) => i.channel === "blog");
    const liItems = items.filter((i) => i.channel === "linkedin");
    const xItems = items.filter((i) => i.channel === "x");
    const { attention, label } = deriveAttention(items, relatedIssues);
    const origin = inferOrigin(items, relatedIssues);
    const publications: ArticleLinkedInPublication[] = liItems.map((i) => ({
      itemId: i.itemId,
      variantId: i.variantId,
      title: i.title,
      publicationState: i.publicationState,
      operatorStateLabel: publicationStateLabel(
        i.publicationState,
        i.linkedinApiPublished,
      ),
      scheduledAtUtc: i.scheduledAtUtc,
      blocked: i.blocked,
      critical: i.critical,
      linkedinApiPublished: i.linkedinApiPublished,
      nextAction: publicationNextAction(i),
    }));
    const xPublications: ArticleLinkedInPublication[] = xItems.map((i) => ({
      itemId: i.itemId,
      variantId: i.variantId,
      title: i.title,
      publicationState: i.publicationState,
      operatorStateLabel: publicationStateLabel(
        i.publicationState,
        false,
        "x",
      ),
      scheduledAtUtc: i.scheduledAtUtc,
      blocked: i.blocked,
      critical: i.critical,
      linkedinApiPublished: false,
      nextAction: publicationNextAction(i),
    }));

    records.push({
      campaignId,
      title: bestArticleTitle(items, campaignId),
      origin,
      originLabel: ARTICLE_ORIGIN_LABEL[origin],
      blogStatusLabel: blogStatusLabel(blogItems),
      linkedInPackageScheduleLabel: linkedInPackageScheduleLabel(liItems),
      linkedInPublicationCount: liItems.length,
      xScheduleLabel: xScheduleLabel(xItems),
      xPublicationCount: xItems.length,
      nextScheduledAtUtc: nextScheduledUtc([...liItems, ...xItems]),
      attention,
      attentionLabel: label,
      requiresAttention: attention !== "none",
      pipeline: buildPipelineStages(blogItems, liItems, attention),
      publications,
      xPublications,
      diagnostics: buildDiagnostics(campaignId, items, relatedIssues),
      activityAtUtc: activityAtUtc(items),
    });
  }

  records.sort((a, b) => {
    if (a.requiresAttention !== b.requiresAttention) {
      return a.requiresAttention ? -1 : 1;
    }
    const at = a.activityAtUtc ?? "";
    const bt = b.activityAtUtc ?? "";
    return bt.localeCompare(at);
  });

  return records;
}

export function filterArticleRecords(
  records: ArticleRecord[],
  filters: ArticleFilterState,
): ArticleRecord[] {
  const q = filters.titleQuery.trim().toLowerCase();
  return records.filter((rec) => {
    if (q) {
      const hay = `${rec.title} ${rec.campaignId}`.toLowerCase();
      if (!hay.includes(q)) {
        return false;
      }
    }
    if (filters.origin !== "all" && rec.origin !== filters.origin) {
      return false;
    }
    if (filters.attentionRequiredOnly && !rec.requiresAttention) {
      return false;
    }
    if (filters.status !== "all") {
      switch (filters.status) {
        case "blog_live":
          if (!rec.blogStatusLabel.includes("Publicada en blog")) {
            return false;
          }
          break;
        case "linkedin_live":
          if (!rec.linkedInPackageScheduleLabel.includes("Publicada en LinkedIn")) {
            return false;
          }
          break;
        case "scheduled":
          if (!rec.linkedInPackageScheduleLabel.includes("Programada")) {
            return false;
          }
          break;
        case "waiting":
          if (!rec.linkedInPackageScheduleLabel.includes("En espera")) {
            return false;
          }
          break;
        case "failed":
          if (
            !rec.blogStatusLabel.includes("Fallida") &&
            !rec.linkedInPackageScheduleLabel.includes("Fallida") &&
            !rec.publications.some((p) => p.publicationState === "failed")
          ) {
            return false;
          }
          break;
        case "blocked":
          if (
            !rec.blogStatusLabel.includes("Bloqueada") &&
            !rec.linkedInPackageScheduleLabel.includes("Bloqueada") &&
            !rec.publications.some((p) => p.blocked || p.publicationState === "blocked")
          ) {
            return false;
          }
          break;
        case "attention":
          if (!rec.requiresAttention) {
            return false;
          }
          break;
        default:
          break;
      }
    }
    if (filters.dateFromUtc || filters.dateToUtc) {
      const stamp = rec.nextScheduledAtUtc ?? rec.activityAtUtc;
      if (!stamp) {
        return false;
      }
      if (filters.dateFromUtc && stamp < filters.dateFromUtc) {
        return false;
      }
      if (filters.dateToUtc && stamp > filters.dateToUtc) {
        return false;
      }
    }
    return true;
  });
}

/** Guard: article open/list must never claim Campaign expiry. */
export function assertNoExpiredCampaignWording(text: string): boolean {
  return !/expired\s+campaign|campaign\s+expired|campaña\s+expir|artículo\s+caducad/i.test(
    text,
  );
}
