export type MetricChannel = "blog" | "linkedin" | "x";

export type MetricSourceState =
  | "configured"
  | "not_configured"
  | "missing_permission"
  | "api_unavailable"
  | "manual_pending"
  | "no_evidence"
  | "measured_zero";

export interface MetricReadinessItem {
  id: string;
  channel: MetricChannel;
  label: string;
  state: MetricSourceState;
  value: number | null;
  unit: string;
  nextStep: string;
}

export const METRIC_SOURCE_LABEL: Record<MetricSourceState, string> = {
  configured: "Configurado",
  not_configured: "No configurado",
  missing_permission: "Sin permiso",
  api_unavailable: "No disponible por API",
  manual_pending: "Pendiente de carga manual",
  no_evidence: "Sin evidencia",
  measured_zero: "Cero medido",
};

export function canDisplayMetricValue(item: MetricReadinessItem): boolean {
  return item.state === "configured" || item.state === "measured_zero";
}

export function displayMetricValue(item: MetricReadinessItem): string {
  if (!canDisplayMetricValue(item)) {
    return METRIC_SOURCE_LABEL[item.state];
  }
  return `${item.value ?? 0}${item.unit ? ` ${item.unit}` : ""}`;
}

export function buildDefaultMetricReadiness(): MetricReadinessItem[] {
  return [
    {
      id: "linkedin-followers",
      channel: "linkedin",
      label: "Crecimiento de seguidores",
      state: "manual_pending",
      value: null,
      unit: "",
      nextStep:
        "Configura una fuente autorizada o registra el dato manual del periodo.",
    },
    {
      id: "linkedin-interactions",
      channel: "linkedin",
      label: "Interacción con publicaciones",
      state: "missing_permission",
      value: null,
      unit: "",
      nextStep:
        "Verifica permisos de analítica antes de mostrar engagement automático.",
    },
    {
      id: "x-interactions",
      channel: "x",
      label: "Interacción en X",
      state: "api_unavailable",
      value: null,
      unit: "",
      nextStep:
        "Buffer confirma publicación, pero no reemplaza analítica de desempeño en X.",
    },
    {
      id: "blog-traffic",
      channel: "blog",
      label: "Tráfico del blog",
      state: "not_configured",
      value: null,
      unit: "",
      nextStep:
        "Conecta analítica del sitio o carga el resumen manual del periodo.",
    },
  ];
}

export function assertNoScheduleAsPerformanceCopy(text: string): boolean {
  return !/agenda\s+cuenta\s+como\s+desempeño|programad[ao]s?\s+son\s+engagement/i.test(
    text,
  );
}

/**
 * Guardrail for any future DeepSeek-assisted metric suggestion flow. The
 * prompt must make evidence provenance and abstention explicit so a model
 * cannot turn scheduled work or unavailable sources into performance claims.
 */
export const METRIC_SUGGESTION_GUARD =
  "Usa únicamente métricas medidas del periodo y su fuente explícita. No conviertas la agenda, publicaciones programadas, estados pendientes ni fuentes no disponibles en alcance, seguidores o engagement. Si falta evidencia, responde que no hay datos suficientes y no inventes valores. Toda sugerencia requiere aprobación del operador antes de mutar.";

export function buildMetricSuggestionPrompt(
  items: readonly MetricReadinessItem[],
  request: string,
): string {
  const evidence = items
    .filter(canDisplayMetricValue)
    .map((item) => `${item.channel}:${item.label}=${item.value ?? 0}${item.unit}`)
    .join("; ");
  return `${METRIC_SUGGESTION_GUARD}\nEvidencia disponible: ${evidence || "ninguna"}.\nSolicitud: ${request.trim()}`;
}
