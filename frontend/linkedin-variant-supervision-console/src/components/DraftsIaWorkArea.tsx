/**
 * US-112 — Drafts IA first-class list/detail work area (Flow B pending-approval).
 * Approve records decision only; Promote moves to ready/. No second LinkedIn gate.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ApiError } from "../api/errors";
import type {
  FlowBDraftDecisionResponse,
  FlowBPendingDraftDetail,
  FlowBPendingDraftSummary,
  FlowBPromoteDraftResponse,
} from "../api/types";
import {
  monthCursorFromDayKey,
  sundayLocalWeekStart,
} from "../models/dateHelpers";
import { useSupervisionStore } from "../models/store";

function formatApiError(err: unknown): string {
  const apiErr = err as ApiError | undefined;
  if (apiErr?.kind === "validation") {
    return apiErr.message || "La validación falló.";
  }
  if (apiErr?.kind === "unauthorized" || apiErr?.kind === "auth_missing") {
    return "Inicia sesión para revisar borradores de Flow B.";
  }
  if (apiErr?.kind === "forbidden" || apiErr?.kind === "mutation_denied") {
    return "Esta sesión no puede aprobar, rechazar ni promover borradores.";
  }
  if (apiErr?.message) {
    return apiErr.message;
  }
  return "No se pudieron cargar o actualizar los borradores de Flow B.";
}

function statusLabel(status: string): string {
  switch (status) {
    case "pending_approval":
      return "Pendiente de aprobación";
    case "pending_approval_image_failed":
      return "Pendiente (falló imagen)";
    case "approved":
      return "Aprobado (sin promover)";
    case "promoted":
      return "Promovido (elegible Flow A)";
    case "rejected":
      return "Rechazado / bloqueado";
    default:
      return status;
  }
}

function nextActionLabel(status: string): string {
  switch (status) {
    case "pending_approval":
    case "pending_approval_image_failed":
      return "Aprobar o rechazar";
    case "approved":
      return "Promover a ready/";
    case "rejected":
      return "Bloqueado — no publicable";
    case "promoted":
      return "En ruta Flow A";
    default:
      return "Revisar";
  }
}

function hasImage(draft: FlowBPendingDraftSummary): boolean {
  return Boolean(draft.image_url || draft.image_relative_path);
}

export function DraftsIaWorkArea() {
  const {
    canMutate,
    sessionState,
    signIn,
    client,
    dryRunDefault,
    selectedDraftId,
    setSelectedDraftId,
    setActiveWorkArea,
    setActiveView,
    setWeekCursor,
    setMonthCursor,
    setSelectedDayKey,
    openDayAgenda,
  } = useSupervisionStore();

  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<FlowBPendingDraftSummary[]>([]);
  const [detail, setDetail] = useState<FlowBPendingDraftDetail | null>(null);
  const [imageObjectUrl, setImageObjectUrl] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [draftNotFoundId, setDraftNotFoundId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "blocked">("all");

  const revokeImageUrl = useCallback(() => {
    setImageObjectUrl((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.listPendingApprovalDrafts();
      setDrafts(response.drafts);
      if (response.drafts.length === 0) {
        if (selectedDraftId) {
          setDraftNotFoundId(selectedDraftId);
        }
        setSelectedDraftId(null);
        setDetail(null);
        revokeImageUrl();
      } else if (
        selectedDraftId &&
        !response.drafts.some((d) => d.draft_id === selectedDraftId)
      ) {
        setDraftNotFoundId(selectedDraftId);
        setSelectedDraftId(null);
        setDetail(null);
        revokeImageUrl();
      } else if (!selectedDraftId) {
        setDraftNotFoundId(null);
        setSelectedDraftId(response.drafts[0].draft_id);
      } else {
        setDraftNotFoundId(null);
      }
    } catch (err) {
      setDrafts([]);
      setDetail(null);
      revokeImageUrl();
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, [client, revokeImageUrl, selectedDraftId, setSelectedDraftId]);

  const loadDetail = useCallback(
    async (draftId: string) => {
      setLoading(true);
      setError(null);
      revokeImageUrl();
      try {
        const response = await client.getPendingApprovalDraft(draftId);
        setDetail(response);
        if (response.image_url) {
          try {
            const blob = await client.fetchPendingApprovalDraftImage(draftId);
            setImageObjectUrl(URL.createObjectURL(blob));
          } catch {
            // Image optional when image_failed
          }
        }
      } catch (err) {
        setDetail(null);
        setError(formatApiError(err));
      } finally {
        setLoading(false);
      }
    },
    [client, revokeImageUrl],
  );

  useEffect(() => {
    if (sessionState !== "authenticated") {
      return;
    }
    setOutcome(null);
    setRejectionReason("");
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load on mount / session
  }, [sessionState]);

  useEffect(() => {
    if (!selectedDraftId) {
      setDetail(null);
      revokeImageUrl();
      return;
    }
    setMobileShowDetail(true);
    void loadDetail(selectedDraftId);
  }, [selectedDraftId, loadDetail, revokeImageUrl]);

  useEffect(() => {
    return () => {
      if (imageObjectUrl) {
        URL.revokeObjectURL(imageObjectUrl);
      }
    };
  }, [imageObjectUrl]);

  function applyDecisionOutcome(result: FlowBDraftDecisionResponse) {
    if (result.status === "approved") {
      const dry = result.dry_run ? " (vista previa — no guardado)" : "";
      setOutcome(
        `Aprobado${dry}. Aún no es elegible para Flow A: usa Promover para moverlo a ready/. ` +
          (result.operator_note || ""),
      );
    } else if (result.status === "rejected") {
      const dry = result.dry_run ? " (vista previa — no guardado)" : "";
      setOutcome(
        `Rechazado / bloqueado${dry}. El borrador queda no publicable en pending-approval/.`,
      );
    } else {
      setOutcome(result.error || result.operator_note || "Decisión registrada.");
    }
  }

  function applyPromoteOutcome(result: FlowBPromoteDraftResponse) {
    if (result.status === "promoted") {
      const dry = result.dry_run ? " (vista previa — no movido)" : "";
      const already = result.already_promoted ? " Ya estaba promovido." : "";
      setOutcome(
        `Promovido a ready/${dry}.${already} Elegible para Flow A: no publica blog ni LinkedIn. No agrega una segunda aprobación obligatoria para LinkedIn. ` +
          (result.operator_note || ""),
      );
    } else {
      setOutcome(result.error || result.operator_note || "Falló la promoción.");
    }
  }

  async function onApprove() {
    if (!selectedDraftId || !canMutate) {
      return;
    }
    setMutating(true);
    setError(null);
    setOutcome(null);
    try {
      const result = await client.approvePendingApprovalDraft(selectedDraftId, {
        dry_run: dryRunDefault,
      });
      applyDecisionOutcome(result);
      if (!result.dry_run) {
        await loadList();
        await loadDetail(selectedDraftId);
      }
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setMutating(false);
    }
  }

  async function onReject() {
    if (!selectedDraftId || !canMutate) {
      return;
    }
    setMutating(true);
    setError(null);
    setOutcome(null);
    try {
      const result = await client.rejectPendingApprovalDraft(selectedDraftId, {
        dry_run: dryRunDefault,
        rejection_reason: rejectionReason.trim() || undefined,
      });
      applyDecisionOutcome(result);
      if (!result.dry_run) {
        await loadList();
        setSelectedDraftId(null);
        setDetail(null);
        revokeImageUrl();
        setMobileShowDetail(false);
      }
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setMutating(false);
    }
  }

  async function onPromote() {
    if (!selectedDraftId || !canMutate) {
      return;
    }
    setMutating(true);
    setError(null);
    setOutcome(null);
    try {
      const result = await client.promotePendingApprovalDraft(selectedDraftId, {
        dry_run: dryRunDefault,
      });
      applyPromoteOutcome(result);
      if (!result.dry_run && result.promoted) {
        await loadList();
        setSelectedDraftId(null);
        setDetail(null);
        revokeImageUrl();
        setMobileShowDetail(false);
      }
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setMutating(false);
    }
  }

  function openCalendarContext() {
    const day =
      detail?.empty_days?.find((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) ??
      drafts
        .find((d) => d.draft_id === selectedDraftId)
        ?.empty_days?.find((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) ??
      null;
    if (!day) {
      setActiveWorkArea("calendario");
      return;
    }
    setActiveWorkArea("calendario");
    setActiveView("month");
    setWeekCursor({ weekStartKey: sundayLocalWeekStart(day) });
    setMonthCursor(monthCursorFromDayKey(day));
    setSelectedDayKey(day);
    openDayAgenda(day);
  }

  const needsReauth =
    sessionState === "anonymous" ||
    sessionState === "expired" ||
    sessionState === "forbidden";

  const canApproveReject =
    detail &&
    (detail.status === "pending_approval" ||
      detail.status === "pending_approval_image_failed" ||
      detail.status === "approved");

  const canPromote = detail && detail.status === "approved";

  const calendarContextAvailable = Boolean(
    (detail?.empty_days && detail.empty_days.length > 0) ||
      detail?.target_week ||
      drafts.some(
        (d) =>
          d.draft_id === selectedDraftId &&
          ((d.empty_days && d.empty_days.length > 0) || d.target_week),
      ),
  );

  const selected = drafts.find((d) => d.draft_id === selectedDraftId) ?? null;
  const draftCounts = useMemo(
    () => ({
      all: drafts.length,
      pending: drafts.filter((draft) => draft.status.startsWith("pending_approval")).length,
      approved: drafts.filter((draft) => draft.status === "approved").length,
      blocked: drafts.filter((draft) => draft.status === "rejected").length,
    }),
    [drafts],
  );
  const visibleDrafts = useMemo(
    () => drafts.filter((draft) => {
      if (statusFilter === "pending") return draft.status.startsWith("pending_approval");
      if (statusFilter === "approved") return draft.status === "approved";
      if (statusFilter === "blocked") return draft.status === "rejected";
      return true;
    }),
    [drafts, statusFilter],
  );

  return (
    <section
      className="drafts-ia-work-area"
      data-testid="work-area-drafts-ia"
      aria-label="Borradores IA"
    >
      <header className="drafts-ia-header">
        <h2>Borradores IA</h2>
        <p className="meta" data-testid="flow-b-drafts-scope-note">
          Revisa, aprueba y promueve borradores de Flow B hacia ready/. Promover
          no publica el blog ni LinkedIn; solo habilita el camino Flow A.
        </p>
      </header>

      {needsReauth && (
        <p className="note">
          Inicia sesión para cargar borradores.{" "}
          <button
            type="button"
            data-testid="flow-b-drafts-sign-in"
            onClick={() => void signIn()}
          >
            Iniciar sesión
          </button>
        </p>
      )}

      {error && (
        <p className="form-error" data-testid="flow-b-drafts-error" role="alert">
          {error}
        </p>
      )}
      {outcome && (
        <p
          className="flow-b-drafts-outcome"
          data-testid="flow-b-drafts-outcome"
          role="status"
        >
          {outcome}
        </p>
      )}

      {draftNotFoundId ? (
        <div
          className="drafts-ia-not-found"
          data-testid="drafts-ia-not-found"
          role="status"
        >
          No se encontró el borrador pendiente «{draftNotFoundId}».
        </div>
      ) : null}

      <div className="drafts-ia-layout flow-b-drafts-layout">
        <aside
          className={
            mobileShowDetail && selectedDraftId
              ? "flow-b-drafts-list drafts-ia-list-hidden-mobile"
              : "flow-b-drafts-list"
          }
          data-testid="flow-b-drafts-list"
        >
          <div className="drafts-ia-summary" data-testid="drafts-ia-summary">
            <div className="drafts-ia-summary-card">
              <span className="meta">Total</span>
              <strong data-testid="drafts-ia-count-all">{draftCounts.all}</strong>
            </div>
            <div className="drafts-ia-summary-card">
              <span className="meta">Por revisar</span>
              <strong data-testid="drafts-ia-count-pending">{draftCounts.pending}</strong>
            </div>
            <div className="drafts-ia-summary-card">
              <span className="meta">Aprobados</span>
              <strong data-testid="drafts-ia-count-approved">{draftCounts.approved}</strong>
            </div>
          </div>
          <label className="field drafts-ia-filter" htmlFor="drafts-ia-status-filter">
            Mostrar
            <select
              id="drafts-ia-status-filter"
              data-testid="drafts-ia-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            >
              <option value="all">Todos ({draftCounts.all})</option>
              <option value="pending">Por revisar ({draftCounts.pending})</option>
              <option value="approved">Aprobados ({draftCounts.approved})</option>
              <option value="blocked">Bloqueados ({draftCounts.blocked})</option>
            </select>
          </label>
          <div className="drawer-actions">
            <button
              type="button"
              className="secondary"
              data-testid="flow-b-drafts-refresh"
              disabled={loading}
              onClick={() => void loadList()}
            >
              Actualizar
            </button>
          </div>
          {loading && drafts.length === 0 && (
            <p className="note" data-testid="flow-b-drafts-loading">
              Cargando…
            </p>
          )}
          {!loading && drafts.length === 0 && (
            <div className="drafts-ia-empty" data-testid="flow-b-drafts-empty">
              <p className="drafts-ia-empty-title">No hay borradores pendientes</p>
              <p className="meta">
                Cuando Flow B genere borradores aparecerán aquí para aprobar,
                rechazar o promover. Revisa Sistema si esperabas generación por huecos.
              </p>
              <button
                type="button"
                className="secondary"
                data-testid="drafts-ia-open-sistema"
                onClick={() => setActiveWorkArea("sistema")}
              >
                Abrir Sistema
              </button>
            </div>
          )}
          {!loading && drafts.length > 0 && visibleDrafts.length === 0 && (
            <p className="note" data-testid="drafts-ia-filter-empty">
              No hay borradores en este estado. Cambia el filtro para continuar.
            </p>
          )}
          <ul>
            {visibleDrafts.map((draft) => (
              <li key={draft.draft_id}>
                <button
                  type="button"
                  className={
                    draft.draft_id === selectedDraftId
                      ? "flow-b-drafts-list-item is-selected"
                      : "flow-b-drafts-list-item"
                  }
                  data-testid={`flow-b-draft-item-${draft.draft_id}`}
                  onClick={() => {
                    setSelectedDraftId(draft.draft_id);
                    setDraftNotFoundId(null);
                    setMobileShowDetail(true);
                  }}
                >
                  <span className="flow-b-drafts-item-title">{draft.title}</span>
                  <span className="flow-b-drafts-item-status">
                    {statusLabel(draft.status)}
                  </span>
                  <span className="meta" data-testid={`drafts-ia-image-${draft.draft_id}`}>
                    {hasImage(draft) ? "Image present" : "No image"}
                  </span>
                  {(draft.target_week ||
                    (draft.empty_days && draft.empty_days.length > 0)) && (
                    <span className="meta" data-testid={`drafts-ia-gap-${draft.draft_id}`}>
                      {draft.target_week
                        ? `Gap ${draft.target_week}`
                        : "Gap context"}
                    </span>
                  )}
                  <span className="meta" data-testid={`drafts-ia-next-${draft.draft_id}`}>
                    Next: {nextActionLabel(draft.status)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section
          className={
            mobileShowDetail && selectedDraftId
              ? "flow-b-drafts-detail drafts-ia-detail-visible"
              : "flow-b-drafts-detail"
          }
          data-testid="flow-b-drafts-detail"
          aria-live="polite"
        >
          {mobileShowDetail && selectedDraftId ? (
            <button
              type="button"
              className="secondary drafts-ia-back"
              data-testid="drafts-ia-back"
              onClick={() => {
                setMobileShowDetail(false);
              }}
            >
              Volver a la lista
            </button>
          ) : null}

          {!detail && !loading && !selectedDraftId && (
            <p className="note">Selecciona un borrador para revisarlo.</p>
          )}
          {detail && (
            <>
              <h3 data-testid="flow-b-drafts-title">{detail.title}</h3>
              <p
                className={`flow-b-drafts-status-chip status-${detail.status}`}
                data-testid="flow-b-drafts-status"
              >
                {statusLabel(detail.status)}
              </p>
              {detail.image_warning && (
                <p className="note" data-testid="flow-b-drafts-image-warning">
                  {detail.image_warning}
                </p>
              )}

              <dl
                className="flow-b-drafts-discovery"
                data-testid="flow-b-drafts-discovery"
              >
                <div>
                  <dt>Tema</dt>
                  <dd>{detail.topic_id || "—"}</dd>
                </div>
                <div>
                  <dt>Tesis</dt>
                  <dd>{detail.thesis || "—"}</dd>
                </div>
                <div>
                  <dt>Posicionamiento</dt>
                  <dd>{detail.referent_positioning || "—"}</dd>
                </div>
                <div>
                  <dt>Racional</dt>
                  <dd>{detail.rationale || "—"}</dd>
                </div>
                {detail.target_week && (
                  <div data-testid="flow-b-drafts-gap-week">
                    <dt>Semana con hueco</dt>
                    <dd>{detail.target_week}</dd>
                  </div>
                )}
                {detail.empty_days && detail.empty_days.length > 0 && (
                  <div data-testid="flow-b-drafts-empty-days">
                    <dt>Días vacíos</dt>
                    <dd>{detail.empty_days.join(", ")}</dd>
                  </div>
                )}
              </dl>

              {calendarContextAvailable ? (
                <div className="drawer-actions">
                  <button
                    type="button"
                    className="secondary"
                    data-testid="drafts-ia-open-calendar"
                    onClick={openCalendarContext}
                  >
                    Abrir contexto en calendario
                  </button>
                </div>
              ) : null}

              {imageObjectUrl && (
                <figure
                  className="flow-b-drafts-image"
                  data-testid="flow-b-drafts-image"
                >
                  <img src={imageObjectUrl} alt="" />
                </figure>
              )}

              <pre className="flow-b-drafts-body" data-testid="flow-b-drafts-body">
                {detail.body_markdown}
              </pre>

              {(canApproveReject || canPromote) && (
                <div
                  className="flow-b-drafts-actions drafts-ia-primary-actions"
                  data-testid="flow-b-drafts-actions"
                >
                  <p className="note" data-testid="flow-b-drafts-dry-run-hint">
                    Las acciones usan modo {dryRunDefault ? "vista previa" : "commit"}.
                  </p>
                  {canApproveReject && (
                    <label className="field">
                      Motivo de rechazo (opcional)
                      <input
                        type="text"
                        data-testid="flow-b-drafts-reject-reason"
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        maxLength={2000}
                        disabled={!canMutate || mutating}
                      />
                    </label>
                  )}
                  <div className="drawer-actions drafts-ia-action-row">
                    {canApproveReject && (
                      <button
                        type="button"
                        data-testid="flow-b-drafts-approve"
                        disabled={!canMutate || mutating}
                        onClick={() => void onApprove()}
                      >
                        Aprobar
                      </button>
                    )}
                    {canPromote && (
                      <button
                        type="button"
                        data-testid="flow-b-drafts-promote"
                        disabled={!canMutate || mutating}
                        onClick={() => void onPromote()}
                      >
                        Promover a ready/
                      </button>
                    )}
                    {canApproveReject && (
                      <button
                        type="button"
                        className="secondary"
                        data-testid="flow-b-drafts-reject"
                        disabled={!canMutate || mutating}
                        onClick={() => void onReject()}
                      >
                        Rechazar
                      </button>
                    )}
                  </div>
                </div>
              )}
              {detail.status === "rejected" && (
                <p
                  className="flow-b-drafts-rejected-banner"
                  data-testid="flow-b-drafts-rejected-banner"
                  role="status"
                >
                  Rechazado / bloqueado
                  {detail.rejection_reason
                    ? `: ${detail.rejection_reason}`
                    : ""}
                  . No publicable: no fue promovido a ready/.
                </p>
              )}
              {detail.status === "approved" && (
                <p
                  className="note"
                  data-testid="flow-b-drafts-approved-not-promoted"
                  role="status"
                >
                  Aprobado pero no promovido: no es elegible para Flow A hasta
                  mover el paquete a blog-posts/ready/. No hay segunda
                  aprobación obligatoria para LinkedIn después de promover.
                </p>
              )}
            </>
          )}
          {selected && !detail && loading ? (
            <p className="note">Cargando borrador…</p>
          ) : null}
        </section>
      </div>
    </section>
  );
}
