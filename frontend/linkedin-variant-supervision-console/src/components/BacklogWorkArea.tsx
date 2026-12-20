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

const FORMAT_LABEL: Record<BacklogFormat, string> = {
  blog: "Blog",
  linkedin: "LinkedIn",
  both: "Blog + LinkedIn",
};

const PRIORITY_LABEL: Record<BacklogPriority, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
};

const STATUS_LABEL: Record<BacklogStatus, string> = {
  idea: "Idea",
  planned: "Planificada",
  in_progress: "En progreso",
  done: "Terminada",
  dropped: "Descartada",
};

function formatLabel(value: string): string {
  return FORMAT_LABEL[value as BacklogFormat] ?? value;
}

function priorityLabel(value: string): string {
  return PRIORITY_LABEL[value as BacklogPriority] ?? value;
}

function statusLabel(value: string): string {
  return STATUS_LABEL[value as BacklogStatus] ?? value;
}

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
    return apiErr.message || "La validación falló.";
  }
  if (apiErr?.kind === "unauthorized" || apiErr?.kind === "auth_missing") {
    return "Inicia sesión para cargar o guardar la reserva editorial.";
  }
  if (apiErr?.kind === "forbidden" || apiErr?.kind === "mutation_denied") {
    return "Esta sesión no puede crear ni editar elementos de reserva.";
  }
  if (apiErr?.message) {
    return apiErr.message;
  }
  return "No se pudo cargar o guardar la reserva editorial.";
}

