/**
 * Shared schedule editor — Week, Month, and interim agenda entry points
 * (US-040C / US-040G / US-040I). LinkedIn uses POST /defer-linkedin-variant; blog uses
 * POST /editorial-calendar/update-item-schedule. Browser never writes mounts.
 *
 * Picker digits are operator-local wall time; conversion to *_utc happens only
 * at the typed API client boundary (design D3).
 */
import { useEffect, useState } from "react";
import type { ApiError } from "../api/errors";
import { explainErrorCodes } from "../api/errors";
import type {
  CalendarScheduleUpdateResult,
  MutationResult,
} from "../api/types";
import { localDayKey, operatorTimezoneCue } from "../models/dateHelpers";
import {
  excludeForScheduleItem,
  isLocalDayFull,
  localDayFullMessage,
  operatorTimezone,
  othersOnLocalDay,
} from "../models/localDayDensity";
import { confirmRealMutation, newIdempotencyKey } from "./ConfirmationFlow";
import type { ScheduleEditorTarget } from "../models/supervision";
import {
  PREVIEW_CHECKBOX_LABEL,
  dryRunModeBanner,
  scheduleOutcomeToast,
} from "../models/mutationMode";
import { useSupervisionStore } from "../models/store";

export const CONSOLE_SOURCE = "linkedin_variant_supervision_console";
export const CONSOLE_ACTOR = "operator";

export type { ScheduleEditorTarget };

/**
 * Convert datetime-local value (operator-local wall clock) to UTC ISO Z
 * for new_scheduled_at_utc / new_due_at_utc wire fields.
 */
export function datetimeLocalToUtcIso(value: string): string | null {
  if (!value) {
    return null;
  }
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const sec = Number(match[6] || "00");
  const local = new Date(year, month - 1, day, hour, minute, sec);
  if (Number.isNaN(local.getTime())) {
    return null;
  }
  // Reject rollover from invalid calendar digits (e.g. Feb 31).
  if (
    local.getFullYear() !== year ||
    local.getMonth() !== month - 1 ||
    local.getDate() !== day ||
    local.getHours() !== hour ||
    local.getMinutes() !== minute ||
    local.getSeconds() !== sec
  ) {
    return null;
  }
  return local.toISOString().replace(/\.\d{3}Z$/, "Z");
}

/** Map a UTC ISO instant to datetime-local digits in operator-local wall time. */
export function utcIsoToDatetimeLocal(iso: string | null): string {
  if (!iso) {
    return "";
  }
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return "";
  }
  const d = new Date(parsed);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}

/** True when the absolute instant is strictly after now. */
export function isStrictlyAfterNow(
  isoUtc: string,
  nowMs: number = Date.now(),
): boolean {
  const ms = Date.parse(isoUtc);
  if (Number.isNaN(ms)) {
    return false;
  }
  return ms > nowMs;
}

function formatRelatedOutcome(outcome: string | null | undefined): string {
  if (outcome === "unchanged_separate_overrides") {
    return "Las variantes LinkedIn relacionadas permanecieron como ajustes separados; este cambio del blog no las modificó.";
  }
  if (outcome === "changed") {
    return "Las variantes LinkedIn relacionadas fueron modificadas.";
  }
  return "Las variantes LinkedIn relacionadas permanecieron como ajustes separados.";
}

/**
 * Thin datetime field used inside the shared editor panel and list defer form.
 */
export function ScheduleEditorFields({
  value,
  onChange,
  disabled = false,
  idPrefix = "schedule",
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  idPrefix?: string;
}) {
  const inputId = `${idPrefix}-datetime`;
  const tzCue = operatorTimezoneCue();
  return (
    <div data-testid="schedule-editor-fields">
      <label htmlFor={inputId}>
        Nueva fecha y hora{tzCue ? ` (${tzCue})` : ""}
      </label>
      <input
        id={inputId}
        data-testid="schedule-datetime"
        type="datetime-local"
        step={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="sup-meta" data-testid="schedule-editor-help">
        Ingresa la hora local
        {tzCue ? ` (${tzCue})` : ""}. Debe estar en el futuro. Mover la agenda
        no llama a la API de publicación ni publica contenido de blog.
      </p>
    </div>
  );
}

/** @deprecated Prefer ScheduleEditorFields; kept for list scaffold compatibility. */
export function ScheduleEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div data-testid="schedule-editor-scaffold">
      <ScheduleEditorFields value={value} onChange={onChange} idPrefix="defer" />
    </div>
  );
}

