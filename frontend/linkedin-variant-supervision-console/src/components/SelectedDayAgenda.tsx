/**
 * US-111 — Selected-day agenda (desktop side panel / mobile bottom sheet).
 * Day-planning surface; EventModal remains the primary per-item action surface.
 */
import {
  formatLocalDisplay,
  formatLocalTime,
  operatorTimezoneCue,
} from "../models/dateHelpers";
import {
  itemsForSelectedDay,
  selectedDayAgendaEmptyKind,
} from "../models/selectedDayAgenda";
import { scheduleChannelLabel, OPERATOR_ENTITY } from "../models/operatorLabels";
import { publicationStateLabel } from "../models/supervision";
import { useSupervisionStore } from "../models/store";

export function SelectedDayAgenda() {
  const {
    dayAgendaOpen,
    closeDayAgenda,
    selectedDayKey,
    scheduleSnapshot,
    filteredScheduleItems,
    resetFilters,
    openEventModal,
    setActiveWorkArea,
    setSelectedArticleId,
    setSistemaRecoveryFocus,
    setSistemaHealthFocus,
    setSelectedRecoveryCampaignId,
    activeView,
  } = useSupervisionStore();

  if (!dayAgendaOpen || !selectedDayKey) {
    return null;
  }

  const allItems = scheduleSnapshot?.items ?? filteredScheduleItems;
  const dayItems = itemsForSelectedDay(filteredScheduleItems, selectedDayKey);
  const emptyKind = selectedDayAgendaEmptyKind(
    filteredScheduleItems,
    allItems,
    selectedDayKey,
  );
  const tzCue = operatorTimezoneCue();
  const entry = activeView === "month" ? "month" : "week";

  function openArticle(campaignId: string) {
    setSelectedArticleId(campaignId);
    setActiveWorkArea("articulos");
    closeDayAgenda();
  }

  function openRecovery(campaignId: string) {
    setSelectedRecoveryCampaignId(campaignId);
    setSistemaRecoveryFocus(true);
    setActiveWorkArea("sistema");
    closeDayAgenda();
  }

  function openHealth() {
    setSistemaHealthFocus(true);
    setActiveWorkArea("sistema");
    closeDayAgenda();
  }

  const panel = (
    <aside
      className="selected-day-agenda"
      data-testid="selected-day-agenda"
      aria-label={`Agenda del día ${selectedDayKey}`}
    >
      <div className="selected-day-agenda-header">
        <div>
          <p className="eyebrow">Agenda del día</p>
          <h3 className="section-title" data-testid="selected-day-agenda-title">
            {selectedDayKey}
            {tzCue ? ` (${tzCue})` : ""}
          </h3>
        </div>
        <button
          type="button"
          className="secondary"
          data-testid="selected-day-agenda-close"
          onClick={closeDayAgenda}
        >
          Cerrar
        </button>
      </div>

      <p className="sup-meta compact-help" data-testid="selected-day-agenda-tz">
        Horario local del operador
        {tzCue ? ` (${tzCue})` : ""}. La hora UTC no es la presentación principal.
      </p>

      {emptyKind === "truly_empty" && (
        <div
          className="calendar-empty-state"
          data-testid="selected-day-agenda-empty"
          role="status"
        >
          <p className="empty-state-title">Nada programado este día</p>
          <p className="meta">
            No hay publicaciones blog ni LinkedIn en esta fecha (sin filtros
            ocultando ítems).
          </p>
        </div>
      )}

      {emptyKind === "filter_hidden" && (
        <div
          className="calendar-empty-state"
          data-testid="selected-day-agenda-filter-hidden"
          role="status"
        >
          <p className="empty-state-title">Filtros ocultaron ítems</p>
          <p className="meta">
            Hay publicaciones este día, pero los filtros activos las ocultan.
          </p>
          <button
            type="button"
            className="secondary"
            data-testid="selected-day-agenda-clear-filters"
            onClick={resetFilters}
          >
            Clear filters
          </button>
        </div>
      )}

      {emptyKind === "has_items" && (
        <ul className="agenda-list" data-testid="selected-day-agenda-list">
          {dayItems.map((item) => {
            const stateLabel = publicationStateLabel(
              item.publicationState,
              item.linkedinApiPublished,
            );
            const channel = scheduleChannelLabel(item.channel);
            const localTime = formatLocalTime(item.scheduledAtUtc);
            const localFull = formatLocalDisplay(item.scheduledAtUtc);
            const needsRecovery =
              item.critical ||
              item.blocked ||
              item.publicationState === "failed" ||
              item.publicationState === "blocked";
            return (
              <li
                key={item.itemId}
                className={[
                  "calendar-chip",
                  item.blocked || item.publicationState === "blocked"
                    ? "calendar-chip-blocked"
                    : "",
                  item.critical || item.publicationState === "failed"
                    ? "calendar-chip-failed"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{ borderLeftColor: item.statusColor }}
                data-testid={`selected-day-agenda-row-${item.itemId}`}
                data-channel={item.channel}
                data-publication-state={item.publicationState}
              >
                <button
                  type="button"
                  className="selected-day-agenda-row-primary"
                  data-testid="selected-day-agenda-open-detail"
                  onClick={() => openEventModal(item.itemId, entry)}
                >
                  <div className="calendar-chip-title">
                    {item.title || item.variantId || item.campaignId || item.itemId}
                  </div>
                  <div className="calendar-chip-meta">
                    <span data-testid="selected-day-agenda-channel">{channel}</span>
                    {" · "}
                    <span
                      className="status-pill status-pill-compact"
                      style={{ backgroundColor: item.statusColor }}
                      data-testid="selected-day-agenda-state"
                    >
                      {stateLabel}
                    </span>
                    {" · "}
                    <span
                      className="mono"
                      data-testid="selected-day-agenda-local-time"
                      title={localFull}
                    >
                      {localTime || localFull}
                    </span>
                  </div>
                </button>
                <div className="calendar-chip-actions selected-day-agenda-secondary">
                  {item.campaignId ? (
                    <button
                      type="button"
                      className="row-action"
                      data-testid="selected-day-agenda-open-article"
                      onClick={() => openArticle(item.campaignId!)}
                    >
                      Abrir {OPERATOR_ENTITY.article}
                    </button>
                  ) : null}
                  {needsRecovery && item.campaignId ? (
                    <button
                      type="button"
                      className="row-action"
                      data-testid="selected-day-agenda-open-recovery"
                      onClick={() => openRecovery(item.campaignId!)}
                    >
                      Abrir Recovery
                    </button>
                  ) : null}
                  {item.channel === "linkedin" && needsRecovery ? (
                    <button
                      type="button"
                      className="row-action"
                      data-testid="selected-day-agenda-open-health"
                      onClick={openHealth}
                    >
                      LinkedIn Health
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );

  return (
    <div className="selected-day-agenda-root" data-testid="selected-day-agenda-root">
      <button
        type="button"
        className="selected-day-agenda-backdrop"
        data-testid="selected-day-agenda-backdrop"
        aria-label="Cerrar agenda"
        onClick={closeDayAgenda}
      />
      {panel}
    </div>
  );
}
