/**
 * US-108 — Artículos list + detail administration.
 * US-113 — Markdown upload primary action.
 */
import { useEffect, useMemo, useState } from "react";
import {
  buildArticleRecords,
  DEFAULT_ARTICLE_FILTERS,
  filterArticleRecords,
  type ArticleFilterState,
  type ArticleRecord,
} from "../models/articleAdministration";
import {
  localDayKey,
  monthCursorFromDayKey,
  sundayLocalWeekStart,
} from "../models/dateHelpers";
import { OPERATOR_ENTITY } from "../models/operatorLabels";
import { useSupervisionStore } from "../models/store";
import type { SupervisionApiClient } from "../api/client";
import type {
  DerivativeQueueActionResponse,
  DerivativeQueueItemDto,
} from "../api/types";
import { ArticleUploadModal } from "./ArticleUploadModal";
import { OperationalMessage, StatusBadge, type OperationalTone } from "./OperationalMessage";
import { Button, Panel, cn } from "./ui";

function toneForArticle(article: ArticleRecord): OperationalTone {
  if (article.requiresAttention) {
    return article.attentionLabel?.includes("Fallida") ? "danger" : "warning";
  }
  if (article.linkedInPackageScheduleLabel === "Publicada en LinkedIn") {
    return "success";
  }
  if (article.linkedInPackageScheduleLabel === "Programada") {
    return "info";
  }
  return "neutral";
}