/**
 * Shared mutation panel — embedded in EventModal (US-040H) or standalone.
 */
export function ScheduleEditorPanel({
  embedded = false,
  onEmbeddedClose,
}: {
  embedded?: boolean;
  onEmbeddedClose?: () => void;
} = {}) {
  const {
    scheduleEditorTarget,
    closeScheduleEditor,
    closeEventModal,
    eventModalItemId,
    client,
    refreshAll,
    pushToast,
    setUnsavedScheduleDraft,
    unsavedScheduleDraft,
    dryRunDefault,
    scheduleSnapshot,
    canMutate,
    sessionState,
  } = useSupervisionStore();

  const target = scheduleEditorTarget;
  const [schedule, setSchedule] = useState("");
  const [reason, setReason] = useState("");
  const [dryRun, setDryRun] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!target) {
      return;
    }
    setSchedule(utcIsoToDatetimeLocal(target.proposedScheduledAtUtc ?? target.scheduledAtUtc));
    setReason("");
    setDryRun(dryRunDefault);
    setUnsavedScheduleDraft(false);
  }, [target, dryRunDefault, setUnsavedScheduleDraft]);

  useEffect(() => {
    if (!target || embedded) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }
      event.preventDefault();
      if (unsavedScheduleDraft) {
        const ok = window.confirm(
          "Hay una programación sin guardar. ¿Cerrar y descartar?",
        );
        if (!ok) {
          return;
        }
      }
      setUnsavedScheduleDraft(false);
      closeScheduleEditor();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    target,
    embedded,
    unsavedScheduleDraft,
    closeScheduleEditor,
    setUnsavedScheduleDraft,
  ]);

  if (!target) {
    return null;
  }

  // EventModal owns the schedule surface when open for the same item.
  if (
    !embedded &&
    eventModalItemId &&
    target.itemId === eventModalItemId
  ) {
    return null;
  }

  const active = target;
  const readOnly = !active.scheduleEditable;
  const mutationBlocked = !canMutate;
  const isLinkedInPostpone =
    active.channel === "linkedin" && active.scheduleEditable;
  const editorTitle = isLinkedInPostpone
    ? "Aplazar / reprogramar"
    : readOnly
      ? "Agenda (solo lectura)"
      : "Editor de agenda";
  const editorEyebrow = isLinkedInPostpone ? "Acción de control" : "Agenda";

  function onScheduleChange(value: string) {
    setSchedule(value);
    setUnsavedScheduleDraft(true);
  }

  function feedbackError(text: string) {
    pushToast({ kind: "error", text });
  }

  function close() {
    if (unsavedScheduleDraft) {
      const ok = window.confirm(
        "You have an unsaved schedule draft. Close and discard it?",
      );
      if (!ok) {
        return;
      }
    }
    setUnsavedScheduleDraft(false);
    closeScheduleEditor();
    onEmbeddedClose?.();
  }

  async function submit() {
    if (mutationBlocked) {
      feedbackError(
        sessionState === "expired"
          ? "La sesión expiró. Inicia sesión de nuevo para confirmar. El borrador de programación sigue aquí."
          : "No se puede confirmar el cambio: falta autenticación con permiso de escritura. Esto no es una reprogramación exitosa.",
      );
      return;
    }
    if (readOnly) {
      const block = active.scheduleEditBlockReason;
      feedbackError(
        block === "linkedin_supervision_variant_not_pending"
          ? "No se puede mover: solo publicaciones programadas o en espera de envío pueden reprogramarse. Publicadas, fallidas o canceladas necesitan otra acción."
          : block
            ? `La agenda está en solo lectura: ${block}.`
            : "Este ítem está en solo lectura para cambios de agenda.",
      );
      return;
    }
    const iso = datetimeLocalToUtcIso(schedule);
    if (!iso) {
      feedbackError("Indica una fecha y hora válida.");
      return;
    }
    if (!isStrictlyAfterNow(iso)) {
      feedbackError(
        "La nueva fecha debe estar en el futuro según tu hora local. Puedes adelantarla frente a la anterior si sigue estando en el futuro.",
      );
      return;
    }

    const targetDay = localDayKey(iso);
    const densityItems = scheduleSnapshot?.items ?? [];
    if (targetDay) {
      const exclude = excludeForScheduleItem({
        itemId: active.itemId,
        channel: active.channel,
        campaignId: active.campaignId,
        variantId: active.variantId,
        calendarItemId: active.calendarItemId,
      });
      const densityChannel = active.channel === "blog" || active.channel === "linkedin"
        ? active.channel
        : null;
      const others = densityChannel
        ? othersOnLocalDay(densityItems, targetDay, exclude, densityChannel)
        : 0;
      const ceiling = densityChannel === "blog" ? 1 : 2;
      if (densityChannel && isLocalDayFull(others, ceiling)) {
        feedbackError(localDayFullMessage(densityChannel));
        return;
      }
    }

    if (!dryRun && !confirmRealMutation("schedule change")) {
      return;
    }

    setSubmitting(true);
    try {
      if (active.channel === "linkedin") {
        if (!active.campaignId || !active.variantId) {
          feedbackError(
            "LinkedIn schedule edit requires campaign and variant identity.",
          );
          return;
        }
        const previous = active.scheduledAtUtc;
        const result: MutationResult = await client.deferVariant({
          campaign_id: active.campaignId,
          variant: active.variantId,
          new_scheduled_at_utc: iso,
          dry_run: dryRun,
          reason: reason.trim() || null,
          idempotency_key: dryRun ? null : newIdempotencyKey(),
          actor: CONSOLE_ACTOR,
          source: CONSOLE_SOURCE,
          operator_timezone: operatorTimezone() || null,
        });
        if (result.status !== "completed") {
          feedbackError(
            `No se pudo mover: ${explainErrorCodes(result.errors || [])}`,
          );
          return;
        }
        if (dryRun || result.dry_run) {
          pushToast({
            kind: "info",
            text: scheduleOutcomeToast(true, active.itemId, ""),
          });
          setUnsavedScheduleDraft(false);
          return;
        }
        await refreshAll({ preserveActionBanner: true });
        pushToast({
          kind: "ok",
          text: scheduleOutcomeToast(
            false,
            active.itemId,
            `Anterior: ${previous || "(sin dato)"}. Nueva: ${result.scheduled_at_utc || iso}.`,
          ),
        });
        setUnsavedScheduleDraft(false);
        closeScheduleEditor();
        if (embedded) {
          closeEventModal();
        }
        return;
      }

      if (active.channel === "x") {
        if (!active.campaignId || !active.variantId) {
          feedbackError("La reprogramación X requiere ID técnico y publicación X.");
          return;
        }
        const result = await client.rescheduleXPost({
          campaign_id: active.campaignId,
          x_post_id: active.variantId,
          new_scheduled_at_utc: iso,
          dry_run: dryRun,
          reason: reason.trim() || null,
        });
        if (result.status !== "completed") {
          feedbackError(
            `No se pudo reprogramar X: ${explainErrorCodes(result.errors || [])}`,
          );
          return;
        }
        if (dryRun || result.dry_run) {
          pushToast({
            kind: "info",
            text: `Vista previa X para ${active.itemId}: ${iso}. No se cambió metadata ni se llamó a Buffer.`,
          });
          setUnsavedScheduleDraft(false);
          return;
        }
        await refreshAll({ preserveActionBanner: true });
        pushToast({
          kind: "ok",
          text: `Publicación X reprogramada para ${iso}. Buffer la recibirá cuando llegue la hora.`,
        });
        setUnsavedScheduleDraft(false);
        closeScheduleEditor();
        if (embedded) {
          closeEventModal();
        }
        return;
      }

      // Blog / editorial calendar path
      const calendarItemId = active.calendarItemId;
      if (!calendarItemId) {
        feedbackError("Blog schedule edit requires calendar_item_id.");
        return;
      }
      const previous = active.scheduledAtUtc;
      const result: CalendarScheduleUpdateResult =
        await client.updateCalendarItemSchedule({
          item_id: calendarItemId,
          new_due_at_utc: iso,
          dry_run: dryRun,
          reason: reason.trim() || null,
          idempotency_key: dryRun ? null : newIdempotencyKey(),
          actor: CONSOLE_ACTOR,
          source: CONSOLE_SOURCE,
          expected_calendar_fingerprint:
            scheduleSnapshot?.calendarFingerprint ?? null,
          operator_timezone: operatorTimezone() || null,
        });
      if (result.status !== "completed") {
        feedbackError(
          result.what_to_do_now ||
            `No se pudo mover: ${explainErrorCodes(result.errors || [])}`,
        );
        return;
      }
      if (dryRun || result.dry_run) {
        pushToast({
          kind: "info",
          text: scheduleOutcomeToast(
            true,
            active.itemId,
            `Anterior ${result.previous_due_at_utc || previous || "(sin dato)"} → propuesta ${result.new_due_at_utc || iso}.`,
          ),
        });
        setUnsavedScheduleDraft(false);
        return;
      }
      await refreshAll({ preserveActionBanner: true });
      pushToast({
        kind: "ok",
        text: scheduleOutcomeToast(
          false,
          active.itemId,
          `Anterior: ${result.previous_due_at_utc || previous || "(sin dato)"}. Nueva: ${result.new_due_at_utc || iso}. ${formatRelatedOutcome(result.related_linkedin_variants_outcome)}`,
        ),
      });
      setUnsavedScheduleDraft(false);
      closeScheduleEditor();
      if (embedded) {
        closeEventModal();
      }
    } catch (err) {
      const apiErr = err as ApiError;
      feedbackError(apiErr?.message || String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={
        embedded
          ? "schedule-drawer schedule-drawer-embedded"
          : "detail-drawer schedule-drawer"
      }
      data-testid="schedule-editor-panel"
      data-entry={active.entry}
      data-channel={active.channel}
      data-editable={active.scheduleEditable ? "true" : "false"}
      data-embedded={embedded ? "true" : "false"}
    >
      <div className="drawer-header">
        <div>
          <p className="eyebrow">{editorEyebrow}</p>
          <h2>{editorTitle}</h2>
        </div>
        <button
          type="button"
          className="secondary"
          data-testid="schedule-close"
          onClick={close}
        >
          Cerrar
        </button>
      </div>
      <p className="meta">{active.title || active.itemId} · {active.channel}</p>
      {isLinkedInPostpone && (
        <p className="meta" data-testid="postpone-control-framing">
          Deliberate postpone: changes when this LinkedIn variant is eligible to
          go out. En espera de envío stays En espera de envío (not cancel). Preview
          does not move the calendar; a real change does.
        </p>
      )}
      {active.scheduledAtUtc && (
        <p className="meta" data-testid="schedule-current-local">
          Agenda actual:{" "}
          <span className="mono">{utcIsoToDatetimeLocal(active.scheduledAtUtc)}</span>{" "}
          (local) · wire {active.scheduledAtUtc}
        </p>
      )}
      {active.proposedScheduledAtUtc && (
        <div className="banner info" data-testid="schedule-editor-proposed-move">
          Movimiento propuesto desde el calendario:{" "}
          <span className="mono">{utcIsoToDatetimeLocal(active.proposedScheduledAtUtc)}</span>{" "}
          (hora local). Revisa primero; nada cambia hasta confirmar.
        </div>
      )}
      {mutationBlocked && (
        <div className="banner warn" data-testid="schedule-editor-auth-blocked">
          {sessionState === "expired"
            ? "La sesión expiró. Inicia sesión para continuar; los campos se conservan."
            : "Inicia sesión con permiso de escritura para confirmar. Los campos siguen visibles; esto no es una reprogramación exitosa."}{" "}
          Pendiente, en cola, cancelada y flow_a_complete no significan publicación en LinkedIn.
        </div>
      )}
      {readOnly ? (
        <div className="banner warn" data-testid="schedule-editor-readonly">
          Agenda en solo lectura.{" "}
          {active.scheduleEditBlockReason
            ? `Bloqueo: ${active.scheduleEditBlockReason}.`
            : "Los ítems publicados o históricos no se pueden reprogramar."}{" "}
          Que aparezca aquí no significa que LinkedIn lo haya publicado por API.
        </div>
      ) : (
        <>
          <ScheduleEditorFields
            value={schedule}
            onChange={onScheduleChange}
            idPrefix="shared-schedule"
          />
          <label htmlFor="schedule-reason">Motivo (opcional)</label>
          <input
            id="schedule-reason"
            data-testid="schedule-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setUnsavedScheduleDraft(true);
            }}
            placeholder="e.g. operator_choice"
          />
          <div className="check-row">
            <input
              type="checkbox"
              id="schedule-dry-run"
              data-testid="schedule-dry-run"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
            />
            <label htmlFor="schedule-dry-run">{PREVIEW_CHECKBOX_LABEL}</label>
          </div>
          <p className="meta" data-testid="schedule-mode-banner">
            {dryRunModeBanner(dryRun)}
          </p>
        </>
      )}
      <div className="panel-actions">
        {!readOnly && (
          <button
            type="button"
            data-testid="schedule-submit"
            disabled={submitting || mutationBlocked}
            onClick={() => void submit()}
          >
            {dryRun
              ? "Validar sin cambiar"
              : isLinkedInPostpone
                ? "Confirmar movimiento"
                : "Guardar cambio de agenda"}
          </button>
        )}
      </div>
    </div>
  );
}
