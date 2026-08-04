/**
 * US-106 — operator-facing editorial copy (primary surfaces).
 * Backend wire names stay English; these are UI labels only.
 */

export const OPERATOR_ENTITY = {
  article: "Artículo",
  linkedInPublication: "Publicación LinkedIn",
  technicalId: "ID técnico",
  flowState: "Estado del flujo",
} as const;

/** Attention / system framing labels (map only when evidence exists). */
export const OPERATOR_ATTENTION_LABEL = {
  blocked: "Bloqueada",
  needsAttention: "Requiere atención",
  processingStopped: "Procesamiento detenido",
  /** US-108 / US-109 — incomplete recoverable framing (never “expired campaign”). */
  requiresRecovery: "Requiere recuperación",
} as const;
