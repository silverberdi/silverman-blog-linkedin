import type {
  DayCellContentArg,
  DayCellMountArg,
  EventClickArg,
  EventContentArg,
  EventDropArg,
  EventInput,
  EventMountArg,
  MoreLinkArg,
  MoreLinkContentArg,
} from "@fullcalendar/core";
import esLocale from "@fullcalendar/core/locales/es";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin, { type DateClickArg } from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import { ChevronLeft, ChevronRight, FileText, Linkedin } from "lucide-react";
import { useState } from "react";
import {
  dayNumberFromKey,
  formatLocalTime,
} from "../models/dateHelpers";
import { densityCueLevel } from "../models/localDayDensity";
import { scheduleChannelLabel } from "../models/operatorLabels";
import {
  publicationStateLabel,
  type ScheduleItem,
} from "../models/supervision";
import { Badge, Button, cn } from "./ui";

type PlanningMode = "week" | "month";

type FullCalendarPlanningSurfaceProps = {
  mode: PlanningMode;
  initialDate: string;
  items: ScheduleItem[];
  itemsByDay: Map<string, ScheduleItem[]>;
  densityByDay: Map<string, number>;
  selectedDayKey?: string | null;
  selectedItemId?: string | null;
  loading?: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onOpenDay: (dayKey: string) => void;
  onOpenEvent: (itemId: string) => void;
  onMoveEvent: (itemId: string, proposedScheduledAtUtc: string) => void;
};

function localKeyFromDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function eventTone(item: ScheduleItem): "accent" | "neutral" | "success" | "warning" | "danger" {
  if (item.critical || item.publicationState === "failed") {
    return "danger";
  }
  if (item.blocked || item.publicationState === "blocked") {
    return "warning";
  }
  if (item.publicationState === "published" || item.publicationState === "completed") {
    return "success";
  }
  return item.channel === "x" ? "accent" : "neutral";
}

function eventRisk(item: ScheduleItem): "failed" | "blocked" | "cancelled" | "routine" {
  if (item.critical || item.publicationState === "failed") {
    return "failed";
  }
  if (item.blocked || item.publicationState === "blocked") {
    return "blocked";
  }
  if (item.publicationState === "cancelled") {
    return "cancelled";
  }
  return "routine";
}

function eventTitle(item: ScheduleItem): string {
  return item.title || item.variantId || item.campaignId || item.itemId;
}

function eventSubtitle(item: ScheduleItem): string | null {
  if (item.channel === "linkedin" && item.audience && item.audience !== item.title) {
    return item.audience;
  }
  if (item.channel === "x" && item.xText) {
    return item.xText;
  }
  return item.audience;
}

function ChannelIcon({ channel }: { channel: ScheduleItem["channel"] }) {
  if (channel === "linkedin") {
    return <Linkedin className="silverman-fc-channel-icon" aria-hidden="true" />;
  }
  if (channel === "blog") {
    return <FileText className="silverman-fc-channel-icon" aria-hidden="true" />;
  }
  return (
    <span className="silverman-fc-channel-icon silverman-fc-channel-x" aria-hidden="true">
      X
    </span>
  );
}

function compactLocalTime(iso?: string | null): string {
  if (!iso) {
    return "-";
  }
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) {
    return "-";
  }
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function eventDetailText(item: ScheduleItem): string {
  const subtitle = eventSubtitle(item);
  return [
    eventTitle(item),
    subtitle ? `Detalle: ${subtitle}` : "",
    `Canal: ${scheduleChannelLabel(item.channel)}`,
    `Estado: ${publicationStateLabel(
      item.publicationState,
      item.linkedinApiPublished,
      item.channel,
    )}`,
    `Hora local: ${formatLocalTime(item.scheduledAtUtc)}`,
    item.cadenceConflict ? "Conflicto de cadencia" : "",
    item.sequenceConflict ? "Bloqueo de secuencia" : "",
  ].filter(Boolean).join("\n");
}

