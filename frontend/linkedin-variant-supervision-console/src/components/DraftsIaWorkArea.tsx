/**
 * US-112 — Drafts IA first-class list/detail work area (Flow B pending-approval).
 * Approve records decision only; Promote moves to ready/. No second LinkedIn gate.
 */
import { useCallback, useEffect, useState } from "react";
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
    return apiErr.message || "Validation failed.";
  }
  if (apiErr?.kind === "unauthorized" || apiErr?.kind === "auth_missing") {
    return "Sign in required to review Flow B drafts.";
  }
  if (apiErr?.kind === "forbidden" || apiErr?.kind === "mutation_denied") {
    return "This session cannot approve, reject, or promote drafts.";
  }
  if (apiErr?.message) {
    return apiErr.message;
  }
  return "Unable to load or update Flow B drafts.";
}

function statusLabel(status: string): string {
  switch (status) {
    case "pending_approval":
      return "Pending approval";
    case "pending_approval_image_failed":
      return "Pending (image failed)";
    case "approved":
      return "Approved (not promoted)";
    case "promoted":
      return "Promoted (Flow A eligible)";
    case "rejected":
      return "Rejected / blocked";
    default:
      return status;
  }
}

function nextActionLabel(status: string): string {
  switch (status) {
    case "pending_approval":
    case "pending_approval_image_failed":
      return "Approve or reject";
    case "approved":
      return "Promote to ready/";
    case "rejected":
      return "Blocked — not publishable";
    case "promoted":
      return "On Flow A path";
    default:
      return "Review";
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
      const dry = result.dry_run ? " (dry-run — not saved)" : "";
      setOutcome(
        `Approved${dry}. Still not Flow A eligible — use Promote to move to ready/. ` +
          (result.operator_note || ""),
      );
    } else if (result.status === "rejected") {
      const dry = result.dry_run ? " (dry-run — not saved)" : "";
      setOutcome(
        `Rejected / blocked${dry}. Draft remains non-publishable under pending-approval/.`,
      );
    } else {
      setOutcome(result.error || result.operator_note || "Decision recorded.");
    }
  }

  function applyPromoteOutcome(result: FlowBPromoteDraftResponse) {
    if (result.status === "promoted") {
      const dry = result.dry_run ? " (dry-run — not moved)" : "";
      const already = result.already_promoted ? " Already promoted." : "";
      setOutcome(
        `Promoted to ready/${dry}.${already} Flow A eligible — does not publish blog or LinkedIn. No second mandatory LinkedIn review gate. ` +
          (result.operator_note || ""),
      );
    } else {
      setOutcome(result.error || result.operator_note || "Promote failed.");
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

  return (
    <section
      className="drafts-ia-work-area"
      data-testid="work-area-drafts-ia"
      aria-label="Drafts IA"
    >
      <header className="drafts-ia-header">
        <h2>Drafts IA</h2>
        <p className="meta" data-testid="flow-b-drafts-scope-note">
          Approving and promoting the blog draft is the mandatory Flow B human
          gate onto the Flow A path. Promote moves an approved draft to ready/
          (Flow A eligible) — it does not publish blog or LinkedIn and does not
          require a second mandatory LinkedIn review gate. Offline file edits
          remain out of band; there is no revision-history CMS or mandatory
          edit-apply loop.
        </p>
      </header>

      {needsReauth && (
        <p className="note">
          Sign in to load drafts.{" "}
          <button
            type="button"
            data-testid="flow-b-drafts-sign-in"
            onClick={() => void signIn()}
          >
            Sign in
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
          No pending draft «{draftNotFoundId}» in the loaded list.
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
          <div className="drawer-actions">
            <button
              type="button"
              className="secondary"
              data-testid="flow-b-drafts-refresh"
              disabled={loading}
              onClick={() => void loadList()}
            >
              Refresh
            </button>
          </div>
          {loading && drafts.length === 0 && (
            <p className="note" data-testid="flow-b-drafts-loading">
              Loading…
            </p>
          )}
          {!loading && drafts.length === 0 && (
            <div className="drafts-ia-empty" data-testid="flow-b-drafts-empty">
              <p className="drafts-ia-empty-title">No pending AI drafts</p>
              <p className="meta">
                When Flow B generates drafts they appear here for approve /
                reject / promote. Next safe step: check Gap settings under
                Sistema if weekly gap runs should produce drafts — Drafts IA
                does not require Tools overflow.
              </p>
              <button
                type="button"
                className="secondary"
                data-testid="drafts-ia-open-sistema"
                onClick={() => setActiveWorkArea("sistema")}
              >
                Open Sistema
              </button>
            </div>
          )}
          <ul>
            {drafts.map((draft) => (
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
              Back to list
            </button>
          ) : null}

          {!detail && !loading && !selectedDraftId && (
            <p className="note">Select a draft to review.</p>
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
                  <dt>Topic</dt>
                  <dd>{detail.topic_id || "—"}</dd>
                </div>
                <div>
                  <dt>Thesis</dt>
                  <dd>{detail.thesis || "—"}</dd>
                </div>
                <div>
                  <dt>Referent positioning</dt>
                  <dd>{detail.referent_positioning || "—"}</dd>
                </div>
                <div>
                  <dt>Rationale</dt>
                  <dd>{detail.rationale || "—"}</dd>
                </div>
                {detail.target_week && (
                  <div data-testid="flow-b-drafts-gap-week">
                    <dt>Gap week</dt>
                    <dd>{detail.target_week}</dd>
                  </div>
                )}
                {detail.empty_days && detail.empty_days.length > 0 && (
                  <div data-testid="flow-b-drafts-empty-days">
                    <dt>Empty days</dt>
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
                    Open calendar context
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
                    Mutations use the shell {dryRunDefault ? "Dry-run" : "Commit"}{" "}
                    mode.
                  </p>
                  {canApproveReject && (
                    <label className="field">
                      Reject reason (optional)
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
                        Approve
                      </button>
                    )}
                    {canPromote && (
                      <button
                        type="button"
                        data-testid="flow-b-drafts-promote"
                        disabled={!canMutate || mutating}
                        onClick={() => void onPromote()}
                      >
                        Promote to ready/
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
                        Reject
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
                  Rejected / blocked
                  {detail.rejection_reason
                    ? `: ${detail.rejection_reason}`
                    : ""}
                  . Not publishable — not promoted to ready/.
                </p>
              )}
              {detail.status === "approved" && (
                <p
                  className="note"
                  data-testid="flow-b-drafts-approved-not-promoted"
                  role="status"
                >
                  Approved but not promoted — not Flow A eligible until Promote
                  moves the package to blog-posts/ready/. No second mandatory
                  LinkedIn review gate after promotion.
                </p>
              )}
            </>
          )}
          {selected && !detail && loading ? (
            <p className="note">Loading draft…</p>
          ) : null}
        </section>
      </div>
    </section>
  );
}
