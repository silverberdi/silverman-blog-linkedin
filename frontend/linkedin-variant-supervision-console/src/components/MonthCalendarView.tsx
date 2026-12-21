import { useEffect, useMemo } from "react";
import {
  localDayKey,
  monthLabel,
  monthsCoveringLocalMonth,
  shiftMonth,
} from "../models/dateHelpers";
import {
  isDensityMember,
} from "../models/localDayDensity";
import type { ScheduleItem } from "../models/supervision";
import { useSupervisionStore } from "../models/store";
import { FullCalendarPlanningSurface } from "./FullCalendarPlanningSurface";

/**
 * First-class Month calendar density view (US-040B / US-040G secondary / US-111).
 * Event chips open EventModal (US-040H). Day chrome / empty cell / “+N more”
 * opens controlled SelectedDayAgenda (US-111) — not an uncontrolled multi-item dump.
 * Operator-local day placement (US-040I).
 */
export function MonthCalendarView() {
  const {
    scheduleSnapshot,
    filteredScheduleItems,
    filters,
    resetFilters,
    monthCursor,
    setMonthCursor,
    selectedDayKey,
    setSelectedDayKey,
    selectedItemId,
    setSelectedItemId,
    loadScheduleForMonths,
    loading,
    openEventModal,
    openDayAgenda,
    openScheduleEditor,
  } = useSupervisionStore();

  useEffect(() => {
    void loadScheduleForMonths(monthsCoveringLocalMonth(monthCursor), {
      preserveActionBanner: true,
    });
  }, [monthCursor.year, monthCursor.month, loadScheduleForMonths, monthCursor]);

  const itemsByDay = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const item of filteredScheduleItems) {
      const key = localDayKey(item.scheduledAtUtc);
      if (!key) {
        continue;
      }
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [filteredScheduleItems]);

  /** Density cues use unfiltered snapshot for honesty (US-040K). */
  const densityByDay = useMemo(() => {
    const map = new Map<string, number>();
    const allItems = scheduleSnapshot?.items ?? filteredScheduleItems;
    for (const item of allItems) {
      if (!isDensityMember(item)) {
        continue;
      }
      const key = localDayKey(item.scheduledAtUtc);
      if (!key) {
        continue;
      }
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [scheduleSnapshot?.items, filteredScheduleItems]);

  const filtersActive =
    filters.channel !== "all" ||
    filters.campaignQuery.trim() !== "" ||
    filters.publicationStates.length > 0 ||
    filters.blockedOnly ||
    filters.dueSoonOnly;

  function goMonth(delta: number) {
    const next = shiftMonth(monthCursor, delta);
    setMonthCursor(next);
    setSelectedDayKey(null);
  }

  function selectDay(dayKey: string, dayItems: ScheduleItem[]) {
    openDayAgenda(dayKey);
    if (dayItems[0]) {
      setSelectedItemId(dayItems[0].itemId);
    }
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
      entry: "month",
    });
  }

  return (
    <section data-testid="month-calendar-view" className="month-calendar grid min-w-0 gap-4">
      {false && (scheduleSnapshot?.issues?.length ?? 0) > 0 && (
        <div
          className="banner warn rounded-panel border border-warning/50 bg-warning-soft p-3 text-sm font-bold text-warning"
          data-testid="calendar-issues"
        >
          Datos parciales de calendario:{" "}
          {scheduleSnapshot?.issues?.map((issue) => `${issue.source}:${issue.reason}`).join("; ") ?? ""}
        </div>
      )}

      {false && filteredScheduleItems.length === 0 && (
        <div
          className="calendar-empty-state calendar-empty-cue rounded-panel border border-border bg-surface p-5"
          data-testid="month-empty-state"
          role="status"
        >
          <p className="empty-state-title">Sin publicaciones este mes</p>
          <p className="meta">
            {filtersActive
              ? "Los filtros activos ocultaron todos los ítems de este mes."
              : "No hay nada programado para este mes en la lectura actual."}
          </p>
          {filtersActive && (
            <button
              type="button"
              className="secondary mt-3 inline-flex min-h-touch items-center justify-center rounded-control border border-border-strong bg-surface-raised px-4 py-2 font-bold text-ink hover:border-accent/60 hover:text-accent"
              data-testid="month-clear-filters"
              onClick={resetFilters}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      )}

      <h3 className="sr-only" data-testid="calendar-month-label">
        {monthLabel(monthCursor)}
      </h3>
      <p className="sr-only" data-testid="calendar-tz-note">
        Local calendar date uses operator-local time.
      </p>
      <FullCalendarPlanningSurface
        mode="month"
        initialDate={`${monthCursor.year}-${String(monthCursor.month).padStart(2, "0")}-01`}
        items={filteredScheduleItems}
        itemsByDay={itemsByDay}
        densityByDay={densityByDay}
        selectedDayKey={selectedDayKey}
        selectedItemId={selectedItemId}
        loading={loading}
        onPrevious={() => goMonth(-1)}
        onNext={() => goMonth(1)}
        onOpenDay={(dayKey) => selectDay(dayKey, itemsByDay.get(dayKey) ?? [])}
        onOpenEvent={(itemId) => openEventModal(itemId, "month")}
        onMoveEvent={openMoveEditor}
      />
      {scheduleSnapshot && scheduleSnapshot.issues.length > 0 && (
        <div className="banner warn rounded-panel border border-warning/50 bg-warning-soft p-3 text-sm font-bold text-warning" data-testid="calendar-issues">
          Datos parciales de calendario: {scheduleSnapshot.issues.map((issue) => `${issue.source}:${issue.reason}`).join("; ")}
        </div>
      )}
      {filteredScheduleItems.length === 0 && (
        <div className="calendar-empty-state calendar-empty-cue rounded-panel border border-border bg-surface p-5" data-testid="month-empty-state" role="status">
          <p className="empty-state-title">Sin publicaciones este mes</p>
          <p className="meta">{filtersActive ? "Los filtros activos ocultaron todos los ítems de este mes." : "No hay nada programado para este mes en la lectura actual."}</p>
          {filtersActive ? <button type="button" className="secondary mt-3 inline-flex min-h-touch items-center justify-center rounded-control border border-border-strong bg-surface-raised px-4 py-2 font-bold text-ink hover:border-accent/60 hover:text-accent" data-testid="month-clear-filters" onClick={resetFilters}>Limpiar filtros</button> : null}
        </div>
      )}
    </section>
  );
}