function dependencyLabels(
  item: EditorialContentBacklogItem,
  allItems: EditorialContentBacklogItem[],
): string {
  const ids = item.depends_on_item_ids ?? [];
  if (ids.length === 0) {
    return "Sin dependencias";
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
  const backlogCounts = useMemo(
    () => ({
      total: items.length,
      ready: items.filter((item) => item.status === "ready").length,
      highPriority: items.filter((item) => item.priority === "high").length,
      filtered: filtered.length,
    }),
    [items, filtered],
  );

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
          ? "Tema movido hacia arriba."
          : "Tema movido hacia abajo.",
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
      setError("Inicia sesión con permisos de escritura para guardar.");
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
        setOutcome("Tema actualizado.");
      } else {
        await client.createEditorialContentBacklogItem(payload);
        setOutcome("Tema creado.");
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
      className="grid min-w-0 gap-4"
      data-testid="work-area-backlog"
      aria-label="Reserva editorial"
    >
      <header className="grid min-w-0 gap-2 rounded-panel border border-accent/30 bg-accent/[0.06] p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <h2 className="text-2xl font-black text-ink">Reserva editorial</h2>
        <p className="m-0 max-w-4xl text-sm text-muted" data-testid="content-backlog-optional-note">
          Cola curada de temas. Guardar aquí no publica en LinkedIn ni dispara
          Flow B; solo organiza intención editorial, dependencias y prioridad.
        </p>
      </header>

      {needsReauth && (
        <p className="note" data-testid="content-backlog-reauth-note">
          Inicia sesión para cargar o guardar la reserva editorial.{" "}
          <button
            type="button"
            data-testid="content-backlog-sign-in"
            onClick={() => void signIn()}
          >
            Iniciar sesión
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
          className="rounded-control border border-warning/50 bg-warning-soft p-3 text-sm font-bold text-warning"
          data-testid="backlog-not-found"
          role="status"
        >
          No se encontró «{itemNotFoundId}» en la lista cargada.
        </div>
      ) : null}

      <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-4" data-testid="backlog-summary">
        <div className="grid gap-1 rounded-control border border-border bg-surface-raised p-3">
          <span className="meta">Temas en reserva</span>
          <strong data-testid="backlog-count-total">{backlogCounts.total}</strong>
        </div>
        <div className="grid gap-1 rounded-control border border-border bg-surface-raised p-3">
          <span className="meta">Listos para producir</span>
          <strong data-testid="backlog-count-ready">{backlogCounts.ready}</strong>
        </div>
        <div className="grid gap-1 rounded-control border border-border bg-surface-raised p-3">
          <span className="meta">Prioridad alta</span>
          <strong data-testid="backlog-count-high">{backlogCounts.highPriority}</strong>
        </div>
        <div className="grid gap-1 rounded-control border border-border bg-surface-raised p-3">
          <span className="meta">Vista actual</span>
          <strong data-testid="backlog-count-filtered">{backlogCounts.filtered}</strong>
        </div>
      </div>

      <div className="grid min-w-0 gap-3 rounded-panel border border-border bg-surface p-4 md:grid-cols-2 xl:grid-cols-[repeat(4,minmax(10rem,1fr))_auto]" data-testid="backlog-filters">
        <label className="grid min-w-0 gap-1">
          <span className="meta">Estado</span>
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
            <option value="all">Todos</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1">
          <span className="meta">Prioridad</span>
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
            <option value="all">Todas</option>
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {PRIORITY_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1">
          <span className="meta">Fecha objetivo</span>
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
          className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
          data-testid="backlog-filter-clear"
          onClick={() => setFilters(DEFAULT_FILTERS)}
        >
                Limpiar filtros
        </button>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(18rem,0.9fr)_minmax(0,1.55fr)]">
        <div
          className={
            mobileShowDetail && showDetail
              ? "min-w-0 hidden xl:block"
              : "min-w-0"
          }
          data-testid="content-backlog-list-panel"
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="content-backlog-new-btn"
              disabled={!canMutate}
              onClick={startCreate}
            >
              Nuevo tema
            </button>
            <button
              type="button"
              className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
              data-testid="content-backlog-refresh"
              disabled={loading}
              onClick={() => void loadList()}
            >
              Actualizar
            </button>
          </div>

          {loading && mode === "list" && (
            <p className="note" data-testid="content-backlog-loading">
              Cargando reserva…
            </p>
          )}

          {!loading && items.length === 0 ? (
            <div className="rounded-control border border-dashed border-border p-4" data-testid="content-backlog-empty">
              <p className="m-0 text-lg font-black text-ink">Aún no hay temas</p>
              <p className="meta">
                Crea un tema curado cuando quieras dejar intención editorial,
                dependencias y prioridad. No bloquea Flow B.
              </p>
              <button
                type="button"
                data-testid="backlog-empty-create"
                disabled={!canMutate}
                onClick={startCreate}
              >
                Crear primer tema
              </button>
            </div>
          ) : null}

          {!loading && items.length > 0 && filtered.length === 0 ? (
            <div className="rounded-control border border-dashed border-border p-4" data-testid="backlog-filter-empty">
              <p className="m-0 text-lg font-black text-ink">Ningún tema coincide con los filtros</p>
              <button
                type="button"
                className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Limpiar filtros
              </button>
            </div>
          ) : null}

          {filtered.length > 0 ? (
            <ul className="m-0 grid list-none gap-3 p-0" data-testid="content-backlog-list">
              {filtered.map((item) => {
                const index = items.findIndex(
                  (row) => row.item_id === item.item_id,
                );
                return (
                  <li key={item.item_id}>
                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2">
                      <button
                        type="button"
                        className={
                          item.item_id === selectedBacklogItemId
                            ? "min-w-0 w-full rounded-control border border-accent bg-accent/[0.12] p-3 text-left"
                            : "min-w-0 w-full rounded-control border border-border bg-surface-raised p-3 text-left"
                        }
                        data-testid={`content-backlog-item-${item.item_id}`}
                        onClick={() => startEdit(item)}
                      >
                        <strong className="block break-words text-ink">{item.topic}</strong>
                        <span className="mt-1 block break-words text-xs text-muted">
                          {statusLabel(item.status)} · {priorityLabel(item.priority)} · {formatLabel(item.format)} ·
                          orden {item.queue_rank}
                        </span>
                        <span className="mt-1 block break-words text-xs text-muted">
                          Depende de: {dependencyLabels(item, items)}
                        </span>
                        <span className="mt-1 block break-words text-xs text-muted">
                          {item.audience} · {item.objective.slice(0, 80)}
                          {item.objective.length > 80 ? "…" : ""}
                        </span>
                        {item.target_date ? (
                          <span className="mt-1 block break-words text-xs text-muted">Fecha objetivo: {item.target_date}</span>
                        ) : null}
                      </button>
                      <div className="grid min-w-[6.5rem] gap-2">
                        <button
                          type="button"
                          className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
                          data-testid={`content-backlog-move-earlier-${item.item_id}`}
                          disabled={!canMutate || reordering || index <= 0}
                          onClick={() => void moveItem(item.item_id, "earlier")}
                        >
                          Subir
                        </button>
                        <button
                          type="button"
                          className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
                          data-testid={`content-backlog-move-later-${item.item_id}`}
                          disabled={
                            !canMutate ||
                            reordering ||
                            index < 0 ||
                            index >= items.length - 1
                          }
                          onClick={() => void moveItem(item.item_id, "later")}
                        >
                          Bajar
                        </button>
                        {item.target_date ? (
                          <button
                            type="button"
                            className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
                            data-testid={`backlog-open-calendar-${item.item_id}`}
                            onClick={() =>
                              openCalendarForTargetDate(item.target_date)
                            }
                          >
                            Calendario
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
                ? "grid min-w-0 gap-4 rounded-panel border border-border bg-surface p-4"
                : "grid min-w-0 gap-4 rounded-panel border border-border bg-surface p-4"
            }
          >
            {mobileShowDetail ? (
              <button
                type="button"
                className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
                data-testid="backlog-back"
                onClick={backToList}
                disabled={saving}
              >
                Volver a la lista
              </button>
            ) : null}
            <form
              className="content-backlog-form grid min-w-0 gap-3 md:grid-cols-2"
              data-testid="content-backlog-form"
              onSubmit={(e) => void onSubmit(e)}
            >
              <p className="col-span-full text-xs font-black uppercase tracking-wide text-muted">
                {mode === "edit" ? "Editar tema" : "Crear tema"}
              </p>

              <label className="grid gap-1 text-sm font-bold text-muted">
                <span>Tema</span>
                <input
                  type="text"
                  data-testid="content-backlog-topic"
                  value={form.topic}
                  disabled={!canMutate || saving}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  required
                />
              </label>

              <label className="grid gap-1 text-sm font-bold text-muted">
                <span>Audiencia</span>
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

              <label className="col-span-full grid gap-1 text-sm font-bold text-muted">
                <span>Objetivo</span>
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

              <label className="grid gap-1 text-sm font-bold text-muted">
                <span>Formato</span>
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
                      {FORMAT_LABEL[value]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1 text-sm font-bold text-muted">
                <span>Prioridad</span>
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
                      {PRIORITY_LABEL[value]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1 text-sm font-bold text-muted">
                <span>Estado</span>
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
                      {STATUS_LABEL[value]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1 text-sm font-bold text-muted">
                <span>Fecha objetivo (opcional YYYY-MM-DD)</span>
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
                  className="col-span-full rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
                  data-testid="backlog-detail-open-calendar"
                  onClick={() =>
                    openCalendarForTargetDate(String(form.target_date))
                  }
                >
                  Abrir fecha en calendario
                </button>
              ) : null}

              <fieldset
                className="col-span-full grid gap-2 rounded-control border border-border p-3"
                data-testid="content-backlog-dependencies"
              >
                <legend>Depende de (opcional)</legend>
                <p className="note">
                  Dependencias de planificación. No bloquean Flow B ni LinkedIn.
                </p>
                {dependencyCandidates.length === 0 ? (
                  <p className="note" data-testid="content-backlog-deps-empty">
                    Aún no hay otros temas disponibles.
                  </p>
                ) : (
                  <ul className="m-0 grid list-none gap-2 p-0">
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

              <fieldset className="col-span-full grid gap-2 rounded-control border border-border p-3">
                <legend>Notas para derivados de LinkedIn</legend>
                <p className="note">
                  Son notas de planificación; no generan ni publican posts.
                </p>
                {(form.linkedin_derivatives ?? []).map((note, index) => (
                  <div
                    key={index}
                    className="grid gap-3 rounded-control border border-border p-3"
                    data-testid={`content-backlog-derivative-${index}`}
                  >
                    <label className="grid gap-1 text-sm font-bold text-muted">
                      <span>Audiencia sugerida</span>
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
                    <label className="grid gap-1 text-sm font-bold text-muted">
                      <span>Formato sugerido</span>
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
                    <label className="grid gap-1 text-sm font-bold text-muted">
                      <span>Notas</span>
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

              <div className="backlog-primary-actions col-span-full flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
                  data-testid="content-backlog-cancel-edit"
                  onClick={backToList}
                  disabled={saving}
                >
                  Volver
                </button>
                <button
                  type="submit"
                  data-testid="content-backlog-save"
                  disabled={!canMutate || saving}
                >
                  {saving ? "Guardando…" : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="rounded-panel border border-dashed border-border p-4 text-sm text-muted">
            Selecciona un tema o crea uno para editar la planificación.
          </div>
        )}
      </div>
    </section>
  );
}