export function ArticulosWorkArea() {
  const {
    scheduleSnapshot,
    snapshot,
    selectedArticleId,
    setSelectedArticleId,
    articleNotFoundId,
    setArticleNotFoundId,
    setActiveWorkArea,
    openEventModal,
    setSelectedDayKey,
    setWeekCursor,
    setMonthCursor,
    setActiveView,
    setSistemaRecoveryFocus,
    setSelectedRecoveryCampaignId,
    refreshAll,
    sessionState,
    loading,
    canMutate,
  } = useSupervisionStore();

  const [filters, setFilters] = useState<ArticleFilterState>(DEFAULT_ARTICLE_FILTERS);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [derivativeQueue, setDerivativeQueue] = useState<DerivativeQueueItemDto[]>([]);

  useEffect(() => {
    if (sessionState !== "authenticated") {
      return;
    }
    void refreshAll({ quiet: true, preserveActionBanner: true });
  }, [sessionState, refreshAll]);

  const { client } = useSupervisionStore();
  useEffect(() => {
    if (sessionState !== "authenticated") {
      setDerivativeQueue([]);
      return;
    }
    let cancelled = false;
    void client.getDerivativeQueue().then((response) => {
      if (!cancelled) setDerivativeQueue(response.items ?? []);
    }).catch(() => {
      if (!cancelled) setDerivativeQueue([]);
    });
    return () => {
      cancelled = true;
    };
  }, [client, sessionState]);

  const articles = useMemo(() => {
    const issues = [
      ...(scheduleSnapshot?.issues ?? []),
      ...(snapshot?.issues ?? []),
    ];
    return buildArticleRecords({
      scheduleItems: scheduleSnapshot?.items ?? [],
      issues,
    });
  }, [scheduleSnapshot, snapshot]);

  const filtered = useMemo(
    () => filterArticleRecords(articles, filters),
    [articles, filters],
  );

  const selected: ArticleRecord | null = useMemo(() => {
    if (!selectedArticleId) {
      return null;
    }
    return articles.find((a) => a.campaignId === selectedArticleId) ?? null;
  }, [articles, selectedArticleId]);

  const articleSummary = useMemo(
    () => ({
      total: articles.length,
      attention: articles.filter((a) => a.requiresAttention).length,
      scheduled: articles.filter((a) =>
        /Programada|En espera/.test(a.linkedInPackageScheduleLabel),
      ).length,
      live: articles.filter(
        (a) => a.linkedInPackageScheduleLabel === "Publicada en LinkedIn",
      ).length,
    }),
    [articles],
  );

  useEffect(() => {
    if (!selectedArticleId) {
      return;
    }
    if (loading) {
      return;
    }
    if (scheduleSnapshot == null) {
      return;
    }
    const found = articles.some((a) => a.campaignId === selectedArticleId);
    if (!found) {
      setArticleNotFoundId(selectedArticleId);
    } else {
      setArticleNotFoundId(null);
      setMobileShowDetail(true);
    }
  }, [
    selectedArticleId,
    articles,
    loading,
    scheduleSnapshot,
    setArticleNotFoundId,
  ]);

  useEffect(() => {
    setDiagnosticsOpen(false);
  }, [selectedArticleId]);

  function selectArticle(id: string) {
    setSelectedArticleId(id);
    setArticleNotFoundId(null);
    setMobileShowDetail(true);
  }

  function openPublication(itemId: string, scheduledAtUtc: string | null) {
    setActiveWorkArea("calendario");
    const day = localDayKey(scheduledAtUtc);
    if (day) {
      setActiveView("week");
      setWeekCursor({ weekStartKey: sundayLocalWeekStart(day) });
      setMonthCursor(monthCursorFromDayKey(day));
      setSelectedDayKey(day);
    }
    openEventModal(itemId, "week");
  }

  function openCalendarSlot(scheduledAtUtc: string | null) {
    setActiveWorkArea("calendario");
    const day = localDayKey(scheduledAtUtc);
    if (day) {
      setActiveView("week");
      setWeekCursor({ weekStartKey: sundayLocalWeekStart(day) });
      setMonthCursor(monthCursorFromDayKey(day));
      setSelectedDayKey(day);
    }
  }

  function openRecovery() {
    if (selected?.campaignId) {
      setSelectedRecoveryCampaignId(selected.campaignId);
    }
    setSistemaRecoveryFocus(true);
    setActiveWorkArea("sistema");
  }

  const detailClass =
    mobileShowDetail && selected
      ? "articulos-detail block min-w-0"
      : "articulos-detail hidden min-w-0 xl:block";

  return (
    <section
      className="articulos-work-area grid min-w-0 gap-3"
      data-testid="work-area-articulos"
      aria-label="Artículos"
    >
      <Panel className="articulos-header operational-hero">
        <div className="articulos-header-row flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="eyebrow">Artículos</p>
            <h2 className="text-2xl font-black text-ink">Artículos</h2>
            <p className="meta max-w-3xl">
              Cada {OPERATOR_ENTITY.article.toLowerCase()} agrupa el post del blog y
              sus {OPERATOR_ENTITY.linkedInPublication.toLowerCase()}s — sin jerga de
              campaña.
            </p>
          </div>
          <Button
            type="button"
            className="articulos-upload-primary"
            data-testid="articulos-upload-markdown"
            onClick={() => setUploadOpen(true)}
          >
            Subir Markdown
          </Button>
        </div>
      </Panel>

      <div className="articulos-summary operational-metric-grid grid grid-cols-2 gap-2 md:grid-cols-4" data-testid="articulos-operational-summary">
        <div className="rounded-control border border-border bg-surface px-3 py-2">
          <span className="block text-[0.68rem] font-black uppercase text-muted">Total</span>
          <strong className="text-xl font-black">{articleSummary.total}</strong>
        </div>
        <div className={cn("rounded-control border px-3 py-2", articleSummary.attention > 0 ? "metric-warning border-warning/50 bg-warning-soft" : "border-border bg-surface")}>
          <span className="block text-[0.68rem] font-black uppercase text-muted">Requieren atención</span>
          <strong className="text-xl font-black">{articleSummary.attention}</strong>
        </div>
        <div className="rounded-control border border-border bg-surface px-3 py-2">
          <span className="block text-[0.68rem] font-black uppercase text-muted">Programadas / espera</span>
          <strong className="text-xl font-black">{articleSummary.scheduled}</strong>
        </div>
        <div className="rounded-control border border-success/50 bg-success-soft px-3 py-2">
          <span className="block text-[0.68rem] font-black uppercase text-muted">LinkedIn live</span>
          <strong className="text-xl font-black">{articleSummary.live}</strong>
        </div>
      </div>

      <ArticleUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />

      <Panel className="articulos-filters grid grid-cols-1 gap-2 md:grid-cols-[minmax(12rem,1.4fr)_minmax(9rem,0.8fr)_minmax(8rem,0.7fr)_auto_minmax(8rem,0.7fr)_minmax(8rem,0.7fr)_auto] md:items-end" data-testid="articulos-filters">
        <label className="articulos-filter-field grid gap-1">
          <span className="meta">Buscar</span>
          <input
            type="search"
            data-testid="articulos-filter-title"
            placeholder="Título o ID técnico"
            value={filters.titleQuery}
            onChange={(e) =>
              setFilters((f) => ({ ...f, titleQuery: e.target.value }))
            }
          />
        </label>
        <label className="articulos-filter-field grid gap-1">
          <span className="meta">Estado</span>
          <select
            data-testid="articulos-filter-status"
            value={filters.status}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                status: e.target.value as ArticleFilterState["status"],
              }))
            }
          >
            <option value="all">Todos</option>
            <option value="blog_live">Publicada en blog</option>
            <option value="linkedin_live">Publicada en LinkedIn</option>
            <option value="scheduled">Programada</option>
            <option value="waiting">En espera de envío</option>
            <option value="failed">Fallida</option>
            <option value="blocked">Bloqueada</option>
            <option value="attention">Requiere atención</option>
          </select>
        </label>
        <label className="articulos-filter-field grid gap-1">
          <span className="meta">Origen</span>
          <select
            data-testid="articulos-filter-origin"
            value={filters.origin}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                origin: e.target.value as ArticleFilterState["origin"],
              }))
            }
          >
            <option value="all">Todos</option>
            <option value="flow_a">Flow A</option>
            <option value="flow_b_origin">Flow B-origin</option>
            <option value="unknown">Desconocido</option>
          </select>
        </label>
        <label className="articulos-filter-check flex min-h-touch items-center gap-2 text-sm font-bold text-muted">
          <input
            type="checkbox"
            data-testid="articulos-filter-attention"
            checked={filters.attentionRequiredOnly}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                attentionRequiredOnly: e.target.checked,
              }))
            }
          />
          Solo atención requerida
        </label>
        <label className="articulos-filter-field grid gap-1">
          <span className="meta">Desde (UTC)</span>
          <input
            type="date"
            data-testid="articulos-filter-date-from"
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                dateFromUtc: e.target.value
                  ? `${e.target.value}T00:00:00Z`
                  : null,
              }))
            }
          />
        </label>
        <label className="articulos-filter-field grid gap-1">
          <span className="meta">Hasta (UTC)</span>
          <input
            type="date"
            data-testid="articulos-filter-date-to"
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                dateToUtc: e.target.value
                  ? `${e.target.value}T23:59:59Z`
                  : null,
              }))
            }
          />
        </label>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          data-testid="articulos-refresh"
          onClick={() => void refreshAll()}
        >
          Actualizar
        </Button>
      </Panel>

      {articleNotFoundId ? (
        <div
          className="articulos-not-found rounded-panel border border-border bg-surface p-4 text-sm text-muted"
          data-testid="articulos-not-found"
          role="status"
        >
          No hay evidencia del {OPERATOR_ENTITY.article.toLowerCase()} con{" "}
          {OPERATOR_ENTITY.technicalId} «{articleNotFoundId}» en el rango
          cargado. No se inventa el registro.
        </div>
      ) : null}

      <div className="articulos-layout grid min-w-0 gap-3 xl:grid-cols-[minmax(28rem,0.9fr)_minmax(0,1.6fr)]">
        <div
          className={
            mobileShowDetail && selected
              ? "articulos-list hidden xl:block"
              : "articulos-list"
          }
          data-testid="articulos-list"
        >
          {filtered.length === 0 ? (
            <div
              className="articulos-empty rounded-panel border border-border bg-surface p-5"
              data-testid="articulos-empty"
            >
              <p className="articulos-empty-title">
                {articles.length === 0
                  ? "No hay artículos en el rango cargado"
                  : "Ningún artículo coincide con los filtros"}
              </p>
              <p className="meta">
                {articles.length === 0
                  ? "Revisa Inicio, Calendario o Actualizar. Esto no implica publicaciones en vivo."
                  : "Ajusta búsqueda, estado, origen o ventana de fechas."}
              </p>
            </div>
          ) : (
            <ul className="articulos-card-list grid gap-1.5">
              {filtered.map((rec) => (
                <li key={rec.campaignId}>
                  <button
                    type="button"
                    className={cn(
                      "articulos-card grid w-full min-w-0 gap-2 rounded-control border bg-surface px-3 py-2 text-left transition hover:border-accent/60",
                      selectedArticleId === rec.campaignId
                        ? "selected border-accent/80 bg-accent/[0.08]"
                        : "border-border",
                    )}
                    data-testid={`articulos-row-${rec.campaignId}`}
                    data-attention={rec.attention}
                    onClick={() => selectArticle(rec.campaignId)}
                  >
                    <div className="grid min-w-0 gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                      <strong className="articulos-card-title truncate text-base font-black text-ink">{rec.title}</strong>
                      <span className="text-xs font-bold text-accent">Abrir</span>
                    </div>
                    <div className="articulos-card-badges flex flex-wrap gap-1.5">
                      <StatusBadge tone={toneForArticle(rec)}>
                        {rec.attentionLabel ?? rec.linkedInPackageScheduleLabel}
                      </StatusBadge>
                      <StatusBadge tone="neutral">{rec.originLabel}</StatusBadge>
                    </div>
                    <div className="articulos-card-statuses grid gap-1 text-sm sm:grid-cols-3">
                      <span
                        className="articulos-status-blog"
                        data-testid={`articulos-blog-status-${rec.campaignId}`}
                      >
                        Blog: {rec.blogStatusLabel}
                      </span>
                      <span
                        className="articulos-status-li"
                        data-testid={`articulos-li-status-${rec.campaignId}`}
                      >
                        LinkedIn: {rec.linkedInPackageScheduleLabel}
                      </span>
                      <span
                        className="articulos-status-li"
                        data-testid={`articulos-x-status-${rec.campaignId}`}
                      >
                        X: {rec.xScheduleLabel}
                      </span>
                    </div>
                    <div className="articulos-card-meta meta flex flex-wrap gap-x-3 gap-y-1 text-xs">
                      <span>
                        {rec.linkedInPublicationCount}{" "}
                        {OPERATOR_ENTITY.linkedInPublication.toLowerCase()}
                        {rec.linkedInPublicationCount === 1 ? "" : "es"}
                      </span>
                      <span>
                        {rec.xPublicationCount}{" "}
                        {OPERATOR_ENTITY.xPublication.toLowerCase()}
                        {rec.xPublicationCount === 1 ? "" : "es"}
                      </span>
                      {rec.nextScheduledAtUtc ? (
                        <span>
                          Próx.:{" "}
                          {new Date(rec.nextScheduledAtUtc).toLocaleString()}
                        </span>
                      ) : null}
                      {rec.attentionLabel ? (
                        <span
                          className="articulos-attention"
                          data-testid={`articulos-attention-${rec.campaignId}`}
                        >
                          {rec.attentionLabel}
                        </span>
                      ) : null}
                    </div>
                    <details className="articulos-card-id meta text-xs">
                      <summary className="cursor-pointer font-bold text-muted">ID técnico</summary>
                      <span className="break-all">{rec.campaignId}</span>
                    </details>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Panel className={detailClass} data-testid="articulos-detail">
          {selected ? (
            <ArticleDetail
              article={selected}
              diagnosticsOpen={diagnosticsOpen}
              onToggleDiagnostics={() => setDiagnosticsOpen((v) => !v)}
              onBack={() => setMobileShowDetail(false)}
              onOpenPublication={openPublication}
              onOpenCalendar={openCalendarSlot}
              onOpenRecovery={openRecovery}
              onRefresh={() => void refreshAll()}
              derivativeQueue={derivativeQueue.filter(
                (item) => item.article_id === selected.campaignId || item.campaign_id === selected.campaignId,
              )}
              client={client}
              canMutate={canMutate}
            />
          ) : (
            <div className="articulos-detail-placeholder meta min-h-40" data-testid="articulos-detail-placeholder">
              Selecciona un {OPERATOR_ENTITY.article.toLowerCase()} para ver el
              pipeline y las publicaciones LinkedIn/X.
            </div>
          )}
        </Panel>
      </div>
    </section>
  );
}

function ArticleDetail({
  article,
  diagnosticsOpen,
  onToggleDiagnostics,
  onBack,
  onOpenPublication,
  onOpenCalendar,
  onOpenRecovery,
  onRefresh,
  derivativeQueue,
  client,
  canMutate,
}: {
  article: ArticleRecord;
  diagnosticsOpen: boolean;
  onToggleDiagnostics: () => void;
  onBack: () => void;
  onOpenPublication: (itemId: string, scheduledAtUtc: string | null) => void;
  onOpenCalendar: (scheduledAtUtc: string | null) => void;
  onOpenRecovery: () => void;
  onRefresh: () => void;
  derivativeQueue: DerivativeQueueItemDto[];
  client: SupervisionApiClient;
  canMutate: boolean;
}) {
  const [queueAction, setQueueAction] = useState<{
    queueId: string;
    action: DerivativeQueueActionResponse["action"];
  } | null>(null);
  const [queueActionMessage, setQueueActionMessage] = useState<string | null>(null);
  const [queueActionBusy, setQueueActionBusy] = useState(false);

  async function previewQueueAction(
    queueId: string,
    action: DerivativeQueueActionResponse["action"],
  ) {
    setQueueActionBusy(true);
    setQueueActionMessage(null);
    try {
      await client.actOnDerivativeQueueItem(queueId, action, { dryRun: true });
      setQueueAction({ queueId, action });
      setQueueActionMessage("Vista previa lista. Confirma solo si quieres persistir el cambio.");
    } catch {
      setQueueActionMessage("No se pudo validar la acción. El estado no cambió.");
    } finally {
      setQueueActionBusy(false);
    }
  }

  async function commitQueueAction() {
    if (!queueAction) return;
    setQueueActionBusy(true);
    try {
      await client.actOnDerivativeQueueItem(queueAction.queueId, queueAction.action, { dryRun: false });
      setQueueAction(null);
      setQueueActionMessage("Cambio confirmado. Actualizando evidencia de la cola.");
      onRefresh();
    } catch {
      setQueueActionMessage("El cambio no se confirmó; revisa la evidencia y vuelve a intentar.");
    } finally {
      setQueueActionBusy(false);
    }
  }

  function actionForQueueItem(item: DerivativeQueueItemDto): DerivativeQueueActionResponse["action"] | null {
    if (item.state === "retryable_failed") return "retry";
    if (["failed", "completed", "cancelled"].includes(item.state)) return "acknowledge";
    return null;
  }

  return (
    <div className="grid min-w-0 gap-3" data-testid={`articulos-detail-${article.campaignId}`}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="articulos-back justify-self-start xl:hidden"
        data-testid="articulos-detail-back"
        onClick={onBack}
      >
        Lista
      </Button>
      <div className="grid min-w-0 gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div className="min-w-0">
          <h3 className="articulos-detail-title truncate text-xl font-black text-ink">{article.title}</h3>
          <p className="meta">Pipeline de blog, LinkedIn, X, recuperación y agenda.</p>
        </div>
        <div className="articulos-actions flex flex-wrap gap-2 md:justify-end" data-testid="articulos-actions">
          <Button
            type="button"
            size="sm"
            data-testid="articulos-open-calendar"
            disabled={!article.nextScheduledAtUtc && !article.activityAtUtc}
            onClick={() =>
              onOpenCalendar(article.nextScheduledAtUtc ?? article.activityAtUtc)
            }
          >
            Calendario
          </Button>
          {article.requiresAttention ? (
            <Button
              type="button"
              size="sm"
              variant="danger"
              data-testid="articulos-open-recovery"
              onClick={onOpenRecovery}
            >
              Recuperar
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            data-testid="articulos-detail-refresh"
            onClick={onRefresh}
          >
            Actualizar
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            data-testid="articulos-view-diagnostics"
            onClick={onToggleDiagnostics}
            aria-expanded={diagnosticsOpen}
          >
            {diagnosticsOpen ? "Ocultar diag." : "Diagnósticos"}
          </Button>
        </div>
      </div>
      <div className="articulos-detail-badges flex flex-wrap gap-1.5">
        <StatusBadge tone={toneForArticle(article)}>
          {article.attentionLabel ?? article.linkedInPackageScheduleLabel}
        </StatusBadge>
        <StatusBadge tone="neutral">{article.originLabel}</StatusBadge>
      </div>
      <div className="articulos-detail-statuses grid gap-2 md:grid-cols-3">
        <p className="rounded-control border border-border bg-surface-raised p-2 text-sm" data-testid="articulos-detail-blog-status">
          <strong>Blog:</strong> {article.blogStatusLabel}
        </p>
        <p className="rounded-control border border-border bg-surface-raised p-2 text-sm" data-testid="articulos-detail-li-status">
          <strong>LinkedIn:</strong> {article.linkedInPackageScheduleLabel}
        </p>
        <p className="rounded-control border border-border bg-surface-raised p-2 text-sm" data-testid="articulos-detail-x-status">
          <strong>X:</strong> {article.xScheduleLabel}
        </p>
        {article.attentionLabel ? (
          <p
            className="articulos-attention"
            data-testid="articulos-detail-attention"
          >
            {article.attentionLabel}
          </p>
        ) : null}
      </div>

      <section
        className="rounded-control border border-border bg-surface-raised p-3"
        data-testid="articulos-detail-derivative-queue"
        aria-label="Cola de derivados AI del artículo"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-black uppercase tracking-wide text-muted">Derivados AI</h4>
          <StatusBadge tone={derivativeQueue.some((item) => ["failed", "retryable_failed"].includes(item.state)) ? "danger" : "neutral"}>
            {derivativeQueue.length} en cola
          </StatusBadge>
        </div>
        {derivativeQueue.length > 0 ? (
          <ul className="mt-2 grid gap-2" data-testid="articulos-detail-derivative-items">
            {derivativeQueue.map((item) => (
              <li className="grid gap-1 text-sm sm:grid-cols-[minmax(0,1fr)_auto]" key={item.queue_id}>
                <div className="min-w-0">
                  <span className="block truncate font-bold text-ink">{item.derivative_kind} · {item.queue_id}</span>
                  <span className="text-muted">{item.state} · intento {item.attempts}/{item.max_attempts}</span>
                  {item.diagnostics ? (
                    <details className="mt-1 text-xs text-muted">
                      <summary className="cursor-pointer font-bold" data-testid={`derivative-diagnostics-${item.queue_id}`}>
                        Detalles técnicos
                      </summary>
                      <p className="mt-1 break-words">{item.diagnostics}</p>
                    </details>
                  ) : null}
                </div>
                {canMutate && actionForQueueItem(item) ? (
                  <Button
                    type="button"
                    size="sm"
                    variant={item.state === "retryable_failed" ? "secondary" : "ghost"}
                    disabled={queueActionBusy}
                    data-testid={`derivative-action-${item.queue_id}`}
                    onClick={() => void previewQueueAction(item.queue_id, actionForQueueItem(item)!)}
                  >
                    {item.state === "retryable_failed" ? "Reintentar" : "Reconocer"}
                  </Button>
                ) : null}
                {queueAction?.queueId === item.queue_id ? (
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <Button type="button" size="sm" disabled={queueActionBusy} onClick={() => void commitQueueAction()}>
                      Confirmar cambio
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setQueueAction(null)}>
                      Cancelar
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted" data-testid="articulos-detail-derivative-empty">
            Sin trabajo de derivados asociado en la cola actual.
          </p>
        )}
        {queueActionMessage ? (
          <p className="mt-3 text-sm font-bold text-accent" role="status" data-testid="derivative-action-message">
            {queueActionMessage}
          </p>
        ) : null}
      </section>

      <OperationalMessage
        tone={toneForArticle(article)}
        title={
          article.requiresAttention
            ? "Este artículo requiere una decisión"
            : "Estado del artículo"
        }
        what={
          article.requiresAttention
            ? article.attentionLabel ?? "Hay una señal operativa pendiente."
            : `${article.blogStatusLabel}. ${article.linkedInPackageScheduleLabel}.`
        }
        why={
          article.requiresAttention
            ? "Puede bloquear publicación, programación o recuperación hasta que se atienda."
            : "Permite distinguir blog publicado, LinkedIn programado y LinkedIn realmente publicado."
        }
        next={
          article.requiresAttention
            ? "Abre Recovery Center o la publicación relacionada desde esta vista."
            : "Revisa el pipeline o abre calendario/publicaciones si necesitas ajustar programación."
        }
        notAutomatic="La consola no marcará LinkedIn como live sin evidencia de publicación real."
        testId="articulos-detail-operational-message"
      />

      <h4 className="text-sm font-black uppercase tracking-wide text-muted">Pipeline</h4>
      <ol className="articulos-pipeline grid gap-1.5 md:grid-cols-2 xl:grid-cols-3" data-testid="articulos-pipeline">
        {article.pipeline.map((stage) => (
          <li
            key={stage.id}
            data-testid={`articulos-pipeline-${stage.id}`}
            data-evidenced={stage.evidenced ? "true" : "false"}
            className={cn(
              "rounded-control border p-2 text-sm",
              stage.evidenced
                ? "evidenced border-success/40 bg-success-soft"
                : "pending-stage border-border bg-surface-raised",
            )}
          >
            <span className="font-black text-ink">{stage.label}</span>
            {stage.evidenced && stage.detail ? (
              <span className="meta"> — {stage.detail}</span>
            ) : (
              <span className="meta"> — sin evidencia</span>
            )}
          </li>
        ))}
      </ol>

      <h4 className="text-sm font-black uppercase tracking-wide text-muted">Publicaciones LinkedIn</h4>
      {article.publications.length === 0 ? (
        <p className="meta" data-testid="articulos-pubs-empty">
          Sin publicaciones LinkedIn evidencias en el rango cargado.
        </p>
      ) : (
        <ul className="articulos-pubs grid gap-1.5" data-testid="articulos-pubs">
          {article.publications.map((pub) => (
            <li className="grid gap-2 rounded-control border border-border bg-surface-raised p-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center" key={pub.itemId} data-testid={`articulos-pub-${pub.itemId}`}>
              <div className="min-w-0">
                <strong className="block truncate">{pub.title ?? pub.variantId ?? pub.itemId}</strong>
                <span className="meta"> {pub.operatorStateLabel}</span>
                <p className="meta text-xs">{pub.nextAction}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                data-testid={`articulos-open-pub-${pub.itemId}`}
                onClick={() =>
                  onOpenPublication(pub.itemId, pub.scheduledAtUtc)
                }
              >
                Abrir
              </Button>
            </li>
          ))}
        </ul>
      )}

      <h4 className="text-sm font-black uppercase tracking-wide text-muted">Publicaciones X</h4>
      {article.xPublications.length === 0 ? (
        <p className="meta" data-testid="articulos-x-pubs-empty">
          Sin publicaciones X evidenciadas en el rango cargado.
        </p>
      ) : (
        <ul className="articulos-pubs grid gap-1.5" data-testid="articulos-x-pubs">
          {article.xPublications.map((pub) => (
            <li className="grid gap-2 rounded-control border border-border bg-surface-raised p-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center" key={pub.itemId} data-testid={`articulos-x-pub-${pub.itemId}`}>
              <div className="min-w-0">
                <strong className="block truncate">{pub.title ?? pub.variantId ?? pub.itemId}</strong>
                <span className="meta"> {pub.operatorStateLabel}</span>
                <p className="meta text-xs">{pub.nextAction}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                data-testid={`articulos-open-x-pub-${pub.itemId}`}
                onClick={() =>
                  onOpenPublication(pub.itemId, pub.scheduledAtUtc)
                }
              >
                Abrir
              </Button>
            </li>
          ))}
        </ul>
      )}

      {diagnosticsOpen ? (
        <div
          className="articulos-diagnostics rounded-control border border-border bg-surface-raised p-3"
          data-testid="articulos-diagnostics"
        >
          <h4>Diagnósticos avanzados</h4>
          <dl>
            <dt>{OPERATOR_ENTITY.technicalId}</dt>
            <dd data-testid="articulos-diag-technical-id">
              {article.diagnostics.technicalId}
            </dd>
            <dt>{OPERATOR_ENTITY.flowState}</dt>
            <dd data-testid="articulos-diag-flow-state">
              {article.diagnostics.flowState ?? "—"}
            </dd>
            <dt>Rutas / evidencia de fuente</dt>
            <dd data-testid="articulos-diag-paths">
              {article.diagnostics.sourcePaths.length > 0
                ? article.diagnostics.sourcePaths.join(", ")
                : "—"}
            </dd>
            <dt>Evidencia técnica</dt>
            <dd data-testid="articulos-diag-evidence">
              <ul>
                {article.diagnostics.technicalEvidence.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </dd>
            <dt>Códigos / motivos en bruto</dt>
            <dd data-testid="articulos-diag-reasons">
              {article.diagnostics.rawReasonCodes.length > 0
                ? article.diagnostics.rawReasonCodes.join(", ")
                : "—"}
            </dd>
          </dl>
        </div>
      ) : (
        <p className="meta" data-testid="articulos-diagnostics-collapsed">
          Diagnósticos avanzados ocultos (ID técnico, estado del flujo, rutas,
          evidencia y códigos en bruto).
        </p>
      )}
    </div>
  );
}
