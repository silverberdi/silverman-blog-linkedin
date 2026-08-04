/**
 * US-107 — Operational Inicio / Action Inbox.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildActionInboxItems,
  nextScheduledPublications,
  SEVERITY_LABEL,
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

  const scheduleItems = scheduleSnapshot?.items ?? [];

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
          setActiveWorkArea(dest.workArea ?? "linkedin");
          onSelectWorkArea(dest.workArea ?? "linkedin");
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

  return (
    <section
      className="inicio-action-inbox"
      data-testid="work-area-inicio"
      aria-label="Inicio — bandeja de acciones"
    >
      <div className="inicio-layout">
        <div className="inicio-inbox-column">
          <header className="inicio-header">
            <h2>Bandeja de acciones</h2>
            <p className="meta">
              Qué requiere atención ahora — antes de explorar Calendario o listas.
            </p>
          </header>

          {sessionNote ? (
            <div
              className="inicio-session-note"
              data-testid="inicio-session-note"
              role="status"
            >
              {sessionNote}
            </div>
          ) : null}

          {inboxItems.length === 0 ? (
            <div
              className="inicio-empty"
              data-testid="action-inbox-empty"
            >
              <p className="inicio-empty-title">Nada urgente por ahora</p>
              <p className="meta">
                No hay acciones prioritarias en los datos operativos actuales.
              </p>
              <p
                className="inicio-freshness"
                data-testid="inicio-empty-freshness"
              >
                {freshnessLabel}
              </p>
              <h3>Próximas publicaciones programadas</h3>
              {upcoming.length === 0 ? (
                <p className="meta" data-testid="inicio-empty-no-upcoming">
                  No hay publicaciones Programada / En espera de envío próximas
                  en el rango cargado.
                </p>
              ) : (
                <ul
                  className="inicio-upcoming-list"
                  data-testid="inicio-upcoming-list"
                >
                  {upcoming.map((row) => (
                    <li key={row.itemId}>
                      <button
                        type="button"
                        className="inicio-upcoming-btn"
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
                              workArea: "linkedin",
                              itemId: row.itemId,
                            },
                          })
                        }
                      >
                        <span>{row.title ?? row.variantId ?? row.itemId}</span>
                        <span className="meta">
                          {publicationStateLabel(row.publicationState)}
                          {row.scheduledAtUtc
                            ? ` · ${new Date(row.scheduledAtUtc).toLocaleString()}`
                            : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <ul
              className="action-inbox-list"
              data-testid="action-inbox-list"
            >
              {inboxItems.map((item, index) => (
                <li
                  key={item.id}
                  className={`action-inbox-item severity-${item.severity}`}
                  data-testid={`action-inbox-item-${item.type}`}
                  data-action-id={item.id}
                  data-severity={item.severity}
                  data-rank={index}
                >
                  <button
                    type="button"
                    className="action-inbox-card"
                    data-testid={`action-inbox-activate-${item.id}`}
                    onClick={() => activateItem(item)}
                  >
                    <div className="action-inbox-card-top">
                      <span
                        className={`severity-badge severity-${item.severity}`}
                        data-testid={`action-inbox-severity-${item.id}`}
                      >
                        {SEVERITY_LABEL[item.severity]}
                      </span>
                      <span className="action-inbox-type meta">{item.type}</span>
                    </div>
                    <strong className="action-inbox-title">{item.title}</strong>
                    <p className="action-inbox-reason">{item.reason}</p>
                    <p className="action-inbox-entity meta">{item.entityLabel}</p>
                    {item.observedAt ? (
                      <p className="action-inbox-observed meta">
                        Observado:{" "}
                        {new Date(item.observedAt).toLocaleString()}
                      </p>
                    ) : null}
                    <p className="action-inbox-next">
                      Siguiente paso: {item.nextStep}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {auxLoading ? (
            <p className="meta" data-testid="inicio-aux-loading">
              Cargando borradores y huecos…
            </p>
          ) : null}
        </div>

        <aside
          className="inicio-health-column"
          data-testid="inicio-health-summary"
          aria-label="Resumen operativo"
        >
          <h3>Salud operativa</h3>
          <p
            className="inicio-freshness"
            data-testid="inicio-freshness"
          >
            {freshnessLabel}
          </p>
          <ul className="inicio-ops-counts" data-testid="inicio-ops-counts">
            <li>
              Fallidas: <strong>{operationalCounts.failed}</strong>
            </li>
            <li>
              Bloqueadas: <strong>{operationalCounts.blocked}</strong>
            </li>
            <li>
              Programadas: <strong>{operationalCounts.pending}</strong>
            </li>
            <li>
              Pronto: <strong>{operationalCounts.dueSoon}</strong>
            </li>
            <li>
              Publicada reciente:{" "}
              <strong>{operationalCounts.recentlyPublished}</strong>
            </li>
          </ul>
          <p className="meta inicio-ops-disclaimer">
            Conteos operativos del calendario/pendientes — no métricas de
            alcance ni engagement.
          </p>
          {scheduleSnapshot ? (
            <p className="meta">
              Guardia LinkedIn:{" "}
              {scheduleSnapshot.linkedinPublicationEnabled ? "activa" : "off"}
            </p>
          ) : null}
        </aside>
      </div>
    </section>
  );
}