export function FullCalendarPlanningSurface({
  mode,
  initialDate,
  items,
  itemsByDay,
  densityByDay,
  selectedDayKey,
  selectedItemId,
  loading = false,
  onPrevious,
  onNext,
  onOpenDay,
  onOpenEvent,
  onMoveEvent,
}: FullCalendarPlanningSurfaceProps) {
  const [hoveredItem, setHoveredItem] = useState<{
    item: ScheduleItem;
    left: number;
    top: number;
  } | null>(null);

  const events: EventInput[] = items
    .filter((item): item is ScheduleItem & { scheduledAtUtc: string } => Boolean(item.scheduledAtUtc))
    .map((item) => ({
      id: item.itemId,
      title: eventTitle(item),
      start: item.scheduledAtUtc,
      allDay: false,
      extendedProps: { item },
      backgroundColor: "transparent",
      borderColor: item.statusColor,
      classNames: [
        "silverman-fc-event",
        item.scheduleEditable ? "silverman-fc-event-movable" : "silverman-fc-event-readonly",
        `silverman-fc-event-${item.channel}`,
        `silverman-fc-event-${item.publicationState}`,
        eventRisk(item) !== "routine" ? `silverman-fc-event-${eventRisk(item)}` : "",
      ].filter(Boolean),
    }));

  function renderDayCell(arg: DayCellContentArg) {
    const dayKey = localKeyFromDate(arg.date);
    const densityCount = densityByDay.get(dayKey) ?? 0;
    const cue = densityCueLevel(densityCount);
    const isToday = arg.isToday;
    const isSelected = dayKey === selectedDayKey;
    const isEmpty = (itemsByDay.get(dayKey) ?? []).length === 0;

    return (
      <div
        className={cn(
          "silverman-fc-day-top",
          isToday && "is-today",
          isSelected && "is-selected",
          isEmpty && "is-empty",
        )}
      >
        <span className={mode === "week" ? "week-day-num" : "calendar-day-num"}>
          {dayNumberFromKey(dayKey)}
          {isToday ? " · hoy" : ""}
        </span>
        {cue === "full" ? (
          <span className="day-density-cue day-density-full" data-testid="day-density-full">
            Lleno (2)
          </span>
        ) : null}
        {cue === "over" ? (
          <span className="day-density-cue day-density-over" data-testid="day-density-over">
            Sobrecupo ({densityCount})
          </span>
        ) : null}
        {isEmpty ? <span className="calendar-empty">Sin ítems</span> : null}
      </div>
    );
  }

  function markDayCell(arg: DayCellMountArg) {
    const dayKey = localKeyFromDate(arg.date);
    const densityCount = densityByDay.get(dayKey) ?? 0;
    const cue = densityCueLevel(densityCount);

    arg.el.setAttribute(
      "data-testid",
      mode === "week" ? `week-day-${dayKey}` : `calendar-day-${dayKey}`,
    );
    arg.el.setAttribute("data-day", dayKey);
    arg.el.setAttribute("data-density", cue);
    arg.el.setAttribute("role", "button");
    arg.el.setAttribute("tabindex", "0");
    arg.el.addEventListener("click", (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest(".fc-event, .fc-daygrid-more-link")) {
        return;
      }
      arg.el.classList.add("is-selected");
      onOpenDay(dayKey);
    });
    arg.el.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      event.preventDefault();
      arg.el.classList.add("is-selected");
      onOpenDay(dayKey);
    });
  }

  function dayCellClasses(arg: DayCellContentArg) {
    const dayKey = localKeyFromDate(arg.date);
    const densityCount = densityByDay.get(dayKey) ?? 0;
    const cue = densityCueLevel(densityCount);
    const dayItems = itemsByDay.get(dayKey) ?? [];

    return [
      mode === "week" ? "week-day-column" : "calendar-cell",
      arg.isToday ? "is-today" : "",
      dayKey === selectedDayKey ? "is-selected" : "",
      dayItems.length === 0 ? "is-empty" : "",
      cue === "full" ? "day-density-full" : "",
      cue === "over" ? "day-density-over" : "",
    ].filter(Boolean);
  }

  function renderEvent(arg: EventContentArg) {
    const item = arg.event.extendedProps.item as ScheduleItem | undefined;
    if (!item) {
      return <span>{arg.event.title}</span>;
    }
    const testId = mode === "week" ? "week-event-chip" : "schedule-open-month";
    const detailText = eventDetailText(item);
    const stateLabel = publicationStateLabel(
      item.publicationState,
      item.linkedinApiPublished,
      item.channel,
    );

    if (mode === "month") {
      return (
        <div
          className={cn(
            "cal-badge",
            "silverman-fc-event-content",
            "silverman-fc-event-content-month",
            `silverman-fc-event-tone-${eventTone(item)}`,
            selectedItemId === item.itemId && "is-selected-item",
          )}
          data-testid={testId}
          data-item-id={item.itemId}
          data-channel={item.channel}
          data-publication-state={item.publicationState}
          data-risk={eventRisk(item)}
          aria-label={detailText.replace(/\n/g, ". ")}
          onMouseEnter={(event) =>
            setHoveredItem({
              item,
              left: event.clientX,
              top: event.clientY,
            })
          }
          onMouseMove={(event) =>
            setHoveredItem({
              item,
              left: event.clientX,
              top: event.clientY,
            })
          }
          onMouseLeave={() => setHoveredItem(null)}
        >
          <span className="silverman-fc-event-title title-cell">
            <ChannelIcon channel={item.channel} />
            <span>{eventTitle(item)}</span>
          </span>
          <span className="silverman-fc-event-compact-meta">
            <span>{compactLocalTime(item.scheduledAtUtc)}</span>
            <span className="silverman-fc-event-state">{stateLabel}</span>
          </span>
          {item.cadenceConflict ? (
            <span
              className="cadence-conflict-indicator"
              data-testid="cadence-conflict-indicator"
              aria-label="Conflicto de cadencia"
            >
              !
            </span>
          ) : null}
          {item.sequenceConflict ? (
            <span
              className="sequence-conflict-indicator"
              data-testid="sequence-conflict-indicator"
              aria-label="Bloqueo de secuencia"
            >
              S
            </span>
          ) : null}
        </div>
      );
    }

    return (
      <div
        className={cn(
          mode === "week" ? "week-event-chip" : "cal-badge",
          "silverman-fc-event-content",
          selectedItemId === item.itemId && "is-selected-item",
        )}
        data-testid={testId}
        data-item-id={item.itemId}
        data-channel={item.channel}
        data-publication-state={item.publicationState}
        data-risk={eventRisk(item)}
        aria-label={detailText.replace(/\n/g, ". ")}
      >
        <span className="silverman-fc-event-title title-cell">
          <ChannelIcon channel={item.channel} />
          <span>{eventTitle(item)}</span>
        </span>
        <span className="silverman-fc-event-meta">
          <span className="cal-channel-label" data-testid="cal-channel-label">
            {scheduleChannelLabel(item.channel)}
          </span>
          <span className="mono">{formatLocalTime(item.scheduledAtUtc)}</span>
        </span>
        <Badge tone={eventTone(item)} className="status-pill status-pill-compact">
          {stateLabel}
        </Badge>
        {item.cadenceConflict ? (
          <span
            className="cadence-conflict-indicator"
            data-testid="cadence-conflict-indicator"
            title="Conflicto de cadencia: este horario se bloquearía al enviar"
            aria-label="Conflicto de cadencia"
          >
            !
          </span>
        ) : null}
        {item.sequenceConflict ? (
          <span
            className="sequence-conflict-indicator"
            data-testid="sequence-conflict-indicator"
            title="Bloqueo de secuencia: una variante anterior sigue pendiente"
            aria-label="Bloqueo de secuencia"
          >
            S
          </span>
        ) : null}
      </div>
    );
  }

  function renderMoreLink(arg: MoreLinkContentArg) {
    return <span data-testid="calendar-day-more">+{arg.num} más</span>;
  }

  function handleMoreLink(arg: MoreLinkArg) {
    onOpenDay(localKeyFromDate(arg.date));
    return arg.view.type;
  }

  function handleDateClick(arg: DateClickArg) {
    onOpenDay(arg.dateStr);
  }

  function handleEventClick(arg: EventClickArg) {
    arg.jsEvent.preventDefault();
    const item = arg.event.extendedProps.item as ScheduleItem | undefined;
    if (item) {
      onOpenEvent(item.itemId);
    }
  }

  function handleEventDrop(arg: EventDropArg) {
    const item = arg.event.extendedProps.item as ScheduleItem | undefined;
    const proposed = arg.event.start;
    arg.revert();
    setHoveredItem(null);
    if (!item || !proposed) {
      return;
    }
    onMoveEvent(item.itemId, proposed.toISOString().replace(/\.\d{3}Z$/, "Z"));
  }

  function removeNativeTooltip(arg: EventMountArg) {
    arg.el.removeAttribute("title");
  }

  return (
    <div
      className={cn(
        "calendar-frame silverman-fullcalendar",
        mode === "week" ? "silverman-fullcalendar-week" : "silverman-fullcalendar-month",
      )}
      data-testid="fullcalendar-standard-surface"
      data-calendar-engine="fullcalendar-standard-mit"
    >
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="absolute left-[-0.7rem] top-1/2 z-[5] min-h-[4.5rem] min-w-9 -translate-y-1/2 rounded-full p-0 text-3xl"
        data-testid={mode === "week" ? "week-prev" : "calendar-prev"}
        aria-label={mode === "week" ? "Semana anterior" : "Mes anterior"}
        onClick={onPrevious}
        disabled={loading}
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
      </Button>
      <div
        className={cn(
          "silverman-fullcalendar-shell",
          mode === "week" ? "silverman-fullcalendar-week-shell" : "silverman-fullcalendar-month-shell",
        )}
        data-testid={mode === "week" ? "week-columns" : "calendar-grid"}
      >
        <FullCalendar
          key={`${mode}:${initialDate}`}
          plugins={[dayGridPlugin, interactionPlugin]}
          locale={esLocale}
          initialView={mode === "week" ? "dayGridWeek" : "dayGridMonth"}
          initialDate={initialDate}
          headerToolbar={false}
          height="auto"
          fixedWeekCount={false}
          showNonCurrentDates={mode === "week"}
          firstDay={0}
          events={events}
          dayCellClassNames={dayCellClasses}
          dayCellContent={renderDayCell}
          dayCellDidMount={markDayCell}
          dateClick={handleDateClick}
          eventClick={handleEventClick}
          eventDrop={handleEventDrop}
          eventDidMount={removeNativeTooltip}
          eventContent={renderEvent}
          dayMaxEvents={mode === "month" ? 2 : false}
          moreLinkContent={renderMoreLink}
          moreLinkClick={handleMoreLink}
          displayEventTime={false}
          eventDisplay="block"
          editable
          eventStartEditable
          eventDurationEditable={false}
          eventAllow={(_dropInfo, draggedEvent) => {
            const item = draggedEvent?.extendedProps.item as ScheduleItem | undefined;
            return Boolean(item?.scheduleEditable);
          }}
        />
      </div>
      {hoveredItem ? (
        <div
          className="silverman-event-hover-card"
          data-testid="calendar-event-hover-card"
          style={{
            left: `min(${hoveredItem.left + 14}px, calc(100vw - 24rem))`,
            top: `min(${hoveredItem.top + 14}px, calc(100vh - 12rem))`,
          }}
          role="status"
        >
          <div className="silverman-event-hover-kicker">
            <ChannelIcon channel={hoveredItem.item.channel} />
            {scheduleChannelLabel(hoveredItem.item.channel)}
          </div>
          <div className="silverman-event-hover-title">{eventTitle(hoveredItem.item)}</div>
          {eventSubtitle(hoveredItem.item) ? (
            <div className="silverman-event-hover-subtitle">
              {eventSubtitle(hoveredItem.item)}
            </div>
          ) : null}
          <dl>
            <div>
              <dt>Estado</dt>
              <dd>
                {publicationStateLabel(
                  hoveredItem.item.publicationState,
                  hoveredItem.item.linkedinApiPublished,
                  hoveredItem.item.channel,
                )}
              </dd>
            </div>
            <div>
              <dt>Hora local</dt>
              <dd>{formatLocalTime(hoveredItem.item.scheduledAtUtc)}</dd>
            </div>
            {hoveredItem.item.sequenceConflict ? (
              <div>
                <dt>Secuencia</dt>
                <dd>Bloqueada por una variante anterior</dd>
              </div>
            ) : null}
            {hoveredItem.item.cadenceConflict ? (
              <div>
                <dt>Cadencia</dt>
                <dd>Requiere ajuste antes de publicar</dd>
              </div>
            ) : null}
          </dl>
        </div>
      ) : null}
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="absolute right-[-0.7rem] top-1/2 z-[5] min-h-[4.5rem] min-w-9 -translate-y-1/2 rounded-full p-0 text-3xl"
        data-testid={mode === "week" ? "week-next" : "calendar-next"}
        aria-label={mode === "week" ? "Semana siguiente" : "Mes siguiente"}
        onClick={onNext}
        disabled={loading}
      >
        <ChevronRight className="size-5" aria-hidden="true" />
      </Button>
    </div>
  );
}
