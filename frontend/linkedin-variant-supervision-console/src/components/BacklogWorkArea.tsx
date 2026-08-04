/**
 * US-112 — Backlog first-class list/detail work area (editorial content backlog).
 * Optional enrichment only: save ≠ LinkedIn publish and ≠ Flow B trigger.
 */
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { ApiError } from "../api/errors";
import { explainErrorCodes } from "../api/errors";
import type {
  BacklogFormat,
  BacklogPriority,
  BacklogStatus,
  EditorialContentBacklogItem,
  EditorialContentBacklogWriteRequest,
  LinkedInDerivativeNote,
} from "../api/types";
import {
  monthCursorFromDayKey,
  sundayLocalWeekStart,
} from "../models/dateHelpers";
import { useSupervisionStore } from "../models/store";

const FORMATS: BacklogFormat[] = ["blog", "linkedin", "both"];
const PRIORITIES: BacklogPriority[] = ["low", "medium", "high"];
const STATUSES: BacklogStatus[] = [
  "idea",
  "planned",
  "in_progress",
  "done",
  "dropped",
];

function emptyForm(): EditorialContentBacklogWriteRequest {
  return {
    topic: "",
    audience: "",
    objective: "",
    format: "both",
    priority: "medium",
    status: "idea",
    target_date: "",
    linkedin_derivatives: [
      { audience_hint: "", format_hint: "", notes: "" },
    ],
    depends_on_item_ids: [],
  };
}

function formFromItem(
  item: EditorialContentBacklogItem,
): EditorialContentBacklogWriteRequest {
  return {
    topic: item.topic,
    audience: item.audience,
    objective: item.objective,
    format: item.format,
    priority: item.priority,
    status: item.status,
    target_date: item.target_date ?? "",
    linkedin_derivatives:
      item.linkedin_derivatives.length > 0
        ? item.linkedin_derivatives.map((d) => ({ ...d }))
        : [{ audience_hint: "", format_hint: "", notes: "" }],
    depends_on_item_ids: [...(item.depends_on_item_ids ?? [])],
    queue_rank: item.queue_rank,
    expected_row_version: item.row_version,
  };
}

function formatApiError(err: unknown): string {
  const apiErr = err as ApiError | undefined;
  if (apiErr?.codes?.length) {
    const explained = explainErrorCodes(apiErr.codes);
    if (explained && !explained.startsWith("Request failed without")) {
      return explained;
    }
  }
  if (apiErr?.kind === "validation") {
    return apiErr.message || "Validation failed.";
  }
  if (apiErr?.kind === "unauthorized" || apiErr?.kind === "auth_missing") {
    return "Sign in required to load or save the content backlog.";
  }
  if (apiErr?.kind === "forbidden" || apiErr?.kind === "mutation_denied") {
    return "This session cannot create or edit backlog items.";
  }
  if (apiErr?.message) {
    return apiErr.message;
  }
  return "Unable to load or save the content backlog.";
}

function dependencyLabels(
  item: EditorialContentBacklogItem,
  allItems: EditorialContentBacklogItem[],
): string {
  const ids = item.depends_on_item_ids ?? [];
  if (ids.length === 0) {
    return "none";
  }
  const byId = new Map(allItems.map((row) => [row.item_id, row.topic]));
  return ids.map((id) => byId.get(id) ?? id).join(", ");
}

type BacklogFilterState = {
  status: "all" | BacklogStatus;
  priority: "all" | BacklogPriority;
  targetDate: string;
};

const DEFAULT_FILTERS: BacklogFilterState = {
  status: "all",
  priority: "all",
  targetDate: "",
};

