import { useEffect, useId, useRef, useState } from "react";
import type { ApiError } from "../api/errors";
import { explainErrorCodes } from "../api/errors";
import type { MutationResult, RepairCampaignScheduleResult } from "../api/types";
import {
  confirmRealMutation,
  newIdempotencyKey,
} from "./ConfirmationFlow";
import { ItemDetail } from "./ItemDetail";
import {
  CONSOLE_ACTOR,
  CONSOLE_SOURCE,
  ScheduleEditorFields,
  ScheduleEditorPanel,
  datetimeLocalToUtcIso,
  isStrictlyAfterNow,
  utcIsoToDatetimeLocal,
} from "./ScheduleEditor";
import { formatLocalDisplay, localDayKey, utcDayKey } from "../models/dateHelpers";
import {
  LOCAL_DAY_FULL_MESSAGE,
  excludeForScheduleItem,
  isLocalDayFull,
  operatorTimezone,
  othersOnLocalDay,
} from "../models/localDayDensity";
import {
  publicationStateHelper,
  publicationStateLabel,
  type ScheduleItem,
  type SupervisionItem,
} from "../models/supervision";
import { buildLinkedInActionMatrix, publishNowEligibility } from "../models/actionAvailability";
import {
  PREVIEW_CHECKBOX_LABEL,
  PREVIEW_PUBLISH_CHECKBOX_LABEL,
  dryRunModeBanner,
  mutationOutcomeToast,
  publishDryRunModeBanner,
  publishOutcomeToast,
} from "../models/mutationMode";
import {
  SEQUENCE_RESOLVE_DOES_NOT_RELEASE_COPY,
  SEQUENCE_RESOLVE_NEXT_STEP_TITLE,
  SEQUENCE_RESOLVE_RELEASES_COPY,
  SEQUENCE_RESOLVE_RESIDUAL_GUARDS_COPY,
  SEQUENCE_RESOLVE_UNRESOLVED_COPY,
  resolveSequenceBlockingSibling,
} from "../models/sequenceResolveGuidance";
import { OPERATOR_ENTITY, scheduleChannelLabel } from "../models/operatorLabels";
import { useSupervisionStore } from "../models/store";
import type { PublishDueVariantResult } from "../api/types";

type PanelMode =
  | "view"
  | "edit"
  | "cancel"
  | "reopen"
  | "publish"
  | "recover"
  | "repair";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const RECOVERY_CADENCE_MS = 72 * 60 * 60 * 1000;
const RECOVERY_PROPOSAL_LOOKAHEAD_DAYS = 28;
const RECOVERY_PREFERRED_LOCAL_WEEKDAYS = new Set([2, 3, 4]); // Tue, Wed, Thu (JS local getDay).
const RECOVERY_PREFERRED_CLOCKS: Array<[number, number]> = [
  [8, 0],
  [16, 0],
];

function cancellationPhaseLabel(phase: string | null): string {
  if (phase === "pre_queue") {
    return "Cancelled before queue (never queued for LinkedIn)";
  }
  if (phase === "post_queue") {
    return "Cancelled after queue (LinkedIn API was not called)";
  }
  if (phase === "recovery") {
    return "Cancelled from a failed publish recovery path";
  }
  return "Cancelled by operator";
}

/**
 * Focused event modal (US-040H / US-040J) — view/edit/reschedule/cancel/reopen.
 */
