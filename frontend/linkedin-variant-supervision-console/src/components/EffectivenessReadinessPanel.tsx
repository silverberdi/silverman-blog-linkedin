import {
  buildDefaultMetricReadiness,
  displayMetricValue,
  METRIC_SOURCE_LABEL,
  type MetricChannel,
  type MetricReadinessItem,
} from "../models/effectivenessMetrics";
import { Badge, Panel } from "./ui";

const CHANNEL_LABEL: Record<MetricChannel, string> = {
  blog: "Blog",
  linkedin: "LinkedIn",
  x: "X",
};

const CHANNEL_TONE: Record<MetricChannel, "warning" | "accent" | "neutral"> = {
  blog: "warning",
  linkedin: "accent",
  x: "neutral",
};

export function EffectivenessReadinessPanel({
  items = buildDefaultMetricReadiness(),
}: {
  items?: MetricReadinessItem[];
}) {
  return (
    <Panel data-testid="effectiveness-readiness-panel">
      <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
        Efectividad
      </p>
      <h3 className="mt-1 text-xl font-black text-ink">
        Métricas con evidencia
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Seguidores, interacción, alcance y clics aparecen solo cuando existe
        fuente configurada, permiso válido o carga manual. La agenda no se usa
        como desempeño.
      </p>
      <div className="mt-4 grid gap-3">
        {items.map((item) => (
          <div
            className="grid gap-3 rounded-control border border-border bg-surface-raised p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
            key={item.id}
            data-testid={`metric-readiness-${item.id}`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={CHANNEL_TONE[item.channel]}>
                  {CHANNEL_LABEL[item.channel]}
                </Badge>
                <strong className="text-ink">{item.label}</strong>
              </div>
              <p className="mt-2 text-sm text-muted">{item.nextStep}</p>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-sm font-black text-ink">
                {displayMetricValue(item)}
              </div>
              <div className="text-xs font-bold uppercase text-muted">
                {METRIC_SOURCE_LABEL[item.state]}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="warning">Sin evidencia ≠ cero</Badge>
        <Badge tone="neutral">Agenda ≠ desempeño</Badge>
      </div>
    </Panel>
  );
}
