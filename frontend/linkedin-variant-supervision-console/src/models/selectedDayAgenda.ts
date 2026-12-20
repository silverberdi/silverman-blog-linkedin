/**
 * US-111 — SelectedDayAgenda helpers over the shared schedule snapshot.
 * No second calendar SoT; reuse filtered + unfiltered schedule items only.
 */
import { localDayKey } from "./dateHelpers";
import type { ScheduleItem } from "./supervision";

export type DayAgendaEmptyKind = "has_items" | "truly_empty" | "filter_hidden";

/** Chronological items for a local day key from a schedule item list. */
export function itemsForSelectedDay(
  items: readonly ScheduleItem[],
  dayKey: string | null,
): ScheduleItem[] {
  if (!dayKey) {
    return [];
  }
  return items
    .filter((item) => localDayKey(item.scheduledAtUtc) === dayKey)
    .slice()
    .sort((a, b) =>
      (a.scheduledAtUtc ?? "").localeCompare(b.scheduledAtUtc ?? ""),
    );
}

/**
 * Honest empty classification for the selected day agenda.
 * - has_items: filtered list has rows
 * - filter_hidden: filters hid everything but unfiltered day has items
 * - truly_empty: no items even before filters
 */
export function selectedDayAgendaEmptyKind(
  filteredItems: readonly ScheduleItem[],
  allItems: readonly ScheduleItem[],
  dayKey: string | null,
): DayAgendaEmptyKind {
  if (!dayKey) {
    return "truly_empty";
  }
  const filtered = itemsForSelectedDay(filteredItems, dayKey);
  if (filtered.length > 0) {
    return "has_items";
  }
  const unfiltered = itemsForSelectedDay(allItems, dayKey);
  if (unfiltered.length > 0) {
    return "filter_hidden";
  }
  return "truly_empty";
}
