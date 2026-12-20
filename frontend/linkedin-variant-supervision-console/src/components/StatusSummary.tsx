import type { OperationalCounts } from "../models/supervision";
import {
  useSupervisionStore,
  type MetricFocusKey,
} from "../models/store";

const COUNT_DEFS: Array<{
  key: MetricFocusKey;
  label: string;
  hint: string;
  tone?: "actionable" | "success" | "neutral";
}> = [
  {
    key: "upcoming",
    label: "Próximas",
    hint: "Ítems futuros programados (no cancelados)",
    tone: "neutral",
  },
  {
    key: "pending",
    label: "Programada",
    hint: "Programada y pendiente de envío; aún no está publicada",
    tone: "neutral",
  },
  {
    key: "dueSoon",
    label: "Pronto",
    hint: "En las próximas 48 horas",
    tone: "neutral",
  },
  {
    key: "deferred",
    label: "Aplazada",
    hint: "Aplazada por operador / no elegible para auto-cola",
    tone: "neutral",
  },
  {
    key: "blocked",
    label: "Bloqueada",
    hint: "Ítems bloqueados que requieren atención",
    tone: "actionable",
  },
  {
    key: "failed",
    label: "Fallida",
    hint: "Fallidas + fallos de integración hermanos",
    tone: "actionable",
  },
  {
    key: "recentlyPublished",
    label: "Publicada",
    hint: "Publicada en LinkedIn (evidencia API) en 7 días — no flow_a_complete ni Publicada en blog",
    tone: "success",
  },
];

/**
 * At-a-glance operational count strip (US-040E) — filter + Week/Month navigate (US-040G D4).
 */
export function StatusSummary() {
  const {
    snapshot,
    scheduleSnapshot,
    operationalCounts,
    hiddenCriticalCount,
    showHiddenCritical,
    loading,
    navigateMetricFocus,
  } = useSupervisionStore();

  const hasData = snapshot != null || scheduleSnapshot != null;

  if (!hasData) {
    return (
      <section
        className="status-summary status-summary-empty"
        data-testid="status-summary"
        aria-label="Operational status"
      >
        <p className="meta">
          {loading
            ? "Loading supervision data…"
            : "Inicia sesión para cargar el centro de control operativo."}
        </p>
      </section>
    );
  }

  return (
    <section
      className="status-summary"
      data-testid="status-summary"
      aria-label="Resumen operativo"
    >
      <div className="count-strip" data-testid="count-strip" role="group">
        {COUNT_DEFS.map((def) => {
          const value = operationalCounts[def.key as keyof OperationalCounts];
          return (
            <button
              type="button"
              key={def.key}
              className={[
                "count-chip",
                def.tone === "actionable" ? "count-chip-actionable" : "",
                def.tone === "success" ? "count-chip-success" : "",
                value === 0 ? "count-chip-zero" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-label={`${def.label}: ${value}. ${def.hint}`}
              title={def.hint}
              data-testid={`count-${def.key}`}
              data-count={value}
              onClick={() => navigateMetricFocus(def.key)}
            >
              <span className="count-chip-value">{value}</span>
              <span className="count-chip-label">{def.label}</span>
            </button>
          );
        })}
      </div>
      {hiddenCriticalCount > 0 && (
        <div
          className="banner warn"
          data-testid="status-hidden-critical"
          role="status"
        >
          {hiddenCriticalCount} alerta crítica
          {hiddenCriticalCount === 1 ? "" : "s"} oculta
          {hiddenCriticalCount === 1 ? "" : "s"} por filtros.{" "}
          <button
            type="button"
            className="secondary"
            data-testid="status-show-critical-btn"
            onClick={showHiddenCritical}
          >
            Mostrar alertas
          </button>
        </div>
      )}
    </section>
  );
}
