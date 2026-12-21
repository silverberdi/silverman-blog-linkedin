import { useEffect, useMemo } from "react";
import {
  buildLocalWeekDayKeys,
  localDayKey,
  monthsCoveringWeek,
  monthCursorFromDayKey,
  shiftWeek,
} from "../models/dateHelpers";
import {
  isDensityMember,
} from "../models/localDayDensity";
import type { ScheduleItem } from "../models/supervision";
import { useSupervisionStore } from "../models/store";
import { FullCalendarPlanningSurface } from "./FullCalendarPlanningSurface";

/**
 * Week day-column calendar (US-040G design D1) — not an hour time-grid.
 * Operator-local day placement with local time + timezone cue on chips (US-040I).
 */
export function WeekView() {
  const {
    scheduleSnapshot,
    filteredScheduleItems,
    filters,
    resetFilters,
    weekCursor,
    setWeekCursor,
    setMonthCursor,
    setSelectedDayKey,
    openEventModal,
    openDayAgenda,
    loadScheduleForMonths,
    loading,
    openScheduleEditor,
  } = useSupervisionStore();

  useEffect(() => {
    const months = monthsCoveringWeek(weekCursor.weekStartKey);
    setMonthCursor(monthCursorFromDayKey(weekCursor.weekStartKey));
    void loadScheduleForMonths(months, { preserveActionBanner: true });
  }, [
    weekCursor.weekStartKey,
    loadScheduleForMonths,
    setMonthCursor,
  ]);

  const dayKeys = useMemo(
    () => buildLocalWeekDayKeys(weekCursor.weekStartKey),
    [weekCursor.weekStartKey],
  );

  const itemsByDay = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const key of dayKeys) {
      map.set(key, []);
    }
    for (const item of filteredScheduleItems) {
      const key = localDayKey(item.scheduledAtUtc);
      if (!key || !map.has(key)) {
        continue;
      }
      map.get(key)!.push(item);
    }
    for (const list of map.values()) {
      list.sort((a, b) =>
        (a.scheduledAtUtc ?? "").localeCompare(b.scheduledAtUtc ?? ""),
      );
    }
    return map;
  }, [filteredScheduleItems, dayKeys]);

  /** Density cues use unfiltered snapshot for honesty (US-040K). */
  const densityByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const key of dayKeys) {
      map.set(key, 0);
    }
    const allItems = scheduleSnapshot?.items ?? filteredScheduleItems;
    for (const item of allItems) {
      if (!isDensityMember(item)) {
        continue;
      }
      const key = localDayKey(item.scheduledAtUtc);
      if (!key || !map.has(key)) {
        continue;
      }
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [scheduleSnapshot?.items, filteredScheduleItems, dayKeys]);

  const filtersActive =
    filters.channel !== "all" ||
    filters.campaignQuery.trim() !== "" ||
    filters.publicationStates.length > 0 ||
    filters.blockedOnly ||
    filters.dueSoonOnly;

  function goWeek(delta: number) {
    setWeekCursor(shiftWeek(weekCursor, delta));
    setSelectedDayKey(null);
  }

  function openMoveEditor(itemId: string, proposedScheduledAtUtc: string) {
    const item = filteredScheduleItems.find((candidate) => candidate.itemId === itemId);
    if (!item) {
      return;
    }
    openScheduleEditor({
      channel: item.channel,
      itemId: item.itemId,
      title: item.title,
      scheduledAtUtc: item.scheduledAtUtc,
      proposedScheduledAtUtc,
      scheduleEditable: item.scheduleEditable,
      scheduleEditBlockReason: item.scheduleEditBlockReason,
      campaignId: item.campaignId,
      variantId: item.variantId,
      calendarItemId: item.calendarItemId,
      entry: "week",
    });
  }

  return (
    <section data-testid="week-view" className="week-view grid min-w-0 gap-4">
      {/* Status is intentionally rendered after the calendar grid. */}
      {false && (scheduleSnapshot?.issues?.length ?? 0) > 0 && (
        <div
          className="banner warn rounded-panel border border-warning/50 bg-warning-soft p-3 text-sm font-bold text-warning"
          data-testid="week-issues"
        >
          Datos parciales de calendario:{" "}
          {scheduleSnapshot?.issues?.map((issue) => `${issue.source}:${issue.reason}`).join("; ") ?? ""}
        </div>
      )}

      {false && filteredScheduleItems.length === 0 && (
        <div
          className="calendar-empty-state calendar-empty-cue rounded-panel border border-border bg-surface p-5"
          data-testid="week-empty-state"
          role="status"
        >
          <p className="empty-state-title">Sin publicaciones esta semana</p>
          <p className="meta">
            {filtersActive
              ? "Los filtros activos ocultaron todos los ítems de esta semana."
              : "No hay nada programado para esta semana en la lectura actual."}
          </p>
          {filtersActive && (
            <button
              type="button"
              className="secondary mt-3 inline-flex min-h-touch items-center justify-center rounded-control border border-border-strong bg-surface-raised px-4 py-2 font-bold text-ink hover:border-accent/60 hover:text-accent"
              data-testid="week-clear-filters"
              onClick={resetFilters}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      )}

      <FullCalendarPlanningSurface
        mode="week"
        initialDate={weekCursor.weekStartKey}
        items={filteredScheduleItems}
        itemsByDay={itemsByDay}
        densityByDay={densityByDay}
        loading={loading}
        onPrevious={() => goWeek(-1)}
        onNext={() => goWeek(1)}
        onOpenDay={openDayAgenda}
        onOpenEvent={(itemId) => openEventModal(itemId, "week")}
        onMoveEvent={openMoveEditor}
      />
      {scheduleSnapshot && scheduleSnapshot.issues.length > 0 && (
        <div
          className="banner warn rounded-panel border border-warning/50 bg-warning-soft p-3 text-sm font-bold text-warning"
          data-testid="week-issues"
        >
          Datos parciales de calendario: {" "}
          {scheduleSnapshot.issues.map((issue) => `${issue.source}:${issue.reason}`).join("; ")}
        </div>
      )}
      {filteredScheduleItems.length === 0 && (
        <div className="calendar-empty-state calendar-empty-cue rounded-panel border border-border bg-surface p-5" data-testid="week-empty-state" role="status">
          <p className="empty-state-title">Sin publicaciones esta semana</p>
          <p className="meta">
            {filtersActive ? "Los filtros activos ocultaron todos los ítems de esta semana." : "No hay nada programado para esta semana en la lectura actual."}
          </p>
          {filtersActive ? <button type="button" className="secondary mt-3 inline-flex min-h-touch items-center justify-center rounded-control border border-border-strong bg-surface-raised px-4 py-2 font-bold text-ink hover:border-accent/60 hover:text-accent" data-testid="week-clear-filters" onClick={resetFilters}>Limpiar filtros</button> : null}
        </div>
      )}
    </section>
  );
}
