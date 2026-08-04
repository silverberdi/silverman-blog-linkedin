import { useEffect, useMemo } from "react";
import {
  buildLocalMonthGrid,
  currentLocalMonth,
  dayNumberFromKey,
  localDayKey,
  monthLabel,
  monthsCoveringLocalMonth,
  operatorTimezoneCue,
  shiftMonth,
  sundayLocalWeekStart,
  todayLocalDayKey,
} from "../models/dateHelpers";
import {
  densityCueLevel,
  isDensityMember,
} from "../models/localDayDensity";
import { scheduleChannelLabel } from "../models/operatorLabels";
import {
  publicationStateLabel,
  type ScheduleItem,
} from "../models/supervision";
import { useSupervisionStore } from "../models/store";

function compactBadgeClass(item: ScheduleItem): string {
  if (item.critical || item.publicationState === "failed") {
    return "cal-badge cal-badge-failed";
  }
  if (item.blocked || item.publicationState === "blocked") {
    return "cal-badge cal-badge-blocked";
  }
  if (item.publicationState === "cancelled") {
    return "cal-badge cal-badge-cancelled";
  }
  return "cal-badge";
}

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
    setWeekCursor,
    selectedDayKey,
    setSelectedDayKey,
    selectedItemId,
    setSelectedItemId,
    loadScheduleForMonths,
    loading,
    openEventModal,
    openDayAgenda,
  } = useSupervisionStore();

  useEffect(() => {
    void loadScheduleForMonths(monthsCoveringLocalMonth(monthCursor), {
      preserveActionBanner: true,
    });
  }, [monthCursor.year, monthCursor.month, loadScheduleForMonths, monthCursor]);

  const todayKey = todayLocalDayKey();
  const tzCue = operatorTimezoneCue();
  const grid = useMemo(() => buildLocalMonthGrid(monthCursor), [monthCursor]);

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

  const monthDayKeys = useMemo(
    () => new Set(grid.filter((k): k is string => k !== null)),
    [grid],
  );

  const monthItemCount = useMemo(() => {
    let n = 0;
    for (const item of filteredScheduleItems) {
      const key = localDayKey(item.scheduledAtUtc);
      if (key && monthDayKeys.has(key)) {
        n += 1;
      }
    }
    return n;
  }, [filteredScheduleItems, monthDayKeys]);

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

  function goThisMonth() {
    const today = todayLocalDayKey();
    setMonthCursor(currentLocalMonth());
    openDayAgenda(today);
    setWeekCursor({ weekStartKey: sundayLocalWeekStart(today) });
  }

  function selectDay(dayKey: string, dayItems: ScheduleItem[]) {
    openDayAgenda(dayKey);
    if (dayItems[0]) {
      setSelectedItemId(dayItems[0].itemId);
    }
  }

  return (
    <section data-testid="month-calendar-view" className="month-calendar">
      <div className="section-heading calendar-heading">
        <div>
          <p className="eyebrow">Publication plan</p>
          <h2 className="section-title">Month</h2>
        </div>
        <span className="queue-count">{monthItemCount} items</span>
      </div>

      <div className="calendar-nav" data-testid="month-nav">
        <button
          type="button"
          className="secondary"
          data-testid="calendar-prev"
          onClick={() => goMonth(-1)}
          disabled={loading}
        >
          Previous
        </button>
        <h3 className="calendar-month-label" data-testid="calendar-month-label">
          {monthLabel(monthCursor)}
          {tzCue ? ` (${tzCue})` : ""}
        </h3>
        <button
          type="button"
          className="secondary"
          data-testid="calendar-next"
          onClick={() => goMonth(1)}
          disabled={loading}
        >
          Next
        </button>
        <button
          type="button"
          className="week-today-btn"
          data-testid="month-today"
          onClick={goThisMonth}
          disabled={loading}
        >
          Today
        </button>
      </div>

      <p className="sup-meta compact-help" data-testid="calendar-tz-note">
        Local calendar date placement
        {tzCue ? ` (${tzCue})` : ""}. Select a day for the agenda; select a chip
        to open the event modal.
      </p>

      {scheduleSnapshot?.issues && scheduleSnapshot.issues.length > 0 && (
        <div className="banner warn" data-testid="calendar-issues">
          Partial schedule data:{" "}
          {scheduleSnapshot.issues
            .map((issue) => `${issue.source}:${issue.reason}`)
            .join("; ")}
        </div>
      )}

      {monthItemCount === 0 && (
        <div
          className="calendar-empty-state calendar-empty-cue"
          data-testid="month-empty-state"
          role="status"
        >
          <p className="empty-state-title">No publications this month</p>
          <p className="meta">
            {filtersActive
              ? "Active filters hid every item in this month."
              : "Nothing is scheduled in this month after the current read."}
          </p>
          {filtersActive && (
            <button
              type="button"
              className="secondary"
              data-testid="month-clear-filters"
              onClick={resetFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      <div className="calendar-weekdays" aria-hidden="true">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="calendar-weekday">
            {d}
          </div>
        ))}
      </div>

      <div
        className="calendar-grid"
        data-testid="calendar-grid"
        role="grid"
        aria-label={`Month calendar ${monthLabel(monthCursor)}`}
      >
        {grid.map((dayKey, index) => {
          if (!dayKey) {
            return (
              <div
                key={`pad-${index}`}
                className="calendar-cell calendar-cell-pad"
                aria-hidden="true"
              />
            );
          }
          const dayItems = itemsByDay.get(dayKey) ?? [];
          const isToday = dayKey === todayKey;
          const isSelected = dayKey === selectedDayKey;
          const isEmpty = dayItems.length === 0;
          const densityCount = densityByDay.get(dayKey) ?? 0;
          const cue = densityCueLevel(densityCount);
          return (
            <div
              key={dayKey}
              className={[
                "calendar-cell",
                isToday ? "is-today" : "",
                isSelected ? "is-selected" : "",
                isEmpty ? "is-empty" : "",
                cue === "full" ? "day-density-full" : "",
                cue === "over" ? "day-density-over" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              data-testid={`calendar-day-${dayKey}`}
              data-day={dayKey}
              data-density={cue}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              onClick={() => selectDay(dayKey, dayItems)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  selectDay(dayKey, dayItems);
                }
              }}
            >
              <span className="calendar-day-num">
                {dayNumberFromKey(dayKey)}
                {isToday ? " · today" : ""}
              </span>
              {cue === "full" && (
                <span
                  className="day-density-cue day-density-full"
                  data-testid="day-density-full"
                >
                  Full (2)
                </span>
              )}
              {cue === "over" && (
                <span
                  className="day-density-cue day-density-over"
                  data-testid="day-density-over"
                >
                  Over capacity ({densityCount})
                </span>
              )}
              {isEmpty ? (
                <span className="calendar-empty">No items</span>
              ) : (
                <ul className="calendar-day-items">
                  {dayItems.slice(0, 3).map((item) => (
                    <li
                      key={item.itemId}
                      className={[
                        item.itemId === selectedItemId
                          ? "is-selected-item"
                          : "",
                        compactBadgeClass(item),
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      style={{ borderLeftColor: item.statusColor }}
                      data-risk={
                        item.critical || item.publicationState === "failed"
                          ? "failed"
                          : item.blocked ||
                              item.publicationState === "blocked"
                            ? "blocked"
                            : item.publicationState === "cancelled"
                              ? "cancelled"
                              : "routine"
                      }
                      data-publication-state={item.publicationState}
                    >
                      <button
                        type="button"
                        className="calendar-day-item-btn"
                        data-testid="schedule-open-month"
                        data-item-id={item.itemId}
                        title={
                          item.title ||
                          item.variantId ||
                          item.campaignId ||
                          item.itemId
                        }
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedDayKey(dayKey);
                          openEventModal(item.itemId, "month");
                        }}
                      >
                        <span
                          className="status-pill status-pill-compact"
                          style={{ backgroundColor: item.statusColor }}
                        >
                          {publicationStateLabel(
                            item.publicationState,
                            item.linkedinApiPublished,
                          )}
                        </span>{" "}
                        {item.cadenceConflict ? (
                          <span
                            className="cadence-conflict-indicator"
                            data-testid="cadence-conflict-indicator"
                            title="Cadence conflict — slot would be blocked at send"
                            aria-label="Cadence conflict"
                          >
                            !
                          </span>
                        ) : null}{" "}
                        {item.sequenceConflict ? (
                          <span
                            className="sequence-conflict-indicator"
                            data-testid="sequence-conflict-indicator"
                            title="Sequence block — earlier variant still awaiting publication"
                            aria-label="Sequence block"
                          >
                            S
                          </span>
                        ) : null}{" "}
                        <span
                          className="cal-channel-label"
                          data-testid="cal-channel-label"
                        >
                          {scheduleChannelLabel(item.channel)}
                        </span>{" "}
                        <span className="title-cell">
                          {item.title || item.variantId || item.campaignId}
                        </span>
                      </button>
                    </li>
                  ))}
                  {dayItems.length > 3 && (
                    <li className="calendar-more">
                      <button
                        type="button"
                        className="calendar-more-btn"
                        data-testid="calendar-day-more"
                        onClick={(event) => {
                          event.stopPropagation();
                          selectDay(dayKey, dayItems);
                        }}
                      >
                        +{dayItems.length - 3} more
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
