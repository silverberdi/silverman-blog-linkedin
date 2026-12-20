/**
 * US-107 — Operational Inicio / Action Inbox.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildActionInboxItems,
  nextScheduledPublications,
  sessionExpiryInboxWording,
  type ActionInboxDestination,
  type ActionInboxItem,
  type CalendarGapDayInput,
} from "../models/actionInbox";
import {
  localDayKey,
  monthCursorFromDayKey,
  sundayLocalWeekStart,
} from "../models/dateHelpers";
import { publicationStateLabel } from "../models/supervision";
import { useSupervisionStore } from "../models/store";
import type { WorkArea } from "../models/workArea";
import type { FlowBPendingDraftSummary } from "../api/types";
import type { DerivativeQueueItemDto } from "../api/types";
import { EffectivenessReadinessPanel } from "./EffectivenessReadinessPanel";
import { OperationalMessage } from "./OperationalMessage";
import { Badge, Button, MetricTile, Panel, ProgressBar, cn } from "./ui";
import { buildDefaultMetricReadiness } from "../models/effectivenessMetrics";
import type { DeepSeekSuggestionPreviewResponse } from "../api/types";

export type InicioNavigateHandlers = {
  onSelectWorkArea: (area: WorkArea) => void;
};

export function InicioActionInbox({
  onSelectWorkArea,
}: InicioNavigateHandlers) {
  const {
    snapshot,
    scheduleSnapshot,
    hiddenCriticalCount,
    showHiddenCritical,
    operationalCounts,
    lastScheduleRefreshAt,
    quietRefreshInFlight,
    sessionState,
    client,
    openEventModal,
    setActiveWorkArea,
    setSelectedArticleId,
    setArticleNotFoundId,
    setSelectedDraftId,
    setSelectedBacklogItemId,
    setSistemaHealthFocus,
    setSistemaRecoveryFocus,
    setSelectedRecoveryCampaignId,
    setSelectedDayKey,
    setWeekCursor,
    setMonthCursor,
    setActiveView,
    refreshAll,
  } = useSupervisionStore();

  const [pendingDrafts, setPendingDrafts] = useState<
    FlowBPendingDraftSummary[]
  >([]);
  const [calendarGaps, setCalendarGaps] = useState<CalendarGapDayInput[]>([]);
  const [auxLoading, setAuxLoading] = useState(false);
  const [derivativeQueue, setDerivativeQueue] = useState<DerivativeQueueItemDto[]>([]);
  const [suggestion, setSuggestion] = useState<DeepSeekSuggestionPreviewResponse | null>(null);
  const [suggestionLoading, setSuggestionLoading] = useState(false);

  // Inicio is the default landing — load schedule/pending without requiring Calendario first.
  useEffect(() => {
    if (sessionState !== "authenticated") {
      return;
    }
    void refreshAll({ quiet: true, preserveActionBanner: true });
  }, [sessionState, refreshAll]);

  useEffect(() => {
    if (sessionState !== "authenticated") {
      setPendingDrafts([]);
      setCalendarGaps([]);
      return;
    }
    let cancelled = false;
    setAuxLoading(true);
    void (async () => {
      try {
        const [draftsRes, gapsRes] = await Promise.allSettled([
          client.listPendingApprovalDrafts({ status: "pending_approval" }),
          client.getCalendarGaps(),
        ]);
        if (cancelled) {
          return;
        }
        if (draftsRes.status === "fulfilled") {
          setPendingDrafts(draftsRes.value.drafts ?? []);
        }
        if (gapsRes.status === "fulfilled") {
          const gaps = gapsRes.value.gaps ?? [];
          setCalendarGaps(
            gaps.map((g) => ({
              local_date: g.local_date,
              weekday: g.weekday,
              coverage_count: g.coverage_count,
            })),
          );
        }
      } finally {
        if (!cancelled) {
          setAuxLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client, sessionState, lastScheduleRefreshAt]);

  useEffect(() => {
    if (sessionState !== "authenticated") {
      setDerivativeQueue([]);
      return;
    }
    let cancelled = false;
    void client.getDerivativeQueue().then((response) => {
      if (!cancelled) {
        setDerivativeQueue(response.items ?? []);
      }
    }).catch(() => {
      if (!cancelled) {
        setDerivativeQueue([]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [client, sessionState, lastScheduleRefreshAt]);

  const derivativeQueueActive = derivativeQueue.filter(
    (item) => !["completed", "cancelled", "acknowledged"].includes(item.state),
  );
  const derivativeQueueFailed = derivativeQueue.filter(
    (item) => ["retryable_failed", "failed"].includes(item.state),
  );

  const scheduleItems = scheduleSnapshot?.items ?? [];
  const xScheduledCount = scheduleItems.filter(
    (item) =>
      item.channel === "x" &&
      item.publicationState !== "published" &&
      item.publicationState !== "cancelled",
  ).length;
  const linkedinScheduledCount = scheduleItems.filter(
    (item) =>
      item.channel === "linkedin" &&
      item.publicationState !== "published" &&
      item.publicationState !== "cancelled",
  ).length;
  const blogPublishedCount = scheduleItems.filter(
    (item) => item.channel === "blog" && item.publicationState === "completed",
  ).length;

  const inboxItems = useMemo(
    () =>
      buildActionInboxItems({
        scheduleItems,
        integrationFailures: snapshot?.integrationFailures,
        scheduleIssues: scheduleSnapshot?.issues,
        pendingIssues: snapshot?.issues,
        hiddenCriticalCount,
        pendingDrafts,
        calendarGaps,
        linkedinPublicationEnabled:
          snapshot?.linkedinPublicationEnabled ??
          scheduleSnapshot?.linkedinPublicationEnabled,
        sessionState,
        observedAtUtc:
          snapshot?.observedAtUtc ?? scheduleSnapshot?.observedAtUtc ?? null,
      }),
    [
      scheduleItems,
      snapshot,
      scheduleSnapshot,
      hiddenCriticalCount,
      pendingDrafts,
      calendarGaps,
      sessionState,
    ],
  );

  const upcoming = useMemo(
    () => nextScheduledPublications(scheduleItems),
    [scheduleItems],
  );
  const periodBars = useMemo(() => {
    const buckets = new Map<string, { label: string; linkedin: number; x: number; blog: number }>();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (let i = 0; i < 4; i += 1) {
      const from = new Date(today);
      from.setDate(today.getDate() + i * 7);
      const to = new Date(from);
      to.setDate(from.getDate() + 6);
      const key = String(i);
      buckets.set(key, {
        label: i === 0 ? "7 días" : `${from.getDate()}/${from.getMonth() + 1}`,
        linkedin: 0,
        x: 0,
        blog: 0,
      });
      for (const item of scheduleItems) {
        if (!item.scheduledAtUtc) {
          continue;
        }
        const scheduled = new Date(item.scheduledAtUtc);
        if (scheduled < from || scheduled > to) {
          continue;
        }
        const row = buckets.get(key);
        if (!row) {
          continue;
        }
        if (item.channel === "linkedin") {
          row.linkedin += 1;
        } else if (item.channel === "x") {
          row.x += 1;
        } else if (item.channel === "blog") {
          row.blog += 1;
        }
      }
    }
    return Array.from(buckets.values());
  }, [scheduleItems]);
  const maxPeriodBar = Math.max(
    1,
    ...periodBars.map((bar) => bar.linkedin + bar.x + bar.blog),
  );

  const freshnessLabel = quietRefreshInFlight
    ? "Actualizando…"
    : lastScheduleRefreshAt != null
      ? `Datos actualizados ${new Date(lastScheduleRefreshAt).toLocaleTimeString(
          undefined,
          { hour: "numeric", minute: "2-digit" },
        )}`
      : "Frescura de datos pendiente de la primera lectura";

  const navigateDay = useCallback(
    (dayKey: string) => {
      setActiveWorkArea("calendario");
      onSelectWorkArea("calendario");
      setActiveView("week");
      setWeekCursor({ weekStartKey: sundayLocalWeekStart(dayKey) });
      setMonthCursor(monthCursorFromDayKey(dayKey));
      setSelectedDayKey(dayKey);
    },
    [
      onSelectWorkArea,
      setActiveView,
      setActiveWorkArea,
      setMonthCursor,
      setSelectedDayKey,
      setWeekCursor,
    ],
  );

  const activateItem = useCallback(
    (item: ActionInboxItem) => {
      const dest: ActionInboxDestination = item.destination;
      switch (dest.kind) {
        case "show_hidden_critical":
          showHiddenCritical();
          setActiveWorkArea("calendario");
          onSelectWorkArea("calendario");
          return;
        case "drafts_ia":
          setActiveWorkArea("drafts-ia");
          onSelectWorkArea("drafts-ia");
          if (dest.draftId) {
            setSelectedDraftId(dest.draftId);
          }
          return;
        case "backlog":
          setActiveWorkArea("backlog");
          onSelectWorkArea("backlog");
          if (dest.itemId) {
            setSelectedBacklogItemId(dest.itemId);
          }
          return;
        case "articulos":
          setActiveWorkArea("articulos");
          onSelectWorkArea("articulos");
          if (dest.campaignId) {
            setSelectedArticleId(dest.campaignId);
            setArticleNotFoundId(null);
          } else {
            setSelectedArticleId(null);
            setArticleNotFoundId(null);
          }
          return;
        case "sistema_recovery":
          setSistemaRecoveryFocus(true);
          if (dest.campaignId) {
            setSelectedRecoveryCampaignId(dest.campaignId);
          }
          setActiveWorkArea("sistema");
          onSelectWorkArea("sistema");
          return;
        case "sistema_linkedin_health":
          setSistemaHealthFocus(true);
          setActiveWorkArea("sistema");
          onSelectWorkArea("sistema");
          return;
        case "calendar_day":
          if (dest.dayKey) {
            navigateDay(dest.dayKey);
          } else {
            setActiveWorkArea("calendario");
            onSelectWorkArea("calendario");
          }
          return;
        case "publication": {
          setActiveWorkArea("calendario");
          onSelectWorkArea("calendario");
          setActiveView("week");
          if (dest.itemId) {
            const row = scheduleItems.find((s) => s.itemId === dest.itemId);
            const day = localDayKey(row?.scheduledAtUtc ?? null);
            if (day) {
              setWeekCursor({ weekStartKey: sundayLocalWeekStart(day) });
              setMonthCursor(monthCursorFromDayKey(day));
              setSelectedDayKey(day);
            }
            openEventModal(dest.itemId, "week");
          }
          return;
        }
        default:
          return;
      }
    },
    [
      navigateDay,
      onSelectWorkArea,
      openEventModal,
      scheduleItems,
      setActiveView,
      setActiveWorkArea,
      setArticleNotFoundId,
      setSistemaHealthFocus,
      setSistemaRecoveryFocus,
      setSelectedRecoveryCampaignId,
      setMonthCursor,
      setSelectedArticleId,
      setSelectedBacklogItemId,
      setSelectedDraftId,
      setSelectedDayKey,
      setWeekCursor,
      showHiddenCritical,
    ],
  );

  const sessionNote =
    sessionState !== "authenticated"
      ? sessionExpiryInboxWording(sessionState)
      : null;
  const topCriticalCount = inboxItems.filter(
    (item) => item.severity === "critical" || item.severity === "high",
  ).length;
  const topInboxItem = inboxItems[0] ?? null;
  const secondaryInboxItems = topInboxItem ? inboxItems.slice(1, 4) : inboxItems.slice(0, 3);
  const secondaryInboxCount = Math.max(0, inboxItems.length - (topInboxItem ? 1 : 0));

  const requestSuggestion = useCallback(async () => {
    if (!topInboxItem) return;
    setSuggestionLoading(true);
    try {
      const response = await client.previewDeepSeekSuggestion({
        request: `${topInboxItem.title}. ${topInboxItem.reason}`,
        safe_action: actionLabelFor(topInboxItem),
        evidence: buildDefaultMetricReadiness().map((item) => ({
          id: item.id,
          label: item.label,
          state: item.state,
          value: item.value,
          unit: item.unit,
          source: item.state,
        })),
      });
      setSuggestion(response);
    } catch {
      setSuggestion({
        status: "failed",
        preview_only: true,
        suggestion: null,
        error_code: "suggestion_preview_unavailable",
      });
    } finally {
      setSuggestionLoading(false);
    }
  }, [client, topInboxItem]);

  function actionLabelFor(item: ActionInboxItem): string {
    if (item.type === "critical_failure") return "Revisar / recuperar";
    if (item.type === "blocked_publication") return "Corregir bloqueo";
    if (item.type === "linkedin_auth_token") return "Reconectar LinkedIn";
    if (item.type === "stale_incomplete_article") return "Abrir recuperación";
    if (item.type === "calendar_gap") return "Generar o dejar hueco";
    if (item.type === "ai_draft_approval") return "Aprobar borrador";
    switch (item.destination.kind) {
      case "publication":
        return item.type === "due_sequence_cadence"
          ? "Abrir publicación"
          : "Revisar publicación";
      case "sistema_linkedin_health":
        return "Revisar conexión";
      case "sistema_recovery":
        return "Abrir Recovery";
      case "drafts_ia":
        return "Revisar borrador";
      case "articulos":
        return "Abrir artículo";
      case "calendar_day":
        return "Abrir día";
      case "backlog":
        return "Abrir reserva";
      case "show_hidden_critical":
        return "Mostrar ocultos";
      default:
        return "Abrir";
    }
  }

  function operatorHintFor(item: ActionInboxItem): string {
    switch (item.type) {
      case "critical_failure":
        return "Primero abre el detalle, revisa el error y usa Recuperar, Cancelar o Publicar ahora solo si el modal lo habilita.";
      case "blocked_publication":
        return "Abre el detalle para ver el bloqueo exacto. Si es agenda/cadencia, usa Reparar programación; si es credencial, ve a Sistema.";
      case "due_sequence_cadence":
        return "Abre la publicación. Si aparece Reparar programación, valida y luego aplica la agenda; si hay una variante anterior, resuélvela primero.";
      case "linkedin_auth_token":
        return "Reautoriza LinkedIn desde Sistema y luego actualiza la agenda.";
      case "stale_incomplete_article":
        return "Abre Recovery para ver si hay trabajo parcial antes de reintentar.";
      case "ai_draft_approval":
        return "Revisa, aprueba o rechaza el borrador IA.";
      case "calendar_gap":
        return "Abre el día sin cobertura y decide si generar contenido o dejar el hueco.";
      case "hidden_critical":
        return "Muestra los críticos ocultos para limpiar filtros antes de operar.";
      default:
        return "Abre el detalle operativo y decide con la evidencia visible.";
    }
  }

  function destinationLabelFor(item: ActionInboxItem): string {
    switch (item.destination.kind) {
      case "publication":
        return "Calendario / publicación";
      case "sistema_linkedin_health":
        return "Sistema / LinkedIn Health";
      case "sistema_recovery":
        return "Sistema / Recuperación";
      case "drafts_ia":
        return "Borradores IA";
      case "articulos":
        return "Artículos";
      case "calendar_day":
        return "Calendario / día";
      case "backlog":
        return "Reserva";
      case "show_hidden_critical":
        return "Calendario / críticos ocultos";
      default:
        return "Operación";
    }
  }

  function goTo(area: WorkArea) {
    setActiveWorkArea(area);
    onSelectWorkArea(area);
  }

  return (
    <section
      className="grid min-w-0 gap-4"
      data-testid="work-area-inicio"
      aria-label="Inicio — centro de control"
    >
      <header className="grid min-w-0 gap-4 rounded-panel border border-border bg-surface p-4 shadow-panel lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
            Inicio
          </p>
          <h2 className="mt-1 text-2xl font-black text-ink sm:text-3xl">
            Centro de control
          </h2>
          <p className="mt-2 max-w-4xl text-sm text-muted">
            Estado operativo, cobertura, riesgos y efectividad lista para medir.
          </p>
        </div>
        <div
          className="flex min-w-0 flex-wrap gap-2 lg:justify-end"
          data-testid="inicio-hero-badges"
        >
          <Badge tone={topCriticalCount > 0 ? "danger" : "success"}>
            {topCriticalCount > 0
              ? `${topCriticalCount} urgente${topCriticalCount === 1 ? "" : "s"}`
              : "Sin urgencias"}
          </Badge>
          <Badge tone={quietRefreshInFlight ? "accent" : "neutral"}>
            {quietRefreshInFlight ? "Actualizando" : "Datos listos"}
          </Badge>
        </div>
      </header>

      <div
        className="flex min-w-0 flex-wrap gap-2"
        data-testid="inicio-quick-actions"
      >
        <Button type="button" onClick={() => goTo("articulos")}>
          Subir Markdown
        </Button>
        <Button type="button" variant="secondary" onClick={() => goTo("calendario")}>
          Ver calendario
        </Button>
        <Button type="button" variant="secondary" onClick={() => goTo("sistema")}>
          Revisar sistema
        </Button>
      </div>

      <Panel
        className="min-w-0 overflow-hidden"
        data-testid="inicio-derivative-queue-summary"
        aria-label="Cola de derivados AI"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
              Derivados AI
            </p>
            <h3 className="mt-1 text-xl font-black text-ink">Cola de generación</h3>
            <p className="mt-2 text-sm text-muted">
              Estado separado de la publicación del blog y de los canales sociales.
            </p>
          </div>
          <Badge tone={derivativeQueueFailed.length > 0 ? "danger" : "neutral"}>
            {derivativeQueueFailed.length > 0
              ? `${derivativeQueueFailed.length} con fallo`
              : `${derivativeQueueActive.length} en proceso`}
          </Badge>
        </div>
        {derivativeQueueActive.length > 0 ? (
          <ul className="mt-4 grid gap-2" data-testid="inicio-derivative-queue-items">
            {derivativeQueueActive.slice(0, 5).map((item) => (
              <li
                className="grid gap-2 rounded-control border border-border bg-surface-raised p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                key={item.queue_id}
              >
                <div className="min-w-0">
                  <span className="block truncate text-sm font-bold text-ink">
                    {item.derivative_kind} · {item.article_id}
                  </span>
                  <Badge tone={item.state === "failed" ? "danger" : "warning"}>
                    {item.state}
                  </Badge>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  data-testid={`inicio-open-derivative-${item.queue_id}`}
                  onClick={() => {
                    setSelectedArticleId(item.article_id || item.campaign_id);
                    setActiveWorkArea("articulos");
                  }}
                >
                  Abrir artículo
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm font-bold text-success" data-testid="inicio-derivative-queue-empty">
            Sin derivados pendientes.
          </p>
        )}
      </Panel>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(22rem,0.8fr)]">
        <div className="grid min-w-0 gap-4">
          <Panel className="min-w-0 overflow-hidden" aria-label="Publicaciones por periodo">
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
                  Cobertura
                </p>
                <h3 className="mt-1 text-xl font-black text-ink">
                  Publicaciones próximas
                </h3>
              </div>
              <Badge tone="accent">Preparado para efectividad</Badge>
            </div>
            <div className="mt-5 grid gap-4" data-testid="inicio-period-chart">
              {periodBars.map((bar) => {
                const total = bar.linkedin + bar.x + bar.blog;
                return (
                  <div
                    className="grid grid-cols-[4rem_minmax(0,1fr)_2rem] items-center gap-3"
                    key={bar.label}
                  >
                    <span className="text-sm font-bold text-muted">{bar.label}</span>
                    <div
                      className="flex h-2 overflow-hidden rounded-full bg-surface-elevated"
                      aria-label={`${total} publicaciones`}
                    >
                      <span
                        className="h-full bg-channel-linkedin"
                        style={{ width: `${(bar.linkedin / maxPeriodBar) * 100}%` }}
                      />
                      <span
                        className="h-full bg-channel-x"
                        style={{ width: `${(bar.x / maxPeriodBar) * 100}%` }}
                      />
                      <span
                        className="h-full bg-channel-blog"
                        style={{ width: `${(bar.blog / maxPeriodBar) * 100}%` }}
                      />
                    </div>
                    <strong className="text-right text-sm text-ink">{total}</strong>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap gap-4 text-sm text-muted">
              <span className="before:mr-2 before:inline-block before:size-2 before:rounded-full before:bg-channel-linkedin">
                LinkedIn
              </span>
              <span className="before:mr-2 before:inline-block before:size-2 before:rounded-full before:bg-channel-x">
                X
              </span>
              <span className="before:mr-2 before:inline-block before:size-2 before:rounded-full before:bg-channel-blog">
                Blog
              </span>
            </div>
          </Panel>

          {topInboxItem ? (
            <Panel
              className={cn(
                "min-w-0 overflow-hidden border-l-4",
                topInboxItem.severity === "critical" ||
                  topInboxItem.severity === "high"
                  ? "border-l-danger"
                  : "border-l-warning",
              )}
              data-testid="inicio-top-priority"
              aria-label="Prioridad principal"
            >
              <div
                className="grid min-w-0 gap-4 2xl:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)] 2xl:items-start"
                data-testid={`action-inbox-item-${topInboxItem.type}`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
                    Prioridad principal
                  </p>
                  <h3 className="mt-1 text-xl font-black text-ink">
                    {topInboxItem.title}
                  </h3>
                  <p className="mt-3 text-xs font-black uppercase tracking-wide text-muted">
                    Qué pasó
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {topInboxItem.reason}
                  </p>
                </div>
                <div className="min-w-0 rounded-control border border-border bg-surface-raised p-3">
                  <Badge tone="accent">Qué hacer ahora</Badge>
                  <p className="mt-3 text-sm font-bold leading-relaxed text-ink">
                    {operatorHintFor(topInboxItem)}
                  </p>
                  <p className="mt-2 text-sm text-muted">{topInboxItem.nextStep}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 2xl:col-span-2">
                  <span className="text-sm font-bold text-accent">Ver detalle</span>
                  <Badge tone="neutral">Destino: {destinationLabelFor(topInboxItem)}</Badge>
                  <Button
                    type="button"
                    data-testid="inicio-open-top-priority"
                    onClick={() => activateItem(topInboxItem)}
                  >
                    {actionLabelFor(topInboxItem)}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    data-testid="inicio-request-suggestion"
                    disabled={suggestionLoading}
                    onClick={() => void requestSuggestion()}
                  >
                    {suggestionLoading ? "Consultando…" : "Pedir sugerencia"}
                  </Button>
                </div>
                {suggestion ? (
                  <div
                    className="grid gap-3 rounded-control border border-accent/50 bg-accent/[0.08] p-3 2xl:col-span-2"
                    data-testid="inicio-suggestion-preview"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="accent">Sugerencia · solo vista previa</Badge>
                      <span className="text-xs font-bold uppercase tracking-wide text-muted">
                        {suggestion.provider ?? "DeepSeek"} · {suggestion.model ?? "—"}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-ink">
                      {suggestion.suggestion ?? "No hay sugerencia disponible; revisa la evidencia manualmente."}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        data-testid="inicio-confirm-suggestion"
                        disabled={suggestion.status !== "suggestion_ready"}
                        onClick={() => {
                          setSuggestion(null);
                          activateItem(topInboxItem);
                        }}
                      >
                        Confirmar y abrir acción segura
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        data-testid="inicio-cancel-suggestion"
                        onClick={() => setSuggestion(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            </Panel>
          ) : (
            <Panel data-testid="action-inbox-empty">
              <h3 className="text-xl font-black text-ink">Nada urgente por ahora</h3>
              <p className="mt-2 text-sm text-muted">
                No hay acciones prioritarias en los datos operativos actuales.
              </p>
              <p
                className="mt-3 text-sm font-bold text-accent"
                data-testid="inicio-empty-freshness"
              >
                {freshnessLabel}
              </p>
            </Panel>
          )}

          <Panel
            className="min-w-0 overflow-hidden"
            data-testid="action-inbox-list"
            aria-label="Resumen de prioridades"
          >
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
                  Riesgo operativo
                </p>
                <h3 className="mt-1 text-xl font-black text-ink">
                  {secondaryInboxCount > 0
                    ? `${secondaryInboxCount} señal${secondaryInboxCount === 1 ? "" : "es"} adicional${secondaryInboxCount === 1 ? "" : "es"}`
                    : "Sin señales adicionales"}
                </h3>
                <p className="mt-2 text-sm text-muted">
                  Cada señal abre un flujo operativo concreto; Inicio no resuelve a ciegas.
                </p>
              </div>
            </div>
            {secondaryInboxItems.length > 0 ? (
              <ul className="mt-4 grid gap-3" data-testid="inicio-risk-list">
                {secondaryInboxItems.map((item) => (
                  <li
                    className="grid gap-3 rounded-control border border-border bg-surface-raised p-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
                    data-testid={`action-inbox-item-${item.type}`}
                    key={item.id}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            item.severity === "critical" || item.severity === "high"
                              ? "danger"
                              : "warning"
                          }
                        >
                          {item.severity}
                        </Badge>
                        <strong className="truncate text-ink">{item.title}</strong>
                      </div>
	                      <span className="mt-2 block text-sm text-muted">
	                        {operatorHintFor(item)}
	                      </span>
                      <span className="mt-2 block text-xs font-black uppercase tracking-wide text-accent">
                        Destino: {destinationLabelFor(item)}
                      </span>
                      {item.entityLabel ? (
                        <span className="mt-1 block truncate text-xs font-bold text-muted">
                          {item.entityLabel}
                        </span>
                      ) : null}
	                    </div>
                    <Button
                      type="button"
                      size="sm"
                      data-testid={`action-inbox-activate-${item.id}`}
                      onClick={() => activateItem(item)}
                    >
                      {actionLabelFor(item)}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
          </Panel>

          {sessionNote ? (
            <OperationalMessage
              tone="warning"
              title="Sesión requerida"
              what={sessionNote}
              why="La consola no puede refrescar ni ejecutar acciones mutables sin sesión válida."
              next="Inicia sesión de nuevo y luego refresca la operación."
              compact
              testId="inicio-session-note"
            />
          ) : null}
          {auxLoading ? (
            <p className="text-sm text-muted" data-testid="inicio-aux-loading">
              Cargando borradores y huecos...
            </p>
          ) : null}
        </div>

        <aside
          className="grid min-w-0 content-start gap-4"
          data-testid="inicio-health-summary"
          aria-label="Resumen operativo"
        >
          <Panel className="min-w-0 overflow-hidden">
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
                  Estado operativo
                </p>
                <h3 className="mt-1 text-xl font-black text-ink">Pulso actual</h3>
              </div>
              <p className="text-sm font-bold text-muted" data-testid="inicio-freshness">
                {freshnessLabel}
              </p>
            </div>
            <div
              className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-2"
              data-testid="inicio-ops-counts"
            >
              <MetricTile
                label="Fallidas"
                value={operationalCounts.failed}
                tone={operationalCounts.failed > 0 ? "danger" : "neutral"}
              />
              <MetricTile
                label="Bloqueadas"
                value={operationalCounts.blocked}
                tone={operationalCounts.blocked > 0 ? "warning" : "neutral"}
              />
              <MetricTile label="Programadas" value={operationalCounts.pending} />
              <MetricTile label="Pronto" value={operationalCounts.dueSoon} />
              <MetricTile
                label="Publicadas"
                value={operationalCounts.recentlyPublished}
                tone="success"
              />
            </div>
          </Panel>

          <Panel className="min-w-0 overflow-hidden">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
              Actividad por canal
            </p>
            <h3 className="mt-1 text-xl font-black text-ink">Canales</h3>
            <div
              className="mt-4 grid gap-3"
              data-testid="inicio-channel-counts"
            >
              <ProgressBar
                label={`LinkedIn pendientes: ${linkedinScheduledCount}`}
                value={linkedinScheduledCount}
                max={Math.max(1, linkedinScheduledCount + xScheduledCount + blogPublishedCount)}
              />
              <ProgressBar
                label={`X pendientes: ${xScheduledCount}`}
                value={xScheduledCount}
                max={Math.max(1, linkedinScheduledCount + xScheduledCount + blogPublishedCount)}
              />
              <ProgressBar
                label={`Blog publicado: ${blogPublishedCount}`}
                value={blogPublishedCount}
                max={Math.max(1, linkedinScheduledCount + xScheduledCount + blogPublishedCount)}
              />
            </div>
            {scheduleSnapshot ? (
              <p className="mt-4 text-sm text-muted">
                Guardia LinkedIn:{" "}
                <strong className="text-ink">
                  {scheduleSnapshot.linkedinPublicationEnabled ? "activa" : "apagada"}
                </strong>
              </p>
            ) : null}
          </Panel>

          <EffectivenessReadinessPanel />

          <Panel className="min-w-0 overflow-hidden" aria-label="Próximos envíos accionables">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
                  Operación
                </p>
                <h3 className="mt-1 text-xl font-black text-ink">
                  Siguientes publicaciones
                </h3>
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={() => goTo("calendario")}>
                Calendario
              </Button>
            </div>
            {upcoming.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No hay publicaciones próximas en el rango cargado.
              </p>
            ) : (
              <ul className="mt-4 grid gap-2" data-testid="inicio-upcoming-list">
                {upcoming.slice(0, 4).map((row) => (
                  <li key={row.itemId}>
                    <button
                      type="button"
                      className="grid w-full gap-1 rounded-control border border-border bg-surface-raised p-3 text-left transition hover:border-accent/60"
                      data-testid={`inicio-upcoming-${row.itemId}`}
                      onClick={() =>
                        activateItem({
                          id: `upcoming:${row.itemId}`,
                          type: "due_sequence_cadence",
                          severity: "low",
                          title: row.title ?? row.itemId,
                          reason: "",
                          entityLabel: "",
                          observedAt: row.scheduledAtUtc,
                          nextStep: "",
                          destination: {
                            kind: "publication",
                            workArea: "calendario",
                            itemId: row.itemId,
                          },
                        })
                      }
                    >
                      <span className="truncate font-black text-ink">
                        {row.title ?? row.variantId ?? row.itemId}
                      </span>
                      <span className="text-sm text-muted">
                        {publicationStateLabel(
                          row.publicationState,
                          row.linkedinApiPublished,
                          row.channel,
                        )}
                        {row.scheduledAtUtc
                          ? ` · ${new Date(row.scheduledAtUtc).toLocaleString()}`
                          : ""}
                      </span>
                      <strong className="text-sm text-accent">Abrir</strong>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </aside>
      </div>
    </section>
  );
}