export function EventModal() {
  const {
    snapshot,
    scheduleSnapshot,
    eventModalItemId,
    openEventModal,
    closeEventModal,
    client,
    refreshAll,
    pushToast,
    dryRunDefault,
    setUnsavedScheduleDraft,
    setUnsavedEditDraft,
    unsavedScheduleDraft,
    unsavedEditDraft,
    openScheduleEditor,
    closeScheduleEditor,
    scheduleEditorTarget,
    canMutate,
    eventModalEntry,
    setActiveWorkArea,
    setSelectedArticleId,
    setSistemaRecoveryFocus,
    setSistemaHealthFocus,
    setSelectedRecoveryCampaignId,
  } = useSupervisionStore();

  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const [panel, setPanel] = useState<PanelMode>("view");
  const [draftContent, setDraftContent] = useState("");
  const [editReason, setEditReason] = useState("");
  const [editDryRun, setEditDryRun] = useState(dryRunDefault);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelDryRun, setCancelDryRun] = useState(dryRunDefault);
  const [publishDryRun, setPublishDryRun] = useState(dryRunDefault);
  const [lastPublishUrn, setLastPublishUrn] = useState<string | null>(null);
  const [reopenSchedule, setReopenSchedule] = useState("");
  const [reopenReason, setReopenReason] = useState("");
  const [reopenDryRun, setReopenDryRun] = useState(dryRunDefault);
  const [recoverySchedule, setRecoverySchedule] = useState("");
  const [recoverySuggestedSchedule, setRecoverySuggestedSchedule] = useState("");
  const [recoveryReason, setRecoveryReason] = useState("");
  const [recoveryDryRun, setRecoveryDryRun] = useState(dryRunDefault);
  const [recoveryConfirmed, setRecoveryConfirmed] = useState(false);
  const [replanDryRun, setReplanDryRun] = useState(dryRunDefault);
  const [repairDryRun, setRepairDryRun] = useState(dryRunDefault);
  const [repairReason, setRepairReason] = useState("");
  const [repairPreview, setRepairPreview] =
    useState<RepairCampaignScheduleResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);

  const scheduleItem: ScheduleItem | null =
    scheduleSnapshot?.items.find(
      (item) => item.itemId === eventModalItemId,
    ) ?? null;

  const supervisionItem: SupervisionItem | null =
    scheduleItem?.channel === "linkedin" &&
    scheduleItem.campaignId &&
    scheduleItem.variantId
      ? (snapshot?.items.find(
          (item) =>
            item.campaignId === scheduleItem.campaignId &&
            item.variantId === scheduleItem.variantId,
        ) ?? null)
      : null;

  const scheduleOpen =
    Boolean(scheduleEditorTarget) &&
    scheduleEditorTarget?.itemId === eventModalItemId;

  useEffect(() => {
    if (!eventModalItemId) {
      setPanel("view");
      setModalError("");
      setDiagnosticsOpen(false);
      setUnsavedEditDraft(false);
    }
  }, [eventModalItemId, setUnsavedEditDraft]);

  useEffect(() => {
    if (!eventModalItemId || !dialogRef.current) {
      return;
    }
    closeBtnRef.current?.focus();
  }, [eventModalItemId, panel, scheduleOpen]);

  function hasUnsavedDraft(): boolean {
    return unsavedEditDraft || unsavedScheduleDraft;
  }

  function requestClose() {
    if (hasUnsavedDraft()) {
      const ok = window.confirm(
        "You have unsaved edits or a schedule draft. Close and discard them?",
      );
      if (!ok) {
        return;
      }
    }
    setPanel("view");
    setUnsavedEditDraft(false);
    setUnsavedScheduleDraft(false);
    closeScheduleEditor();
    closeEventModal();
  }

  useEffect(() => {
    if (!eventModalItemId) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        requestClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (focusables.length === 0) {
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
    // requestClose closes over latest draft flags
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    eventModalItemId,
    panel,
    scheduleOpen,
    unsavedEditDraft,
    unsavedScheduleDraft,
  ]);

  if (!eventModalItemId || !scheduleItem) {
    return null;
  }

  const item = scheduleItem;
  const isCancelled = item.publicationState === "cancelled";
  const canReopen =
    isCancelled &&
    item.channel === "linkedin" &&
    item.reopenEligible &&
    Boolean(item.campaignId && item.variantId);

  function requireMutate(action: string): boolean {
    if (canMutate) {
      return true;
    }
    const text = `Cannot ${action}: authentication with mutation permission is required. This is not a successful schedule or content change.`;
    setModalError(text);
    pushToast({ kind: "error", text });
    return false;
  }

  function openEdit() {
    if (item.channel === "x") {
      if (!item.campaignId || !item.variantId || !requireMutate("edit X")) {
        return;
      }
      setDraftContent(item.xText ?? "");
      setEditReason("");
      setEditDryRun(dryRunDefault);
      setUnsavedEditDraft(false);
      setUnsavedScheduleDraft(false);
      setModalError("");
      closeScheduleEditor();
      setPanel("edit");
      return;
    }
    if (!supervisionItem || !requireMutate("edit")) {
      return;
    }
    setDraftContent(supervisionItem.draftContent ?? "");
    setEditReason("");
    setEditDryRun(dryRunDefault);
    setUnsavedEditDraft(false);
    setUnsavedScheduleDraft(false);
    setModalError("");
    closeScheduleEditor();
    setPanel("edit");
  }

  function openSchedule() {
    setPanel("view");
    setModalError("");
    openScheduleEditor({
      channel: item.channel,
      itemId: item.itemId,
      title: item.title,
      scheduledAtUtc: item.scheduledAtUtc,
      scheduleEditable: item.scheduleEditable,
      scheduleEditBlockReason: item.scheduleEditBlockReason,
      campaignId: item.campaignId,
      variantId: item.variantId,
      calendarItemId: item.calendarItemId,
      entry: eventModalEntry,
    });
  }

  function openCancel() {
    const campaignId = item.campaignId;
    const variantId = item.variantId;
    if (!campaignId || !variantId || !requireMutate("cancel")) {
      return;
    }
    const isLive =
      item.publicationState === "published" ||
      item.linkedinApiPublished === true;
    if (isLive) {
      const text =
        item.channel === "x"
          ? "No se puede cancelar: esta publicación X ya tiene evidencia de publicación."
          : "Cancel is not available — this variant is already Live on LinkedIn. Reload if status looks stale.";
      setModalError(text);
      pushToast({ kind: "error", text });
      return;
    }
    setCancelReason("");
    setCancelDryRun(dryRunDefault);
    setUnsavedEditDraft(false);
    setUnsavedScheduleDraft(false);
    setModalError("");
    closeScheduleEditor();
    setPanel("cancel");
  }

  function openPublish() {
    const campaignId = item.campaignId;
    const variantId = item.variantId;
    if (!campaignId || !variantId || !requireMutate("publish now")) {
      return;
    }
    if (item.channel === "x") {
      if (!["pending", "failed", "blocked"].includes(item.publicationState)) {
        const reason = "Esta publicación X no está en un estado publicable.";
        setModalError(reason);
        pushToast({ kind: "error", text: reason });
        return;
      }
      setPublishDryRun(dryRunDefault);
      setLastPublishUrn(null);
      setUnsavedEditDraft(false);
      setUnsavedScheduleDraft(false);
      setModalError("");
      closeScheduleEditor();
      setPanel("publish");
      return;
    }
    const eligibility = publishNowEligibility(item, { canMutate });
    if (!eligibility.eligible) {
      setModalError(eligibility.reason);
      pushToast({ kind: "error", text: eligibility.reason });
      return;
    }
    setPublishDryRun(dryRunDefault);
    setLastPublishUrn(null);
    setUnsavedEditDraft(false);
    setUnsavedScheduleDraft(false);
    setModalError("");
    closeScheduleEditor();
    setPanel("publish");
  }

  function openRepair() {
    if (!item.campaignId || !requireMutate("reparar programación")) {
      return;
    }
    const isLive =
      item.publicationState === "published" ||
      item.linkedinApiPublished === true;
    if (isLive || item.publicationState === "failed") {
      const text =
        "Reparar programación aplica a campañas pendientes o en espera. Para publicaciones fallidas usa Recuperar; para publicadas no se reprograma.";
      setModalError(text);
      pushToast({ kind: "error", text });
      return;
    }
    setRepairReason("repair_blocked_campaign_schedule");
    setRepairDryRun(true);
    setRepairPreview(null);
    setUnsavedEditDraft(false);
    setUnsavedScheduleDraft(false);
    setModalError("");
    closeScheduleEditor();
    setPanel("repair");
  }

  function openReopen() {
    if (!canReopen || !requireMutate("reopen")) {
      return;
    }
    const confirmed = window.confirm(
      "Reopen this cancelled LinkedIn variant and choose a new schedule? It returns to editable pending (not queued, not LinkedIn API published). Cancel remains irreversible except through this reopen path.",
    );
    if (!confirmed) {
      return;
    }
    setReopenSchedule(utcIsoToDatetimeLocal(item.scheduledAtUtc));
    setReopenReason("");
    setReopenDryRun(dryRunDefault);
    setUnsavedEditDraft(false);
    setUnsavedScheduleDraft(false);
    setModalError("");
    closeScheduleEditor();
    setPanel("reopen");
  }

  function openRecover() {
    if (!item.campaignId || !item.variantId || !requireMutate("recuperar publicación fallida")) {
      return;
    }
    const suggested = proposedRecoveryScheduleUtc(item);
    setRecoverySuggestedSchedule(suggested);
    setRecoverySchedule(utcIsoToDatetimeLocal(suggested));
    setRecoveryReason("");
    setRecoveryDryRun(dryRunDefault);
    setRecoveryConfirmed(false);
    setUnsavedEditDraft(false);
    setUnsavedScheduleDraft(false);
    setModalError("");
    closeScheduleEditor();
    setPanel("recover");
  }

  function latestPublishedCampaignScheduleMs(campaignId: string): number | null {
    let latest: number | null = null;
    for (const candidate of scheduleSnapshot?.items ?? []) {
      if (candidate.channel !== "linkedin" || candidate.campaignId !== campaignId) {
        continue;
      }
      const published =
        candidate.publicationState === "published" ||
        candidate.sourceState === "published" ||
        candidate.linkedinApiPublished === true;
      if (!published) {
        continue;
      }
      const ms = Date.parse(candidate.scheduledAtUtc || "");
      if (Number.isNaN(ms)) {
        continue;
      }
      latest = latest == null ? ms : Math.max(latest, ms);
    }
    return latest;
  }

  function recoveryProposalOriginMs(target: ScheduleItem): number {
    const minimumFuture = Date.now() + 15 * 60 * 1000;
    const campaignId = target.campaignId;
    if (!campaignId) {
      return minimumFuture;
    }
    const latestPublished = latestPublishedCampaignScheduleMs(campaignId);
    if (latestPublished == null) {
      return minimumFuture;
    }
    return Math.max(minimumFuture, latestPublished + RECOVERY_CADENCE_MS);
  }

  function proposedRecoveryScheduleUtc(target: ScheduleItem): string {
    const originMs = recoveryProposalOriginMs(target);
    const origin = new Date(originMs);
    const densityItems = scheduleSnapshot?.items ?? [];
    const exclude = excludeForScheduleItem(target);

    for (let dayOffset = 0; dayOffset <= RECOVERY_PROPOSAL_LOOKAHEAD_DAYS; dayOffset += 1) {
      const day = new Date(
        origin.getFullYear(),
        origin.getMonth(),
        origin.getDate() + dayOffset,
        0,
        0,
        0,
        0,
      );
      if (!RECOVERY_PREFERRED_LOCAL_WEEKDAYS.has(day.getDay())) {
        continue;
      }
      for (const [hour, minute] of RECOVERY_PREFERRED_CLOCKS) {
        const candidate = new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          hour,
          minute,
          0,
          0,
        );
        if (candidate.getTime() <= originMs) {
          continue;
        }
        const dayKey = localDayKey(candidate.toISOString());
        if (dayKey && isLocalDayFull(othersOnLocalDay(densityItems, dayKey, exclude, "linkedin"))) {
          continue;
        }
        return candidate.toISOString().replace(/\.\d{3}Z$/, "Z");
      }
    }

    const fallback = new Date(originMs + 24 * 60 * 60 * 1000);
    fallback.setHours(8, 0, 0, 0);
    return fallback.toISOString().replace(/\.\d{3}Z$/, "Z");
  }

  async function copyRecoveryEvidence() {
    const recovery = item.failedRecovery;
    const content = [
      item.title ? `Title: ${item.title}` : null,
      item.campaignId ? `Campaign: ${item.campaignId}` : null,
      item.variantId ? `Variant: ${item.variantId}` : null,
      recovery?.last_failed_at ? `Failed at: ${recovery.last_failed_at}` : null,
      recovery?.source_public_url ? `URL: ${recovery.source_public_url}` : null,
      recovery?.draft_content ? `\n${recovery.draft_content}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    if (!content.trim()) {
      const text = "No hay evidencia de recuperación disponible para copiar en este elemento.";
      setModalError(text);
      pushToast({ kind: "error", text });
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
      pushToast({ kind: "ok", text: "Evidencia de recuperación copiada." });
    } catch {
      const text =
        "No pude copiar automáticamente. Selecciona el texto del borrador y cópialo manualmente.";
      setModalError(text);
      pushToast({ kind: "error", text });
    }
  }

  function handleMutationResult(action: string, result: MutationResult): void {
    const dry = Boolean(result.dry_run);
    const identity = `${result.campaign_id} / ${result.variant}`;
    pushToast({
      kind: dry ? "info" : "ok",
      text: mutationOutcomeToast(action, dry, identity),
    });
    if (!dry) {
      setUnsavedEditDraft(false);
      setUnsavedScheduleDraft(false);
      void refreshAll({ preserveActionBanner: true });
      setPanel("view");
      closeScheduleEditor();
      closeEventModal();
    }
  }

  async function submitEdit() {
    if (item.channel === "x") {
      await submitXTextEdit();
      return;
    }
    if (!supervisionItem || !requireMutate("edit")) {
      return;
    }
    if (!editDryRun && !confirmRealMutation("edit")) {
      return;
    }
    setSubmitting(true);
    setModalError("");
    try {
      const result = await client.correctVariant({
        campaign_id: supervisionItem.campaignId,
        variant: supervisionItem.variantId,
        draft_content: draftContent,
        dry_run: editDryRun,
        reason: editReason.trim() || null,
        idempotency_key: editDryRun ? null : newIdempotencyKey(),
      });
      handleMutationResult("Edit", result);
    } catch (err) {
      const apiErr = err as ApiError;
      const text = apiErr?.message || String(err);
      setModalError(text);
      pushToast({ kind: "error", text });
    } finally {
      setSubmitting(false);
    }
  }

  async function submitXTextEdit() {
    const campaignId = item.campaignId;
    const xPostId = item.variantId;
    if (!campaignId || !xPostId || !requireMutate("edit X")) {
      return;
    }
    if (!editDryRun && !confirmRealMutation("edit X text")) {
      return;
    }
    setSubmitting(true);
    setModalError("");
    try {
      const result = await client.updateXPostText({
        campaign_id: campaignId,
        x_post_id: xPostId,
        text: draftContent,
        dry_run: editDryRun,
        reason: editReason.trim() || null,
      });
      const identity = `${result.campaign_id} / ${result.x_post_id}`;
      pushToast({
        kind: editDryRun ? "info" : "ok",
        text: mutationOutcomeToast("Edit X", editDryRun, identity),
      });
      if (!editDryRun) {
        setUnsavedEditDraft(false);
        await refreshAll({ preserveActionBanner: true });
        setPanel("view");
      }
    } catch (err) {
      const apiErr = err as ApiError;
      const text = apiErr?.message || String(err);
      setModalError(text);
      pushToast({ kind: "error", text });
    } finally {
      setSubmitting(false);
    }
  }

  async function submitCancel() {
    const campaignId = item.campaignId;
    const variantId = item.variantId;
    if (!campaignId || !variantId || !requireMutate("cancel")) {
      return;
    }
    if (!cancelDryRun && !confirmRealMutation("cancel (withdraw — will not send)")) {
      return;
    }
    setSubmitting(true);
    setModalError("");
    try {
      if (item.channel === "x") {
        const result = await client.cancelXPost({
          campaign_id: campaignId,
          x_post_id: variantId,
          dry_run: cancelDryRun,
          reason: cancelReason.trim() || null,
        });
        const identity = `${result.campaign_id} / ${result.x_post_id}`;
        pushToast({
          kind: cancelDryRun || result.dry_run ? "info" : "ok",
          text:
            cancelDryRun || result.dry_run
              ? `Vista previa de cancelación X para ${identity}: no se cambió metadata.`
              : `Publicación X cancelada: ${identity}. No saldrá por cron.`,
        });
        if (!cancelDryRun && !result.dry_run) {
          setUnsavedEditDraft(false);
          setUnsavedScheduleDraft(false);
          await refreshAll({ preserveActionBanner: true });
          setPanel("view");
          closeScheduleEditor();
          closeEventModal();
        }
        return;
      }
      const result = await client.cancelVariant({
        campaign_id: campaignId,
        variant: variantId,
        dry_run: cancelDryRun,
        reason: cancelReason.trim() || null,
        idempotency_key: cancelDryRun ? null : newIdempotencyKey(),
      });
      handleMutationResult("Cancel", result);
    } catch (err) {
      const apiErr = err as ApiError;
      const text =
        apiErr?.codes?.length
          ? explainErrorCodes(apiErr.codes)
          : apiErr?.message || String(err);
      setModalError(text);
      pushToast({ kind: "error", text });
    } finally {
      setSubmitting(false);
    }
  }

  function explainPublishBlock(codes: string[]): string {
    if (!codes.length) {
      return "Publicar ahora fue rechazado. La variante no está en vivo en LinkedIn.";
    }
    return explainErrorCodes(codes);
  }

  function extractPublishUrn(result: PublishDueVariantResult): string | null {
    for (const row of result.results || []) {
      if (row.linkedin_post_urn && row.publish_state === "published") {
        return row.linkedin_post_urn;
      }
    }
    for (const row of result.auto_queue_results || []) {
      if (row.linkedin_post_urn && row.publish_state === "published") {
        return row.linkedin_post_urn;
      }
    }
    for (const row of result.results || []) {
      if (row.linkedin_post_urn) {
        return row.linkedin_post_urn;
      }
    }
    return null;
  }

  async function submitPublish() {
    const campaignId = item.campaignId;
    const variantId = item.variantId;
    if (!campaignId || !variantId || !requireMutate("publish now")) {
      return;
    }
    if (item.channel === "x") {
      if (!publishDryRun && !confirmRealMutation("publicar ahora en X via Buffer")) {
        return;
      }
      setSubmitting(true);
      setModalError("");
      try {
        const result = await client.publishXDuePosts({
          campaign_id: campaignId,
          x_post_id: variantId,
          dry_run: publishDryRun,
          publish_now: true,
        });
        const publishedRow = (result.results || []).find(
          (row) =>
            row.publish_state === "published" &&
            row.status === "completed" &&
            !row.skipped,
        );
        const identity = `${campaignId} / ${variantId}`;
        if (publishDryRun) {
          pushToast({
            kind: "info",
            text: `Vista previa para X ${identity}: no se llamó a Buffer ni se cambió metadata.`,
          });
          return;
        }
        if (!publishedRow) {
          const codes = (result.results || []).flatMap((row) => row.errors || []);
          const text =
            codes.length > 0
              ? explainErrorCodes(codes)
              : "Buffer no devolvió evidencia de publicación para X.";
          setModalError(text);
          pushToast({ kind: "error", text });
          return;
        }
        pushToast({
          kind: "ok",
          text: `Publicada en X via Buffer: ${identity}.`,
        });
        await refreshAll({ preserveActionBanner: true });
        setPanel("view");
        closeScheduleEditor();
      } catch (err) {
        const apiErr = err as ApiError;
        const text =
          apiErr?.codes?.length
            ? explainErrorCodes(apiErr.codes)
            : apiErr?.message || String(err);
        setModalError(text);
        pushToast({ kind: "error", text });
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const eligibility = publishNowEligibility(item, { canMutate });
    if (!eligibility.eligible) {
      setModalError(eligibility.reason);
      pushToast({ kind: "error", text: eligibility.reason });
      return;
    }
    if (
      !publishDryRun &&
      !confirmRealMutation("publicar ahora en LinkedIn")
    ) {
      return;
    }
    setSubmitting(true);
    setModalError("");
    try {
      const result = await client.publishDueVariant({
        campaign_id: campaignId,
        variant: variantId,
        dry_run: publishDryRun,
        publish_now: true,
        auto_queue_pending: eligibility.path === "pending",
      });

      const skipCodes = (result.results || [])
        .filter((row) => row.skipped && row.skip_reason)
        .map((row) => row.skip_reason as string);
      const autoSkipCodes = (result.auto_queue_results || [])
        .filter((row) => row.skipped && row.skip_reason)
        .map((row) => row.skip_reason as string);
      const blockCodes = [...skipCodes, ...autoSkipCodes];

      const publishedRow = (result.results || []).find(
        (row) =>
          row.publish_state === "published" &&
          row.status === "completed" &&
          !row.skipped,
      );
      const identity = `${campaignId} / ${variantId}`;

      if (!publishDryRun && blockCodes.length && !publishedRow) {
        const text = explainPublishBlock(blockCodes);
        setModalError(text);
        pushToast({ kind: "error", text });
        return;
      }

      if (publishDryRun) {
        pushToast({
          kind: "info",
          text: publishOutcomeToast({
            dryRun: true,
            identity,
            urn: null,
          }),
        });
        return;
      }

      if (!publishedRow) {
        const text =
          result.warnings?.length
            ? explainPublishBlock(result.warnings)
            : "Publicar ahora no completó un envío a LinkedIn. La variante no queda como Publicada en LinkedIn.";
        setModalError(text);
        pushToast({ kind: "error", text });
        return;
      }

      const urn = extractPublishUrn(result);
      setLastPublishUrn(urn);
      pushToast({
        kind: "ok",
        text: publishOutcomeToast({ dryRun: false, identity, urn }),
      });
      setUnsavedEditDraft(false);
      setUnsavedScheduleDraft(false);
      await refreshAll({ preserveActionBanner: true });
      setPanel("view");
      closeScheduleEditor();
      // Keep modal open so operator can see Live status + URN after refresh.
    } catch (err) {
      const apiErr = err as ApiError;
      const text =
        apiErr?.codes?.length
          ? explainErrorCodes(apiErr.codes)
          : apiErr?.message || String(err);
      setModalError(text);
      pushToast({ kind: "error", text });
    } finally {
      setSubmitting(false);
    }
  }

  async function submitReopen() {
    if (!canReopen || !requireMutate("reopen")) {
      return;
    }
    if (!item.campaignId || !item.variantId) {
      return;
    }
    const iso = datetimeLocalToUtcIso(reopenSchedule);
    if (!iso) {
      const text = "Provide a valid new scheduled time in your local timezone.";
      setModalError(text);
      pushToast({ kind: "error", text });
      return;
    }
    if (!isStrictlyAfterNow(iso)) {
      const text =
        "New schedule must be after now in your local time before reopen can proceed.";
      setModalError(text);
      pushToast({ kind: "error", text });
      return;
    }

    const targetDay = localDayKey(iso);
    const densityItems = scheduleSnapshot?.items ?? [];
    if (targetDay) {
      const exclude = excludeForScheduleItem(item);
      const others = othersOnLocalDay(densityItems, targetDay, exclude, "linkedin");
      if (isLocalDayFull(others, 2)) {
        setModalError(LOCAL_DAY_FULL_MESSAGE);
        pushToast({ kind: "error", text: LOCAL_DAY_FULL_MESSAGE });
        return;
      }
    }

    if (!reopenDryRun && !confirmRealMutation("reopen")) {
      return;
    }
    setSubmitting(true);
    setModalError("");
    try {
      const result = await client.reopenVariant({
        campaign_id: item.campaignId,
        variant: item.variantId,
        new_scheduled_at_utc: iso,
        dry_run: reopenDryRun,
        reason: reopenReason.trim() || null,
        idempotency_key: reopenDryRun ? null : newIdempotencyKey(),
        actor: CONSOLE_ACTOR,
        source: CONSOLE_SOURCE,
        operator_timezone: operatorTimezone() || null,
      });
      if (result.status !== "completed") {
        const text = `Reopen failed: ${explainErrorCodes(result.errors || [])}`;
        setModalError(text);
        pushToast({ kind: "error", text });
        return;
      }
      handleMutationResult("Reopen", result);
    } catch (err) {
      const apiErr = err as ApiError;
      const text = apiErr?.message || String(err);
      setModalError(text);
      pushToast({ kind: "error", text });
    } finally {
      setSubmitting(false);
    }
  }

  async function submitRecoveryRequeue(publishImmediately = false) {
    const campaignId = item.campaignId;
    const variantId = item.variantId;
    if (!campaignId || !variantId || !requireMutate("recuperar publicación fallida")) {
      return;
    }
    const recovery = item.failedRecovery;
    const requiredConfirmation = recovery?.required_confirmation ?? null;
    if (requiredConfirmation && !recoveryConfirmed) {
      const text =
        requiredConfirmation === "linkedin_post_absence_verified"
          ? "Confirma que verificaste LinkedIn y no encontraste esta publicación antes de reencolarla. Esto evita duplicados después de fallas inciertas."
          : "Confirma que completaste la remediación requerida antes de reencolar.";
      setModalError(text);
      pushToast({ kind: "error", text });
      return;
    }
    const iso = publishImmediately
      ? new Date(Date.now() + 60_000).toISOString()
      : datetimeLocalToUtcIso(recoverySchedule);
    if (!iso) {
      const text = "Indica una nueva fecha y hora válida en tu zona horaria local.";
      setModalError(text);
      pushToast({ kind: "error", text });
      return;
    }
    if (!isStrictlyAfterNow(iso)) {
      const text =
        "La nueva programación de recuperación debe ser posterior a este momento en tu hora local.";
      setModalError(text);
      pushToast({ kind: "error", text });
      return;
    }
    const targetDay = localDayKey(iso);
    const densityItems = scheduleSnapshot?.items ?? [];
    if (targetDay) {
      const exclude = excludeForScheduleItem(item);
      const others = othersOnLocalDay(densityItems, targetDay, exclude, "linkedin");
      if (isLocalDayFull(others, 2)) {
        setModalError(LOCAL_DAY_FULL_MESSAGE);
        pushToast({ kind: "error", text: LOCAL_DAY_FULL_MESSAGE });
        return;
      }
    }
    const realMutationLabel = publishImmediately
      ? "recuperar, reencolar y publicar ahora la publicación fallida de LinkedIn"
      : "recuperar y reencolar la publicación fallida de LinkedIn";
    if (!recoveryDryRun && !confirmRealMutation(realMutationLabel)) {
      return;
    }
    setSubmitting(true);
    setModalError("");
    try {
      const result = await client.queueLinkedInPublication({
        campaign_id: campaignId,
        variant: variantId,
        dry_run: recoveryDryRun,
        publish_after_utc: iso,
        recovery_confirmation: requiredConfirmation
          ? (requiredConfirmation as
              | "remediation_completed"
              | "linkedin_post_absence_verified")
          : null,
      });
      const identity = `${campaignId} / ${variantId}`;
      if (recoveryDryRun || result.dry_run) {
        pushToast({
          kind: "info",
          text: publishImmediately
            ? `Vista previa de recuperación para ${identity}: valida reencolado inmediato, pero no publica en LinkedIn ni cambia metadata.`
            : `Vista previa de recuperación para ${identity}: ${result.publish_after_utc || iso} (sin cambios de metadata, no Live en LinkedIn).`,
        });
        setUnsavedScheduleDraft(false);
        return;
      }
      if (publishImmediately) {
        const publishResult = await client.publishDueVariant({
          campaign_id: campaignId,
          variant: variantId,
          dry_run: false,
          publish_now: true,
          auto_queue_pending: false,
        });
        const skipCodes = (publishResult.results || [])
          .filter((row) => row.skipped && row.skip_reason)
          .map((row) => row.skip_reason as string);
        const autoSkipCodes = (publishResult.auto_queue_results || [])
          .filter((row) => row.skipped && row.skip_reason)
          .map((row) => row.skip_reason as string);
        const blockCodes = [...skipCodes, ...autoSkipCodes];
        const publishedRow = (publishResult.results || []).find(
          (row) =>
            row.publish_state === "published" &&
            row.status === "completed" &&
            !row.skipped,
        );
        if (blockCodes.length && !publishedRow) {
          const text = `La recuperación quedó reencolada, pero Publicar ahora fue bloqueado: ${explainPublishBlock(blockCodes)}`;
          setModalError(text);
          pushToast({ kind: "error", text });
          await refreshAll({ preserveActionBanner: true });
          return;
        }
        if (!publishedRow) {
          const text =
            publishResult.warnings?.length
              ? `La recuperación quedó reencolada, pero Publicar ahora no completó envío: ${explainPublishBlock(publishResult.warnings)}`
              : "La recuperación quedó reencolada, pero Publicar ahora no devolvió evidencia Live en LinkedIn.";
          setModalError(text);
          pushToast({ kind: "error", text });
          await refreshAll({ preserveActionBanner: true });
          return;
        }
        const urn = extractPublishUrn(publishResult);
        setLastPublishUrn(urn);
        pushToast({
          kind: "ok",
          text: publishOutcomeToast({ dryRun: false, identity, urn }),
        });
        setUnsavedScheduleDraft(false);
        await refreshAll({ preserveActionBanner: true });
        setPanel("view");
        closeScheduleEditor();
        return;
      }
      pushToast({
        kind: "ok",
        text: `Recuperación encolada para ${identity}. Queda en espera de envío; todavía no está en vivo en LinkedIn.`,
      });
      setUnsavedScheduleDraft(false);
      await refreshAll({ preserveActionBanner: true });
      setPanel("view");
      closeScheduleEditor();
      closeEventModal();
    } catch (err) {
      const apiErr = err as ApiError;
      const text =
        apiErr?.codes?.length
          ? explainErrorCodes(apiErr.codes)
          : apiErr?.message || String(err);
      setModalError(text);
      pushToast({ kind: "error", text });
    } finally {
      setSubmitting(false);
    }
  }

  async function submitReplanCadence() {
    const campaignId = item.campaignId;
    const variantId = item.variantId;
    if (!campaignId || !variantId || !requireMutate("replan cadence conflicts")) {
      return;
    }
    if (
      !replanDryRun &&
      !confirmRealMutation("replan cadence conflicts")
    ) {
      return;
    }
    setSubmitting(true);
    setModalError("");
    try {
      const result = await client.replanCadenceConflicts({
        dry_run: replanDryRun,
        targets: [{ campaign_id: campaignId, variant_id: variantId }],
        actor: CONSOLE_ACTOR,
        source: CONSOLE_SOURCE,
        operator_timezone: operatorTimezone() || null,
        reason: "cadence_conflict_replan",
      });
      const moved = (result.targets || []).filter((t) => t.outcome === "moved");
      const identity = `${campaignId} / ${variantId}`;
      if (replanDryRun) {
        const proposed =
          moved[0]?.proposed_scheduled_at_utc ||
          result.targets?.[0]?.proposed_scheduled_at_utc ||
          "n/a";
        pushToast({
          kind: "info",
          text: `Preview replan for ${identity}: → ${proposed} (not Live on LinkedIn; calendar unchanged).`,
        });
        return;
      }
      pushToast({
        kind: "ok",
        text: `Replan saved for ${identity} (${moved.length} moved). Not Live on LinkedIn.`,
      });
      setUnsavedEditDraft(false);
      setUnsavedScheduleDraft(false);
      await refreshAll({ preserveActionBanner: true });
      setPanel("view");
      closeScheduleEditor();
      closeEventModal();
    } catch (err) {
      const apiErr = err as ApiError;
      const text = apiErr?.message || String(err);
      setModalError(text);
      pushToast({ kind: "error", text });
    } finally {
      setSubmitting(false);
    }
  }

  function repairOutcomeLabel(outcome: string): string {
    if (outcome === "moved") {
      return "Se moverá";
    }
    if (outcome === "unchanged") {
      return "Se conserva";
    }
    if (outcome === "skipped_published") {
      return "Ya publicada";
    }
    if (outcome === "skipped_cancelled") {
      return "Cancelada";
    }
    if (outcome === "skipped_failed_requires_recovery") {
      return "Requiere Recovery";
    }
    return outcome.replace(/_/g, " ");
  }

  async function submitRepairSchedule(dryRunOverride?: boolean) {
    const campaignId = item.campaignId;
    if (!campaignId || !requireMutate("reparar programación")) {
      return;
    }
    const dryRun = dryRunOverride ?? repairDryRun;
    if (!dryRun && !confirmRealMutation("reparar programación de campaña")) {
      return;
    }
    setSubmitting(true);
    setModalError("");
    try {
      const result = await client.repairLinkedInCampaignSchedule({
        campaign_id: campaignId,
        dry_run: dryRun,
        actor: CONSOLE_ACTOR,
        source: CONSOLE_SOURCE,
        operator_timezone: operatorTimezone() || null,
        reason: repairReason.trim() || "repair_blocked_campaign_schedule",
      });
      setRepairPreview(result);
      const moved = (result.targets || []).filter((row) => row.outcome === "moved");
      const actionable = (result.targets || []).filter(
        (row) => row.outcome === "moved" || row.outcome === "unchanged",
      );
      if (dryRun || result.dry_run) {
        pushToast({
          kind: "info",
          text: `Vista previa de reparación: ${moved.length} movimiento(s), ${actionable.length} variante(s) listas. No se cambió metadata ni se publicó en LinkedIn.`,
        });
        return;
      }
      pushToast({
        kind: "ok",
        text: `Programación reparada: ${moved.length} movimiento(s). La campaña queda lista para el cron; no se publicó en LinkedIn.`,
      });
      setUnsavedEditDraft(false);
      setUnsavedScheduleDraft(false);
      await refreshAll({ preserveActionBanner: true });
      setPanel("view");
      closeScheduleEditor();
    } catch (err) {
      const apiErr = err as ApiError;
      const text =
        apiErr?.codes?.length
          ? explainErrorCodes(apiErr.codes)
          : apiErr?.message || String(err);
      setModalError(text);
      pushToast({ kind: "error", text });
    } finally {
      setSubmitting(false);
    }
  }

  const label = publicationStateLabel(
    item.publicationState,
    item.linkedinApiPublished,
    item.channel,
  );
  const statusHelper = publicationStateHelper(item.publicationState, {
    linkedinApiPublished: item.linkedinApiPublished,
    channel: item.channel,
  });
  const isLiveOnLinkedIn =
    item.publicationState === "published" ||
    item.linkedinApiPublished === true;
  const isQueuedWaiting =
    item.publicationState === "queued" || item.sourceState === "queued";
  const isPendingLike =
    item.publicationState === "pending" ||
    item.publicationState === "deferred" ||
    item.publicationState === "blocked" ||
    item.sourceState === "pending";
  const hasCancelIdentity = Boolean(item.campaignId && item.variantId);
  const canEdit = Boolean(
    supervisionItem && item.actions.includes("edit") && !isQueuedWaiting,
  );
  /** Pending cancel via supervision join; queued cancel via schedule identity (US-085). */
  const canCancelPending = Boolean(
    supervisionItem &&
      item.actions.includes("cancel") &&
      isPendingLike &&
      !isQueuedWaiting &&
      !isLiveOnLinkedIn,
  );
  const canCancelQueued = Boolean(
    isQueuedWaiting && hasCancelIdentity && !isLiveOnLinkedIn,
  );
  const canCancel =
    canCancelPending ||
    canCancelQueued ||
    (item.channel === "x" &&
      hasCancelIdentity &&
      !isLiveOnLinkedIn &&
      item.publicationState !== "cancelled");
  const publishEligibility = publishNowEligibility(item, { canMutate });
  const canPublish =
    publishEligibility.eligible ||
    (item.channel === "x" &&
      Boolean(item.campaignId && item.variantId) &&
      ["pending", "failed", "blocked"].includes(item.publicationState));
  const canRecoverFailed = Boolean(
    item.channel === "linkedin" &&
      item.publicationState === "failed" &&
      item.campaignId &&
      item.variantId,
  );
  const canRepairSchedule = Boolean(
    item.channel === "linkedin" &&
      item.campaignId &&
      !isLiveOnLinkedIn &&
      item.publicationState !== "failed" &&
      item.publicationState !== "cancelled" &&
      (item.sequenceConflict ||
        item.cadenceConflict ||
        item.publicationState === "deferred" ||
        item.publicationState === "blocked"),
  );
  const publishPanelTitle =
    item.channel === "x"
      ? "Publicar en X ahora"
      : publishEligibility.eligible && publishEligibility.path === "queued"
      ? "Publicar variante en espera ahora"
      : "Publicar variante programada ahora";
  const cancelPanelTitle = isQueuedWaiting
    ? "Cancelar variante en espera"
    : item.channel === "x"
      ? "Cancelar publicación X"
      : "Cancelar variante programada";
  const cancelCampaignId = item.campaignId;
  const cancelVariantId = item.variantId;
  const actionMatrix =
    item.channel === "linkedin"
      ? buildLinkedInActionMatrix({
          item,
          hasSupervisionJoin: Boolean(supervisionItem),
          canMutate,
          linkedinPublicationEnabled:
            scheduleSnapshot?.linkedinPublicationEnabled,
        })
      : [];

  function renderStatusBlock(testId: string) {
    return (
      <>
        <p className="item-detail-status" data-testid={testId}>
          <span className="status-pill" style={{ backgroundColor: item.statusColor }}>
            {label}
          </span>{" "}
          <span data-testid="event-modal-channel">
            {scheduleChannelLabel(item.channel)}
          </span>
          {item.audience ? (
            <>
              {" · "}
              <span className="mono">{item.audience}</span>
            </>
          ) : null}
          {" · "}
          <span
            className="mono"
            data-testid="event-modal-schedule-local"
          >
            {formatLocalDisplay(item.scheduledAtUtc)}
          </span>
        </p>
        {statusHelper ? (
          <p className="sup-meta" data-testid="event-modal-status-helper">
            {statusHelper}
          </p>
        ) : null}
        {item.sequenceConflict ? (
          <div
            className="sequence-conflict-banner"
            data-testid="event-modal-sequence-conflict"
            role="status"
          >
            <p className="sequence-conflict-title">
              Bloqueo de secuencia — envío automático detenido por orden de campaña
            </p>
            <p className="meta">
              Una variante anterior del mismo artículo todavía espera publicación.
              Esta publicación no se enviará automáticamente hasta que la anterior
              salga, falle o sea cancelada. Publicar solo esta variante no salta
              la secuencia y no significa que ya esté en vivo en LinkedIn.
            </p>
            {item.sequenceBlockingVariantId ? (
              <p className="meta" data-testid="event-modal-sequence-blocker">
                Variante anterior que bloquea:{" "}
                <span className="mono">{item.sequenceBlockingVariantId}</span>
              </p>
            ) : (
              <p className="meta" data-testid="event-modal-sequence-reason">
                Motivo:{" "}
                <span className="mono">
                  {item.sequenceBlockReason ||
                    "earlier_variant_awaiting_publication"}
                </span>
              </p>
            )}
            <div
              className="sequence-resolve-next-steps"
              data-testid="event-modal-sequence-next-steps"
            >
              <p className="sequence-conflict-title">
                {SEQUENCE_RESOLVE_NEXT_STEP_TITLE}
              </p>
              <p
                className="meta"
                data-testid="event-modal-sequence-releases"
              >
                {SEQUENCE_RESOLVE_RELEASES_COPY}
              </p>
              <p
                className="meta"
                data-testid="event-modal-sequence-does-not-release"
              >
                {SEQUENCE_RESOLVE_DOES_NOT_RELEASE_COPY}
              </p>
              <p
                className="meta"
                data-testid="event-modal-sequence-residual-guards"
              >
                {SEQUENCE_RESOLVE_RESIDUAL_GUARDS_COPY}
              </p>
              {(() => {
                const resolve = resolveSequenceBlockingSibling(
                  scheduleSnapshot?.items,
                  item.campaignId,
                  item.sequenceBlockingVariantId,
                );
                if (resolve.kind === "resolvable") {
                  return (
                    <button
                      type="button"
                      className="row-action"
                      data-testid="event-modal-open-sequence-blocker"
                      onClick={() => {
                        if (hasUnsavedDraft()) {
                          const ok = window.confirm(
                            "Tienes cambios o una agenda sin guardar. ¿Abrir la variante anterior que bloquea y descartarlos?",
                          );
                          if (!ok) {
                            return;
                          }
                          setUnsavedEditDraft(false);
                          setUnsavedScheduleDraft(false);
                          closeScheduleEditor();
                          setPanel("view");
                        }
                        openEventModal(
                          resolve.blocker.itemId,
                          eventModalEntry ?? "week",
                        );
                      }}
                    >
                      Open blocking earlier variant
                    </button>
                  );
                }
                return (
                  <p
                    className="meta"
                    data-testid="event-modal-sequence-blocker-unresolved"
                  >
                    {item.sequenceBlockReason
                      ? `Stable reason: ${item.sequenceBlockReason}. `
                      : ""}
                    {SEQUENCE_RESOLVE_UNRESOLVED_COPY}
                  </p>
                );
              })()}
            </div>
          </div>
        ) : null}
        {item.cadenceConflict ? (
          <div
            className="cadence-conflict-banner"
            data-testid="event-modal-cadence-conflict"
            role="status"
          >
            <p className="cadence-conflict-title">
              Cadence conflict — this slot would be blocked at send
            </p>
            <p className="meta">
              Las publicaciones LinkedIn del mismo artículo deben separarse al
              menos 72 horas. Esto no significa día lleno, no es fallida/cancelada
              y no está en vivo en LinkedIn.
            </p>
            {item.cadenceEarliestFeasibleAtUtc ? (
              <p className="meta" data-testid="event-modal-cadence-earliest">
                Hora factible más cercana:{" "}
                <span className="mono">
                  {formatLocalDisplay(item.cadenceEarliestFeasibleAtUtc)}
                </span>
                . Usa Aplazar / reprogramar o Replanificar cadencia para moverla
                hacia adelante. Primero valida; el cambio real no publica en LinkedIn.
              </p>
            ) : (
              <p className="meta" data-testid="event-modal-cadence-next-step">
                Usa Aplazar / reprogramar o Replanificar cadencia para moverla
                hacia adelante. Primero valida; el cambio real no publica en LinkedIn.
              </p>
            )}
            {item.campaignId && item.variantId ? (
              <div
                className="cadence-replan-actions"
                data-testid="event-modal-cadence-replan"
              >
                <label className="dry-run-toggle">
                  <input
                    type="checkbox"
                    data-testid="replan-dry-run"
                    checked={replanDryRun}
                    disabled={submitting || !canMutate}
                    onChange={(e) => setReplanDryRun(e.target.checked)}
                  />{" "}
                  {PREVIEW_CHECKBOX_LABEL}
                </label>
                <button
                  type="button"
                  className="row-action"
                  data-testid="row-replan-cadence"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitReplanCadence()}
                >
                  {replanDryRun
                    ? "Preview replan"
                    : "Make real replan"}
                </button>
                <p className="meta">{dryRunModeBanner(replanDryRun)}</p>
              </div>
            ) : null}
          </div>
        ) : null}
        {isLiveOnLinkedIn && (item.linkedinPostUrn || lastPublishUrn) ? (
          <p className="sup-meta" data-testid="event-modal-linkedin-urn">
            Publication identity (URN):{" "}
            <span className="mono">
              {item.linkedinPostUrn || lastPublishUrn}
            </span>
          </p>
        ) : null}
        {item.channel === "x" ? (
          <section className="x-publication-detail" data-testid="event-modal-x-detail">
            <div>
              <h3>Publicación X</h3>
              <p className="sup-meta">
                Silverman conserva la agenda. Buffer solo recibe este post cuando
                llegue su hora o cuando uses Publicar ahora.
              </p>
            </div>
            {item.campaignId &&
            item.variantId &&
            item.publicationState !== "published" &&
            item.publicationState !== "cancelled" ? (
              <div className="inline-actions">
                <button
                  type="button"
                  className="secondary"
                  data-testid="event-modal-x-edit"
                  disabled={submitting || !canMutate}
                  onClick={openEdit}
                >
                  Editar texto
                </button>
              </div>
            ) : null}
            {item.xText ? (
              <p className="x-publication-copy" data-testid="event-modal-x-text">
                {item.xText}
              </p>
            ) : (
              <p className="sup-meta">Texto no disponible en esta vista.</p>
            )}
            <dl className="detail-list compact">
              <div>
                <dt>URL del blog</dt>
                <dd>
                  {item.xSourcePublicUrl ? (
                    <a
                      href={item.xSourcePublicUrl}
                      target="_blank"
                      rel="noreferrer"
                      data-testid="event-modal-x-source-url"
                    >
                      Abrir artículo
                    </a>
                  ) : (
                    "Sin URL pública registrada"
                  )}
                </dd>
              </div>
              <div>
                <dt>Imagen</dt>
                <dd>
                  {item.xPublicImageUrl ? (
                    <a
                      href={item.xPublicImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      data-testid="event-modal-x-image-url"
                    >
                      Ver imagen generada
                    </a>
                  ) : (
                    "Sin imagen pública registrada"
                  )}
                </dd>
              </div>
              <div>
                <dt>Buffer</dt>
                <dd data-testid="event-modal-x-buffer-id">
                  {item.xBufferPostId || "Sin evidencia de publicación todavía"}
                </dd>
              </div>
            </dl>
          </section>
        ) : null}
      </>
    );
  }

  function renderActionMatrix() {
    if (actionMatrix.length === 0) {
      return null;
    }
    return (
      <section
        className="action-matrix"
        data-testid="action-availability-matrix"
        aria-labelledby="action-matrix-title"
      >
        <h3 id="action-matrix-title">What you can do now</h3>
        <ul className="action-matrix-list">
          {actionMatrix.map((row) => (
            <li
              key={row.id}
              className={
                row.available
                  ? "action-matrix-row available"
                  : "action-matrix-row unavailable"
              }
              data-testid={`action-matrix-${row.id}`}
              data-available={row.available ? "true" : "false"}
            >
              <span className="action-matrix-label">{row.label}</span>
              <span
                className={
                  row.available
                    ? "action-matrix-badge available"
                    : "action-matrix-badge unavailable"
                }
              >
                {row.available ? "Disponible" : "No disponible"}
              </span>
              <p className="action-matrix-reason">{row.reason}</p>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <div
      className="event-modal-root"
      data-testid="event-modal-root"
    >
      <button
        type="button"
        className="event-modal-backdrop"
        data-testid="event-modal-backdrop"
        aria-label="Close event modal"
        onClick={requestClose}
      />
      <div
        ref={dialogRef}
        className="event-modal"
        data-testid="event-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="event-modal-header drawer-header">
          <div>
            <p className="eyebrow">Event</p>
            <h2 id={titleId}>
              {item.title || item.variantId || item.itemId}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="secondary"
            data-testid="event-modal-close"
            onClick={requestClose}
          >
            Close
          </button>
        </div>

        <div className="event-modal-body">
          {modalError && (
            <div className="banner error" data-testid="event-modal-error">
              {modalError}
            </div>
          )}

          {scheduleOpen ? (
            <ScheduleEditorPanel embedded onEmbeddedClose={() => undefined} />
          ) : panel === "edit" && item.channel === "x" ? (
            <div data-testid="x-edit-panel">
              <h3>Editar texto X</h3>
              <p className="meta">
                El cambio queda en Silverman y en el artifact del post. Buffer no
                recibe nada hasta que publiques o llegue la hora programada.
              </p>
              <label htmlFor="x-edit-text">Texto</label>
              <textarea
                id="x-edit-text"
                data-testid="x-edit-text"
                value={draftContent}
                rows={7}
                maxLength={280}
                onChange={(e) => {
                  setDraftContent(e.target.value);
                  setUnsavedEditDraft(true);
                }}
              />
              <p className="meta" data-testid="x-edit-counter">
                {draftContent.length}/280 caracteres
              </p>
              <label htmlFor="x-edit-reason">Motivo (opcional)</label>
              <input
                id="x-edit-reason"
                type="text"
                value={editReason}
                onChange={(e) => {
                  setEditReason(e.target.value);
                  setUnsavedEditDraft(true);
                }}
                placeholder="Ej. ajuste de tono o claridad"
              />
              <div className="check-row">
                <input
                  type="checkbox"
                  id="x-edit-dry-run"
                  data-testid="x-edit-dry-run"
                  checked={editDryRun}
                  onChange={(e) => setEditDryRun(e.target.checked)}
                />
                <label htmlFor="x-edit-dry-run">{PREVIEW_CHECKBOX_LABEL}</label>
              </div>
              <p className="meta" data-testid="x-edit-mode-banner">
                {dryRunModeBanner(editDryRun)}
              </p>
              <div className="panel-actions event-modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    if (unsavedEditDraft) {
                      const ok = window.confirm(
                        "Tienes cambios sin guardar. ¿Volver y descartarlos?",
                      );
                      if (!ok) {
                        return;
                      }
                    }
                    setUnsavedEditDraft(false);
                    setPanel("view");
                  }}
                >
                  Atrás
                </button>
                <button
                  type="button"
                  data-testid="x-edit-submit"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitEdit()}
                >
                  {editDryRun ? "Validar edición" : "Guardar texto"}
                </button>
              </div>
            </div>
          ) : panel === "edit" && supervisionItem ? (
            <div data-testid="edit-panel">
              <p className="meta">Editar contenido del borrador</p>
              <ItemDetail
                item={supervisionItem}
                draftContent={draftContent}
                onDraftChange={(value) => {
                  setDraftContent(value);
                  setUnsavedEditDraft(true);
                }}
              />
              <label htmlFor="edit-reason">Reason (optional)</label>
              <input
                id="edit-reason"
                type="text"
                value={editReason}
                onChange={(e) => {
                  setEditReason(e.target.value);
                  setUnsavedEditDraft(true);
                }}
                placeholder="e.g. operator_choice or criteria_failure"
              />
              <div className="check-row">
                <input
                  type="checkbox"
                  id="edit-dry-run"
                  data-testid="edit-dry-run"
                  checked={editDryRun}
                  onChange={(e) => setEditDryRun(e.target.checked)}
                />
                <label htmlFor="edit-dry-run">{PREVIEW_CHECKBOX_LABEL}</label>
              </div>
              <p className="meta" data-testid="edit-mode-banner">
                {dryRunModeBanner(editDryRun)}
              </p>
              <div className="panel-actions event-modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    if (unsavedEditDraft) {
                      const ok = window.confirm(
                        "You have unsaved edits. Discard and return to view?",
                      );
                      if (!ok) {
                        return;
                      }
                    }
                    setUnsavedEditDraft(false);
                    setPanel("view");
                  }}
                >
                  Back
                </button>
                <button
                  type="button"
                  data-testid="edit-submit"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitEdit()}
                >
                  {editDryRun ? "Preview edit (no change)" : "Save edit"}
                </button>
              </div>
            </div>
          ) : panel === "cancel" && cancelCampaignId && cancelVariantId ? (
            <div
              data-testid="cancel-panel"
              role="group"
              aria-labelledby="cancel-panel-title"
            >
              <h3 id="cancel-panel-title">{cancelPanelTitle}</h3>
              <p className="meta">
                ID técnico {cancelCampaignId} ·{" "}
                {item.channel === "x" ? "Publicación X" : "Publicación LinkedIn"}{" "}
                {cancelVariantId}
              </p>
              <p
                className="sup-meta"
                data-testid="cancel-control-framing"
              >
                {item.channel === "x"
                  ? "Cancela esta publicación X en Silverman para que no salga por cron ni por publicación automática. No llama a Buffer y no intenta borrar nada ya publicado."
                  : isQueuedWaiting
                  ? "Withdraw this Waiting-to-send variant so it will not send. Cancel is not postpone (postpone keeps Waiting to send with a new time). It does not call LinkedIn and is not an unpublish of a live post."
                  : "Withdraw this Scheduled variant so it will not send. Cancel is not postpone (postpone keeps Scheduled with a new time). It does not call LinkedIn and is not an unpublish of a live post."}{" "}
                Sets worker <span className="mono">publish_state=cancelled</span>{" "}
                and excludes strategy-driven auto-queue. Restoration requires
                the approved reopen &amp; reschedule path. Real cancel requires
                confirmation.
              </p>
              <label htmlFor="cancel-reason">Reason (optional)</label>
              <input
                id="cancel-reason"
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. operator_choice"
              />
              <div className="check-row">
                <input
                  type="checkbox"
                  id="cancel-dry-run"
                  data-testid="cancel-dry-run"
                  checked={cancelDryRun}
                  onChange={(e) => setCancelDryRun(e.target.checked)}
                />
                <label htmlFor="cancel-dry-run">{PREVIEW_CHECKBOX_LABEL}</label>
              </div>
              <p className="meta" data-testid="cancel-mode-banner">
                {dryRunModeBanner(cancelDryRun)}
              </p>
              <div className="panel-actions panel-actions-destructive event-modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setPanel("view")}
                >
                  Back
                </button>
                <button
                  type="button"
                  data-testid="cancel-submit"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitCancel()}
                >
                  {cancelDryRun
                    ? "Preview cancel (no change)"
                    : "Save cancel"}
                </button>
              </div>
            </div>
          ) : panel === "publish" && cancelCampaignId && cancelVariantId ? (
            <div
              data-testid="publish-panel"
              role="group"
              aria-labelledby="publish-panel-title"
            >
              <h3 id="publish-panel-title">{publishPanelTitle}</h3>
              <p className="meta">
                ID técnico {cancelCampaignId} ·{" "}
                {item.channel === "x" ? "Publicación X" : "Publicación LinkedIn"}{" "}
                {cancelVariantId}
              </p>
              <p
                className="sup-meta"
                data-testid="publish-control-framing"
              >
                {item.channel === "x"
                  ? "Envía esta publicación a Buffer ahora. Silverman conserva la agenda y Buffer solo recibe este envío inmediato; la vista previa no llama a Buffer."
                  : publishEligibility.eligible &&
                      publishEligibility.path === "pending"
                    ? "Sends to the LinkedIn API now in one deliberate action: authorize/queue then publish (auto_queue_pending + publish_now). This is not postpone and not cancel/withdraw."
                    : "Sends to the LinkedIn API now via publish-due with publish_now for this Waiting-to-send variant. This is not a status re-label, not postpone, and not cancel/withdraw."}{" "}
                {item.channel === "x"
                  ? "La publicación real requiere confirmación y falla cerrado si Buffer no está configurado."
                  : "Real publish requires confirmation and fails closed when LinkedIn publication enablement is off. Preview must not be mistaken for Live on LinkedIn."}
              </p>
              {item.channel !== "x" &&
              scheduleSnapshot?.linkedinPublicationEnabled === false ? (
                <p
                  className="banner warn"
                  data-testid="publish-enablement-warn"
                >
                  LinkedIn publication enablement is off. Real publish will fail
                  closed at the worker — use Preview, or enable publication for a
                  controlled real send.
                </p>
              ) : null}
              <div className="check-row">
                <input
                  type="checkbox"
                  id="publish-dry-run"
                  data-testid="publish-dry-run"
                  checked={publishDryRun}
                  onChange={(e) => setPublishDryRun(e.target.checked)}
                />
                <label htmlFor="publish-dry-run">
                  {PREVIEW_PUBLISH_CHECKBOX_LABEL}
                </label>
              </div>
              <p className="meta" data-testid="publish-mode-banner">
                {publishDryRunModeBanner(publishDryRun)}
              </p>
              <div className="panel-actions event-modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setPanel("view")}
                >
                  Back
                </button>
                <button
                  type="button"
                  data-testid="publish-submit"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitPublish()}
                >
                  {publishDryRun
                    ? item.channel === "x"
                      ? "Vista previa (sin Buffer)"
                      : "Vista previa (sin LinkedIn)"
                    : item.channel === "x"
                      ? "Publicar ahora en X"
                      : "Publicar ahora en LinkedIn"}
                </button>
              </div>
            </div>
          ) : panel === "repair" && item.campaignId ? (
            <div
              data-testid="repair-panel"
              role="group"
              aria-labelledby="repair-panel-title"
            >
              <h3 id="repair-panel-title">Reparar programación de campaña</h3>
              <p className="meta">
                ID técnico {item.campaignId}. Esta acción revisa toda la cadena
                LinkedIn de la campaña, respeta publicaciones ya en vivo, omite
                canceladas y reprograma pendientes/en espera según estrategia.
              </p>
              <div
                className="recovery-guidance"
                data-testid="repair-guidance"
                role="status"
              >
                <p className="sequence-conflict-title">Qué resuelve</p>
                <p className="meta">
                  Ordena variantes bloqueadas por secuencia, cadencia o
                  supervisión obsoleta para que el cron pueda publicarlas cuando
                  corresponda. No llama a LinkedIn y no marca nada como
                  Publicada en LinkedIn.
                </p>
                <p className="sequence-conflict-title">Cuándo no alcanza</p>
                <p className="meta">
                  Si alguna variante está fallida, primero debes usar Recovery.
                  La reparación no duplica publicaciones, no reabre canceladas y
                  no inventa evidencia de LinkedIn.
                </p>
              </div>
              <label htmlFor="repair-reason">Motivo operativo</label>
              <input
                id="repair-reason"
                type="text"
                value={repairReason}
                onChange={(e) => setRepairReason(e.target.value)}
                placeholder="Ej. liberar bloqueo de secuencia"
              />
              <div className="check-row">
                <input
                  type="checkbox"
                  id="repair-dry-run"
                  data-testid="repair-dry-run"
                  checked={repairDryRun}
                  onChange={(e) => setRepairDryRun(e.target.checked)}
                />
                <label htmlFor="repair-dry-run">{PREVIEW_CHECKBOX_LABEL}</label>
              </div>
              <p className="meta" data-testid="repair-mode-banner">
                {repairDryRun
                  ? "Vista previa: calcula la nueva agenda sin modificar metadata."
                  : "Cambio real: guarda la agenda reparada, pero no publica en LinkedIn."}
              </p>
              {repairPreview ? (
                <div
                  className="repair-preview"
                  data-testid="repair-preview"
                  role="status"
                >
                  <p className="sequence-conflict-title">
                    Resultado {repairPreview.dry_run ? "simulado" : "aplicado"}
                  </p>
                  <p className="meta">
                    Metadata escrita:{" "}
                    <span className="mono">
                      {String(repairPreview.metadata_written)}
                    </span>
                    {repairPreview.errors?.length
                      ? ` · errores: ${repairPreview.errors.join(", ")}`
                      : ""}
                  </p>
                  <ul className="action-matrix-list repair-target-list">
                    {(repairPreview.targets || []).map((row) => (
                      <li
                        key={`${row.campaign_id}:${row.variant_id}`}
                        className={
                          row.errors?.length
                            ? "action-matrix-row unavailable"
                            : "action-matrix-row available"
                        }
                        data-testid={`repair-target-${row.variant_id}`}
                      >
                        <span className="action-matrix-label">
                          {row.variant_id}
                        </span>
                        <span
                          className={
                            row.errors?.length
                              ? "action-matrix-badge unavailable"
                              : "action-matrix-badge available"
                          }
                        >
                          {repairOutcomeLabel(row.outcome)}
                        </span>
                        <p className="action-matrix-reason">
                          Antes:{" "}
                          <span className="mono">
                            {formatLocalDisplay(row.previous_scheduled_at_utc)}
                          </span>
                          {" · "}
                          Después:{" "}
                          <span className="mono">
                            {formatLocalDisplay(row.proposed_scheduled_at_utc)}
                          </span>
                          {row.reason ? ` · ${row.reason}` : ""}
                          {row.errors?.length
                            ? ` · ${row.errors.join(", ")}`
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="panel-actions event-modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setPanel("view")}
                >
                  Volver
                </button>
                <button
                  type="button"
                  data-testid="repair-submit"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitRepairSchedule()}
                >
                  {repairDryRun
                    ? "Validar reparación"
                    : "Aplicar reparación"}
                </button>
                {repairPreview?.dry_run && canMutate ? (
                  <button
                    type="button"
                    data-testid="repair-apply-preview"
                    disabled={submitting}
                    onClick={() => {
                      setRepairDryRun(false);
                      void submitRepairSchedule(false);
                    }}
                  >
                    Aplicar agenda validada
                  </button>
                ) : null}
              </div>
            </div>
          ) : panel === "recover" ? (
            <div
              data-testid="recover-panel"
              role="group"
              aria-labelledby="recover-panel-title"
            >
              <h3 id="recover-panel-title">Recuperar publicación fallida</h3>
              <p className="meta">
                ID técnico {item.campaignId} · Publicación LinkedIn {item.variantId}
              </p>
              <div
                className="recovery-guidance"
                data-testid="recover-guidance"
                role="status"
              >
                <p className="sequence-conflict-title">
                  Qué pasó
                </p>
                <p className="meta">
                  Hubo un intento real de publicación y el worker no recibió
                  evidencia suficiente para marcarla como Live en LinkedIn.
                </p>
                <p className="sequence-conflict-title">
                  Qué hacer ahora
                </p>
                <p className="meta">
                  Revisa el texto y la URL, verifica manualmente en LinkedIn si
                  existe una publicación equivalente, y solo reencola si no la
                  encuentras. La consola no hará scraping ni usará permisos de
                  lectura no disponibles.
                </p>
              </div>
              <dl className="diagnostics-dl recovery-evidence">
                <div>
                  <dt>Clasificación</dt>
                  <dd className="mono">
                    {item.failedRecovery?.recovery_classification || "unknown"}
                  </dd>
                </div>
                <div>
                  <dt>Último error</dt>
                  <dd className="mono">
                    {item.failedRecovery?.last_error_code || "unknown"}
                    {item.failedRecovery?.http_status != null
                      ? ` / HTTP ${item.failedRecovery.http_status}`
                      : " / HTTP n/a"}
                  </dd>
                </div>
                {item.failedRecovery?.last_failed_at ? (
                  <div>
                    <dt>Intento fallido</dt>
                    <dd className="mono">
                      {formatLocalDisplay(item.failedRecovery.last_failed_at)}
                    </dd>
                  </div>
                ) : null}
                {item.failedRecovery?.source_public_url ? (
                  <div>
                    <dt>URL del blog</dt>
                    <dd>
                      <a
                        href={item.failedRecovery.source_public_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {item.failedRecovery.source_public_url}
                      </a>
                    </dd>
                  </div>
                ) : null}
              </dl>
              {item.failedRecovery?.draft_content ? (
                <details
                  className="diagnostics-details"
                  data-testid="recover-draft-preview"
                  open
                >
                  <summary>Texto que se intentó publicar</summary>
                  <pre className="draft-preview">
                    {item.failedRecovery.draft_content}
                  </pre>
                </details>
              ) : (
                <p className="banner warn" data-testid="recover-draft-missing">
                  No pude cargar el texto del borrador desde el artifact:{" "}
                  <span className="mono">
                    {item.failedRecovery?.draft_unavailable_reason || "unknown"}
                  </span>
                  . Revisa Recovery Center antes de reencolar.
                </p>
              )}
              <button
                type="button"
                className="secondary"
                data-testid="recover-copy-evidence"
                onClick={() => void copyRecoveryEvidence()}
              >
                Copiar evidencia para buscar
              </button>
              {recoverySuggestedSchedule ? (
                <div
                  className="recovery-schedule-suggestion"
                  data-testid="recover-schedule-suggestion"
                  role="status"
                >
                  <div>
                    <p className="sequence-conflict-title">
                      Sugerencia de reencolado
                    </p>
                    <p className="meta">
                      Propongo{" "}
                      <span className="mono">
                        {formatLocalDisplay(recoverySuggestedSchedule)}
                      </span>{" "}
                      porque es un próximo hueco operativo visible en el
                      calendario. Puedes dejarlo así o elegir otra fecha abajo.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="secondary"
                    data-testid="recover-use-suggestion"
                    onClick={() => {
                      setRecoverySchedule(utcIsoToDatetimeLocal(recoverySuggestedSchedule));
                      setUnsavedScheduleDraft(false);
                    }}
                  >
                    Usar sugerencia
                  </button>
                </div>
              ) : null}
              <ScheduleEditorFields
                value={recoverySchedule}
                onChange={(value) => {
                  setRecoverySchedule(value);
                  setUnsavedScheduleDraft(true);
                }}
                idPrefix="recover"
              />
              <label htmlFor="recover-reason">Motivo (opcional)</label>
              <input
                id="recover-reason"
                type="text"
                value={recoveryReason}
                onChange={(e) => {
                  setRecoveryReason(e.target.value);
                  setUnsavedScheduleDraft(true);
                }}
                placeholder="Ej. verificado_ausente_en_linkedin"
              />
              {item.failedRecovery?.required_confirmation ? (
                <div className="check-row recovery-confirmation">
                  <input
                    type="checkbox"
                    id="recover-confirmation"
                    data-testid="recover-confirmation"
                    checked={recoveryConfirmed}
                    onChange={(e) => setRecoveryConfirmed(e.target.checked)}
                  />
                  <label htmlFor="recover-confirmation">
                    {item.failedRecovery.required_confirmation ===
                    "linkedin_post_absence_verified"
                      ? "Verifiqué LinkedIn y no encontré una publicación equivalente."
                      : "Completé la remediación requerida antes de reencolar."}
                  </label>
                </div>
              ) : null}
              <div className="check-row">
                <input
                  type="checkbox"
                  id="recover-dry-run"
                  data-testid="recover-dry-run"
                  checked={recoveryDryRun}
                  onChange={(e) => setRecoveryDryRun(e.target.checked)}
                />
                <label htmlFor="recover-dry-run">{PREVIEW_CHECKBOX_LABEL}</label>
              </div>
              <p className="meta" data-testid="recover-mode-banner">
                {dryRunModeBanner(recoveryDryRun)}
              </p>
              <div className="panel-actions event-modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    if (unsavedScheduleDraft) {
                      const ok = window.confirm(
                        "Tienes una programación de recuperación sin guardar. ¿Descartar y volver?",
                      );
                      if (!ok) {
                        return;
                      }
                    }
                    setUnsavedScheduleDraft(false);
                    setPanel("view");
                  }}
                >
                  Volver
                </button>
                <button
                  type="button"
                  data-testid="recover-submit"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitRecoveryRequeue()}
                >
                  {recoveryDryRun
                    ? "Vista previa de recuperación"
                    : "Reencolar recuperación"}
                </button>
                <button
                  type="button"
                  data-testid="recover-publish-now"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitRecoveryRequeue(true)}
                >
                  {recoveryDryRun
                    ? "Preview publicar ahora"
                    : "Publicar ahora"}
                </button>
              </div>
            </div>
          ) : panel === "reopen" ? (
            <div
              data-testid="reopen-panel"
              role="group"
              aria-labelledby="reopen-panel-title"
            >
              <h3 id="reopen-panel-title">Reopen &amp; reschedule</h3>
              <p className="meta">
                ID técnico {item.campaignId} · Publicación LinkedIn {item.variantId}
              </p>
              <p className="sup-meta">
                Reopen restores editable{" "}
                <span className="mono">pending</span> with a new future schedule.
                It does not auto-queue and does not call the LinkedIn API. Dry-run
                validates without mutating.
              </p>
              <ScheduleEditorFields
                value={reopenSchedule}
                onChange={(value) => {
                  setReopenSchedule(value);
                  setUnsavedScheduleDraft(true);
                }}
                idPrefix="reopen"
              />
              <label htmlFor="reopen-reason">Reason (optional)</label>
              <input
                id="reopen-reason"
                type="text"
                value={reopenReason}
                onChange={(e) => {
                  setReopenReason(e.target.value);
                  setUnsavedScheduleDraft(true);
                }}
                placeholder="e.g. operator_choice"
              />
              <div className="check-row">
                <input
                  type="checkbox"
                  id="reopen-dry-run"
                  data-testid="reopen-dry-run"
                  checked={reopenDryRun}
                  onChange={(e) => setReopenDryRun(e.target.checked)}
                />
                <label htmlFor="reopen-dry-run">{PREVIEW_CHECKBOX_LABEL}</label>
              </div>
              <p className="meta" data-testid="reopen-mode-banner">
                {dryRunModeBanner(reopenDryRun)}
              </p>
              <div className="panel-actions event-modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    if (unsavedScheduleDraft) {
                      const ok = window.confirm(
                        "You have an unsaved schedule draft. Discard and return?",
                      );
                      if (!ok) {
                        return;
                      }
                    }
                    setUnsavedScheduleDraft(false);
                    setPanel("view");
                  }}
                >
                  Back
                </button>
                <button
                  type="button"
                  data-testid="reopen-submit"
                  disabled={submitting || !canMutate}
                  onClick={() => void submitReopen()}
                >
                  {reopenDryRun
                    ? "Preview reopen (no change)"
                    : "Save reopen"}
                </button>
              </div>
            </div>
          ) : isCancelled ? (
            <div data-testid="cancelled-event-view">
              {renderStatusBlock("event-modal-status")}

              <section
                className="cancelled-what"
                data-testid="cancelled-what"
              >
                <h3>What is this?</h3>
                <p>
                  A cancelled planned LinkedIn publication
                  {item.campaignId ? (
                    <>
                      {" "}
                      for campaign <span className="mono">{item.campaignId}</span>
                    </>
                  ) : null}
                  {item.variantId ? (
                    <>
                      {" "}
                      / variant <span className="mono">{item.variantId}</span>
                    </>
                  ) : null}
                  {item.audience ? (
                    <>
                      {" "}
                      ({item.audience})
                    </>
                  ) : null}
                  . Cancelled is not LinkedIn API published.
                </p>
              </section>

              <section
                className="cancelled-why"
                data-testid="cancelled-why"
              >
                <h3>Why is it cancelled?</h3>
                <p>
                  {item.cancellationReason
                    ? item.cancellationReason
                    : "Cancelled by operator"}
                </p>
                <p className="meta">
                  {cancellationPhaseLabel(item.cancellationPhase)}
                  {item.cancelledAtUtc
                    ? ` · ${formatLocalDisplay(item.cancelledAtUtc)}`
                    : ""}
                </p>
              </section>

              {renderActionMatrix()}

              <div
                className="panel-actions event-modal-actions"
                data-testid="event-modal-actions"
              >
                {canReopen && (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="row-reopen"
                    disabled={!canMutate}
                    onClick={openReopen}
                  >
                    Reopen &amp; reschedule
                  </button>
                )}
                {item.campaignId ? (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="event-modal-open-article"
                    onClick={() => {
                      setSelectedArticleId(item.campaignId!);
                      setActiveWorkArea("articulos");
                      closeEventModal();
                    }}
                  >
                    Abrir {OPERATOR_ENTITY.article}
                  </button>
                ) : null}
              </div>

              <details
                className="diagnostics-details"
                data-testid="event-modal-diagnostics"
                open={diagnosticsOpen}
                onToggle={(e) =>
                  setDiagnosticsOpen((e.target as HTMLDetailsElement).open)
                }
              >
                <summary>Diagnostics / technical details</summary>
                <dl className="diagnostics-dl">
                  <div>
                    <dt>item_id</dt>
                    <dd className="mono">{item.itemId}</dd>
                  </div>
                  {item.campaignId && (
                    <div>
                      <dt>campaign_id</dt>
                      <dd className="mono">{item.campaignId}</dd>
                    </div>
                  )}
                  {item.variantId && (
                    <div>
                      <dt>variant_id</dt>
                      <dd className="mono">{item.variantId}</dd>
                    </div>
                  )}
                  {item.scheduledAtUtc && (
                    <div>
                      <dt>scheduled_at_utc</dt>
                      <dd className="mono" data-testid="event-modal-scheduled-at-utc">
                        {item.scheduledAtUtc}
                      </dd>
                    </div>
                  )}
                  {item.cancelledAtUtc && (
                    <div>
                      <dt>cancelled_at_utc</dt>
                      <dd className="mono">{item.cancelledAtUtc}</dd>
                    </div>
                  )}
                  {item.cancellationPhase && (
                    <div>
                      <dt>cancellation_phase</dt>
                      <dd className="mono">{item.cancellationPhase}</dd>
                    </div>
                  )}
                  <div>
                    <dt>reopen_eligible</dt>
                    <dd className="mono">{String(item.reopenEligible)}</dd>
                  </div>
                  <div>
                    <dt>publication_state</dt>
                    <dd className="mono">{item.publicationState}</dd>
                  </div>
                  <div>
                    <dt>linkedinApiPublished</dt>
                    <dd className="mono">
                      {String(item.linkedinApiPublished)}
                    </dd>
                  </div>
                </dl>
              </details>
            </div>
          ) : (
            <>
              {renderStatusBlock("event-modal-status")}
              {(item.blocked ||
                item.critical ||
                item.publicationState === "blocked" ||
                item.publicationState === "deferred" ||
                item.publicationState === "failed") && (
                <p className="meta" data-testid="event-modal-risk">
                  {item.critical || item.publicationState === "failed"
                    ? "Risk: failed / critical — not live on LinkedIn"
                    : item.blocked || item.publicationState === "blocked"
                      ? "Blocked — not live on LinkedIn"
                      : "Deferred — not live on LinkedIn"}
                </p>
              )}
              {supervisionItem?.draftContent && (
                <details
                  className="diagnostics-details"
                  data-testid="event-draft-preview"
                >
                  <summary>Draft preview</summary>
                  <pre className="draft-preview">
                    {supervisionItem.draftContent}
                  </pre>
                </details>
              )}
              {!supervisionItem?.draftContent &&
                item.failedRecovery?.draft_content && (
                  <details
                    className="diagnostics-details"
                    data-testid="event-failed-draft-preview"
                    open={item.publicationState === "failed"}
                  >
                    <summary>Texto que se intentó publicar</summary>
                    <pre className="draft-preview">
                      {item.failedRecovery.draft_content}
                    </pre>
                  </details>
                )}
              {renderActionMatrix()}
              <div
                className="panel-actions event-modal-actions"
                data-testid="event-modal-actions"
              >
                {canEdit && (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="row-edit"
                    disabled={!canMutate}
                    onClick={openEdit}
                  >
                    Editar borrador
                  </button>
                )}
                <button
                  type="button"
                  className="row-action"
                  data-testid="row-defer"
                  data-action="open-schedule"
                  onClick={openSchedule}
                  >
                  {item.scheduleEditable
                    ? "Mover"
                    : "Ver agenda"}
                </button>
                {canCancel && (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="row-cancel"
                    disabled={!canMutate}
                    onClick={openCancel}
                  >
                    Cancelar
                  </button>
                )}
                {canPublish && (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="row-publish"
                    disabled={!canMutate}
                    onClick={openPublish}
                  >
                    Publicar ahora
                  </button>
                )}
                {canRepairSchedule && (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="row-repair-schedule"
                    disabled={!canMutate}
                    onClick={openRepair}
                  >
                    Reparar programación
                  </button>
                )}
                {canRecoverFailed && (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="row-recover-failed"
                    disabled={!canMutate}
                    onClick={openRecover}
                  >
                    Recuperar / reencolar
                  </button>
                )}
                {item.campaignId ? (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="event-modal-open-article"
                    onClick={() => {
                      setSelectedArticleId(item.campaignId!);
                      setActiveWorkArea("articulos");
                      closeEventModal();
                    }}
                  >
                    Abrir {OPERATOR_ENTITY.article}
                  </button>
                ) : null}
                {(item.critical ||
                  item.blocked ||
                  item.publicationState === "failed" ||
                  item.publicationState === "blocked") &&
                item.campaignId ? (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="event-modal-open-recovery"
                    onClick={() => {
                      setSelectedRecoveryCampaignId(item.campaignId!);
                      setSistemaRecoveryFocus(true);
                      setActiveWorkArea("sistema");
                      closeEventModal();
                    }}
                  >
                    Abrir Recovery
                  </button>
                ) : null}
                {item.channel === "linkedin" &&
                (item.critical ||
                  item.blocked ||
                  item.publicationState === "failed" ||
                  item.publicationState === "blocked") ? (
                  <button
                    type="button"
                    className="row-action"
                    data-testid="event-modal-open-health"
                    onClick={() => {
                      setSistemaHealthFocus(true);
                      setActiveWorkArea("sistema");
                      closeEventModal();
                    }}
                  >
                    LinkedIn Health
                  </button>
                ) : null}
              </div>
              <details
                className="diagnostics-details"
                data-testid="event-modal-diagnostics"
                open={diagnosticsOpen}
                onToggle={(e) =>
                  setDiagnosticsOpen((e.target as HTMLDetailsElement).open)
                }
              >
                <summary>Diagnostics / technical details</summary>
                <dl className="diagnostics-dl">
                  <div>
                    <dt>item_id</dt>
                    <dd className="mono">{item.itemId}</dd>
                  </div>
                  {item.campaignId && (
                    <div>
                      <dt>campaign_id</dt>
                      <dd className="mono">{item.campaignId}</dd>
                    </div>
                  )}
                  {item.variantId && (
                    <div>
                      <dt>variant_id</dt>
                      <dd className="mono">{item.variantId}</dd>
                    </div>
                  )}
                  {item.scheduledAtUtc && (
                    <div>
                      <dt>scheduled_at_utc</dt>
                      <dd className="mono" data-testid="event-modal-scheduled-at-utc">
                        {item.scheduledAtUtc}
                      </dd>
                    </div>
                  )}
                  {utcDayKey(item.scheduledAtUtc) && (
                    <div>
                      <dt>UTC day</dt>
                      <dd className="mono" data-testid="event-modal-utc-day">
                        {utcDayKey(item.scheduledAtUtc)}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>publication_state</dt>
                    <dd className="mono">{item.publicationState}</dd>
                  </div>
                  {item.sourceState && (
                    <div>
                      <dt>source_state</dt>
                      <dd className="mono">{item.sourceState}</dd>
                    </div>
                  )}
                  <div>
                    <dt>linkedinApiPublished</dt>
                    <dd className="mono">
                      {String(item.linkedinApiPublished)}
                    </dd>
                  </div>
                  {item.calendarItemId && (
                    <div>
                      <dt>calendar_item_id</dt>
                      <dd className="mono">{item.calendarItemId}</dd>
                    </div>
                  )}
                  {supervisionItem?.publishState && (
                    <div>
                      <dt>source publish_state</dt>
                      <dd className="mono">{supervisionItem.publishState}</dd>
                    </div>
                  )}
                </dl>
              </details>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