export function BacklogWorkArea() {
  const {
    canMutate,
    sessionState,
    signIn,
    client,
    selectedBacklogItemId,
    setSelectedBacklogItemId,
    setActiveWorkArea,
    setActiveView,
    setWeekCursor,
    setMonthCursor,
    setSelectedDayKey,
    openDayAgenda,
  } = useSupervisionStore();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [items, setItems] = useState<EditorialContentBacklogItem[]>([]);
  const [mode, setMode] = useState<"list" | "create" | "edit">("list");
  const [form, setForm] =
    useState<EditorialContentBacklogWriteRequest>(emptyForm());
  const [filters, setFilters] = useState<BacklogFilterState>(DEFAULT_FILTERS);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [itemNotFoundId, setItemNotFoundId] = useState<string | null>(null);

  const needsReauth =
    sessionState === "anonymous" ||
    sessionState === "expired" ||
    sessionState === "forbidden";

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.listEditorialContentBacklog();
      setItems(response.items);
      if (
        selectedBacklogItemId &&
        !response.items.some((row) => row.item_id === selectedBacklogItemId)
      ) {
        setItemNotFoundId(selectedBacklogItemId);
        setSelectedBacklogItemId(null);
      } else {
        setItemNotFoundId(null);
      }
    } catch (err) {
      setItems([]);
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, [client, selectedBacklogItemId, setSelectedBacklogItemId]);

  useEffect(() => {
    if (sessionState !== "authenticated") {
      return;
    }
    setOutcome(null);
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load on mount / session
  }, [sessionState]);

  useEffect(() => {
    if (!selectedBacklogItemId) {
      return;
    }
    const found = items.find((row) => row.item_id === selectedBacklogItemId);
    if (!found) {
      return;
    }
    setMode("edit");
    setForm(formFromItem(found));
    setMobileShowDetail(true);
  }, [selectedBacklogItemId, items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filters.status !== "all" && item.status !== filters.status) {
        return false;
      }
      if (filters.priority !== "all" && item.priority !== filters.priority) {
        return false;
      }
      if (
        filters.targetDate.trim() &&
        (item.target_date ?? "") !== filters.targetDate.trim()
      ) {
        return false;
      }
      return true;
    });
  }, [items, filters]);

  function startCreate() {
    setMode("create");
    setSelectedBacklogItemId(null);
    setForm(emptyForm());
    setError(null);
    setOutcome(null);
    setMobileShowDetail(true);
    setItemNotFoundId(null);
  }

  function startEdit(item: EditorialContentBacklogItem) {
    setMode("edit");
    setSelectedBacklogItemId(item.item_id);
    setForm(formFromItem(item));
    setError(null);
    setOutcome(null);
    setMobileShowDetail(true);
    setItemNotFoundId(null);
  }

  function backToList() {
    setMode("list");
    setSelectedBacklogItemId(null);
    setForm(emptyForm());
    setError(null);
    setMobileShowDetail(false);
  }

  function updateDerivative(
    index: number,
    patch: Partial<LinkedInDerivativeNote>,
  ) {
    const next = [...(form.linkedin_derivatives ?? [])];
    next[index] = { ...next[index], ...patch };
    setForm({ ...form, linkedin_derivatives: next });
  }

  function toggleDependency(itemId: string) {
    const current = new Set(form.depends_on_item_ids ?? []);
    if (current.has(itemId)) {
      current.delete(itemId);
    } else {
      current.add(itemId);
    }
    setForm({ ...form, depends_on_item_ids: Array.from(current) });
  }

  async function moveItem(itemId: string, direction: "earlier" | "later") {
    if (!canMutate || reordering) {
      return;
    }
    const index = items.findIndex((row) => row.item_id === itemId);
    if (index < 0) {
      return;
    }
    const swapWith = direction === "earlier" ? index - 1 : index + 1;
    if (swapWith < 0 || swapWith >= items.length) {
      return;
    }
    const ordered = items.map((row) => row.item_id);
    const tmp = ordered[index];
    ordered[index] = ordered[swapWith];
    ordered[swapWith] = tmp;
    setReordering(true);
    setError(null);
    setOutcome(null);
    try {
      const response = await client.reorderEditorialContentBacklog({
        ordered_item_ids: ordered,
      });
      setItems(response.items);
      setOutcome(
        direction === "earlier"
          ? "Moved item earlier in the queue."
          : "Moved item later in the queue.",
      );
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setReordering(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canMutate) {
      setError("Sign in with write permission to save backlog items.");
      return;
    }
    setSaving(true);
    setError(null);
    setOutcome(null);
    const payload: EditorialContentBacklogWriteRequest = {
      ...form,
      target_date: form.target_date?.trim() ? form.target_date.trim() : null,
      linkedin_derivatives: (form.linkedin_derivatives ?? []).filter(
        (d) =>
          d.audience_hint.trim() || d.format_hint.trim() || d.notes.trim(),
      ),
      depends_on_item_ids: form.depends_on_item_ids ?? [],
    };
    try {
      if (mode === "edit" && selectedBacklogItemId) {
        await client.updateEditorialContentBacklogItem(
          selectedBacklogItemId,
          payload,
        );
        setOutcome("Backlog item updated.");
      } else {
        await client.createEditorialContentBacklogItem(payload);
        setOutcome("Backlog item created.");
      }
      setMode("list");
      setSelectedBacklogItemId(null);
      setForm(emptyForm());
      setMobileShowDetail(false);
      await loadList();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSaving(false);
    }
  }

  function openCalendarForTargetDate(targetDate: string | null | undefined) {
    if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      return;
    }
    setActiveWorkArea("calendario");
    setActiveView("month");
    setWeekCursor({ weekStartKey: sundayLocalWeekStart(targetDate) });
    setMonthCursor(monthCursorFromDayKey(targetDate));
    setSelectedDayKey(targetDate);
    openDayAgenda(targetDate);
  }

  const dependencyCandidates = items.filter(
    (item) => item.item_id !== selectedBacklogItemId,
  );

  const showDetail = mode === "create" || mode === "edit";

  return (
    <section
      className="backlog-work-area"
      data-testid="work-area-backlog"
      aria-label="Backlog"
    >
      <header className="backlog-header">
        <h2>Backlog</h2>
        <p className="meta" data-testid="content-backlog-optional-note">
          Optional hand-curated topic queue. Saving here does not publish to
          LinkedIn and does not start Flow B discovery or gap trigger. Flow B
          still runs when this backlog is empty. Dependencies and queue order
          are planning metadata only.
        </p>
      </header>

      {needsReauth && (
        <p className="note" data-testid="content-backlog-reauth-note">
          Sign in required to load or save backlog items.{" "}
          <button
            type="button"
            data-testid="content-backlog-sign-in"
            onClick={() => void signIn()}
          >
            Sign in
          </button>
        </p>
      )}

      {error && (
        <p className="form-error" role="alert" data-testid="content-backlog-error">
          {error}
        </p>
      )}

      {outcome && (
        <p className="note" data-testid="content-backlog-outcome">
          {outcome}
        </p>
      )}

      {itemNotFoundId ? (
        <div
          className="backlog-not-found"
          data-testid="backlog-not-found"
          role="status"
        >
          No backlog item «{itemNotFoundId}» in the loaded list.
        </div>
      ) : null}

      <div className="backlog-filters" data-testid="backlog-filters">
        <label className="backlog-filter-field">
          <span className="meta">Status</span>
          <select
            data-testid="backlog-filter-status"
            value={filters.status}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                status: e.target.value as BacklogFilterState["status"],
              }))
            }
          >
            <option value="all">All</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="backlog-filter-field">
          <span className="meta">Priority</span>
          <select
            data-testid="backlog-filter-priority"
            value={filters.priority}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                priority: e.target.value as BacklogFilterState["priority"],
              }))
            }
          >
            <option value="all">All</option>
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="backlog-filter-field">
          <span className="meta">Target date</span>
          <input
            type="date"
            data-testid="backlog-filter-date"
            value={filters.targetDate}
            onChange={(e) =>
              setFilters((f) => ({ ...f, targetDate: e.target.value }))
            }
          />
        </label>
        <button
          type="button"
          className="secondary"
          data-testid="backlog-filter-clear"
          onClick={() => setFilters(DEFAULT_FILTERS)}
        >
          Clear filters
        </button>
      </div>

      <div className="backlog-layout">
        <div
          className={
            mobileShowDetail && showDetail
              ? "backlog-list-pane backlog-list-hidden-mobile"
              : "backlog-list-pane"
          }
          data-testid="content-backlog-list-panel"
        >
          <div className="drawer-actions content-backlog-list-actions">
            <button
              type="button"
              data-testid="content-backlog-new-btn"
              disabled={!canMutate}
              onClick={startCreate}
            >
              New item
            </button>
            <button
              type="button"
              className="secondary"
              data-testid="content-backlog-refresh"
              disabled={loading}
              onClick={() => void loadList()}
            >
              Refresh
            </button>
          </div>

          {loading && mode === "list" && (
            <p className="note" data-testid="content-backlog-loading">
              Loading backlog…
            </p>
          )}

          {!loading && items.length === 0 ? (
            <div className="backlog-empty" data-testid="content-backlog-empty">
              <p className="backlog-empty-title">No backlog items yet</p>
              <p className="meta">
                Create a hand-curated topic when you want planning metadata —
                this is not required for Flow B and does not block discovery.
              </p>
              <button
                type="button"
                data-testid="backlog-empty-create"
                disabled={!canMutate}
                onClick={startCreate}
              >
                Create first item
              </button>
            </div>
          ) : null}

          {!loading && items.length > 0 && filtered.length === 0 ? (
            <div className="backlog-empty" data-testid="backlog-filter-empty">
              <p className="backlog-empty-title">No items match filters</p>
              <button
                type="button"
                className="secondary"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Clear filters
              </button>
            </div>
          ) : null}

          {filtered.length > 0 ? (
            <ul className="content-backlog-list" data-testid="content-backlog-list">
              {filtered.map((item) => {
                const index = items.findIndex(
                  (row) => row.item_id === item.item_id,
                );
                return (
                  <li key={item.item_id}>
                    <div className="content-backlog-list-row">
                      <button
                        type="button"
                        className={
                          item.item_id === selectedBacklogItemId
                            ? "content-backlog-list-item is-selected"
                            : "content-backlog-list-item"
                        }
                        data-testid={`content-backlog-item-${item.item_id}`}
                        onClick={() => startEdit(item)}
                      >
                        <strong>{item.topic}</strong>
                        <span>
                          {item.status} · {item.priority} · {item.format} ·
                          rank {item.queue_rank}
                        </span>
                        <span>
                          Depends on: {dependencyLabels(item, items)}
                        </span>
                        <span>
                          {item.audience} · {item.objective.slice(0, 80)}
                          {item.objective.length > 80 ? "…" : ""}
                        </span>
                        {item.target_date ? (
                          <span>Target: {item.target_date}</span>
                        ) : null}
                      </button>
                      <div className="content-backlog-rank-actions">
                        <button
                          type="button"
                          className="secondary"
                          data-testid={`content-backlog-move-earlier-${item.item_id}`}
                          disabled={!canMutate || reordering || index <= 0}
                          onClick={() => void moveItem(item.item_id, "earlier")}
                        >
                          Earlier
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          data-testid={`content-backlog-move-later-${item.item_id}`}
                          disabled={
                            !canMutate ||
                            reordering ||
                            index < 0 ||
                            index >= items.length - 1
                          }
                          onClick={() => void moveItem(item.item_id, "later")}
                        >
                          Later
                        </button>
                        {item.target_date ? (
                          <button
                            type="button"
                            className="secondary"
                            data-testid={`backlog-open-calendar-${item.item_id}`}
                            onClick={() =>
                              openCalendarForTargetDate(item.target_date)
                            }
                          >
                            Calendar
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        {showDetail ? (
          <div
            className={
              mobileShowDetail
                ? "backlog-detail-pane backlog-detail-visible"
                : "backlog-detail-pane"
            }
          >
            {mobileShowDetail ? (
              <button
                type="button"
                className="secondary backlog-back"
                data-testid="backlog-back"
                onClick={backToList}
                disabled={saving}
              >
                Back to list
              </button>
            ) : null}
            <form
              className="gap-settings-form content-backlog-form"
              data-testid="content-backlog-form"
              onSubmit={(e) => void onSubmit(e)}
            >
              <p className="meta-line">
                {mode === "edit" ? "Edit backlog item" : "Create backlog item"}
              </p>

              <label className="field">
                <span>Topic</span>
                <input
                  type="text"
                  data-testid="content-backlog-topic"
                  value={form.topic}
                  disabled={!canMutate || saving}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  required
                />
              </label>

              <label className="field">
                <span>Audience</span>
                <input
                  type="text"
                  data-testid="content-backlog-audience"
                  value={form.audience}
                  disabled={!canMutate || saving}
                  onChange={(e) =>
                    setForm({ ...form, audience: e.target.value })
                  }
                  required
                />
              </label>

              <label className="field">
                <span>Objective</span>
                <textarea
                  data-testid="content-backlog-objective"
                  value={form.objective}
                  disabled={!canMutate || saving}
                  onChange={(e) =>
                    setForm({ ...form, objective: e.target.value })
                  }
                  required
                  rows={3}
                />
              </label>

              <label className="field">
                <span>Format</span>
                <select
                  data-testid="content-backlog-format"
                  value={form.format}
                  disabled={!canMutate || saving}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      format: e.target.value as BacklogFormat,
                    })
                  }
                >
                  {FORMATS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Priority</span>
                <select
                  data-testid="content-backlog-priority"
                  value={form.priority}
                  disabled={!canMutate || saving}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value as BacklogPriority,
                    })
                  }
                >
                  {PRIORITIES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Status</span>
                <select
                  data-testid="content-backlog-status"
                  value={form.status}
                  disabled={!canMutate || saving}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as BacklogStatus,
                    })
                  }
                >
                  {STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Target date (optional YYYY-MM-DD)</span>
                <input
                  type="text"
                  data-testid="content-backlog-target-date"
                  value={form.target_date ?? ""}
                  disabled={!canMutate || saving}
                  onChange={(e) =>
                    setForm({ ...form, target_date: e.target.value })
                  }
                  placeholder="2026-08-01"
                />
              </label>

              {form.target_date &&
              /^\d{4}-\d{2}-\d{2}$/.test(String(form.target_date)) ? (
                <button
                  type="button"
                  className="secondary"
                  data-testid="backlog-detail-open-calendar"
                  onClick={() =>
                    openCalendarForTargetDate(String(form.target_date))
                  }
                >
                  Open calendar for target date
                </button>
              ) : null}

              <fieldset
                className="content-backlog-dependencies"
                data-testid="content-backlog-dependencies"
              >
                <legend>Depends on (optional)</legend>
                <p className="note">
                  Planning dependencies only — does not gate Flow B or LinkedIn
                  publish.
                </p>
                {dependencyCandidates.length === 0 ? (
                  <p className="note" data-testid="content-backlog-deps-empty">
                    No other backlog items available to depend on yet.
                  </p>
                ) : (
                  <ul className="content-backlog-dep-checklist">
                    {dependencyCandidates.map((candidate) => {
                      const checked = (form.depends_on_item_ids ?? []).includes(
                        candidate.item_id,
                      );
                      return (
                        <li key={candidate.item_id}>
                          <label>
                            <input
                              type="checkbox"
                              data-testid={`content-backlog-dep-${candidate.item_id}`}
                              checked={checked}
                              disabled={!canMutate || saving}
                              onChange={() =>
                                toggleDependency(candidate.item_id)
                              }
                            />
                            <span>{candidate.topic}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </fieldset>

              <fieldset className="content-backlog-derivatives">
                <legend>LinkedIn derivative planning notes</legend>
                <p className="note">
                  Planning links only — does not package or publish LinkedIn
                  posts.
                </p>
                {(form.linkedin_derivatives ?? []).map((note, index) => (
                  <div
                    key={index}
                    className="content-backlog-derivative"
                    data-testid={`content-backlog-derivative-${index}`}
                  >
                    <label className="field">
                      <span>Audience hint</span>
                      <input
                        type="text"
                        data-testid={`content-backlog-derivative-audience-${index}`}
                        value={note.audience_hint}
                        disabled={!canMutate || saving}
                        onChange={(e) =>
                          updateDerivative(index, {
                            audience_hint: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="field">
                      <span>Format hint</span>
                      <input
                        type="text"
                        data-testid={`content-backlog-derivative-format-${index}`}
                        value={note.format_hint}
                        disabled={!canMutate || saving}
                        onChange={(e) =>
                          updateDerivative(index, {
                            format_hint: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="field">
                      <span>Notes</span>
                      <textarea
                        data-testid={`content-backlog-derivative-notes-${index}`}
                        value={note.notes}
                        disabled={!canMutate || saving}
                        rows={2}
                        onChange={(e) =>
                          updateDerivative(index, { notes: e.target.value })
                        }
                      />
                    </label>
                  </div>
                ))}
              </fieldset>

              <div className="drawer-actions backlog-primary-actions">
                <button
                  type="button"
                  className="secondary"
                  data-testid="content-backlog-cancel-edit"
                  onClick={backToList}
                  disabled={saving}
                >
                  Back
                </button>
                <button
                  type="submit"
                  data-testid="content-backlog-save"
                  disabled={!canMutate || saving}
                >
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="backlog-detail-placeholder meta">
            Select an item or create one to edit planning fields.
          </div>
        )}
      </div>
    </section>
  );
}
