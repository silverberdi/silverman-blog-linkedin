/**
 * US-108 — Artículos list + detail administration.
 * US-113 — Markdown upload primary action.
 */
import { useEffect, useMemo, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  type ColDef,
  type ICellRendererParams,
} from "ag-grid-community";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";
import { CalendarDays, Eye, Pencil, Trash2 } from "lucide-react";
import {
  buildArticleRecords,
  DEFAULT_ARTICLE_FILTERS,
  filterArticleRecords,
  slugDerivedTitle,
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

ModuleRegistry.registerModules([AllCommunityModule]);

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

function articleChannel(article: ArticleRecord): string {
  const channels = [
    article.linkedInPublicationCount > 0 ? "LinkedIn" : null,
    article.xPublicationCount > 0 ? "X" : null,
    article.blogStatusLabel !== "Sin evidencia de blog en el rango cargado" ? "Blog" : null,
  ].filter(Boolean);
  return channels.length > 0 ? channels.join(" + ") : "—";
}

function articleDate(article: ArticleRecord): string {
  return article.activityAtUtc ?? article.nextScheduledAtUtc ?? "";
}

type ArticleActionsContext = {
  onSchedule: (article: ArticleRecord) => void;
  onPreview: (article: ArticleRecord) => void;
  onEdit: (article: ArticleRecord) => void;
  onDelete: (article: ArticleRecord) => void;
};

function ArticleActionsCell({
  data,
  context,
}: ICellRendererParams<ArticleRecord> & { context: ArticleActionsContext }) {
  if (!data) {
    return null;
  }
  const iconButton = (
    label: string,
    Icon: typeof CalendarDays,
    onClick: () => void,
    danger = false,
  ) => (
    <button
      type="button"
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-control border border-transparent text-muted transition hover:border-accent/60 hover:text-accent",
        danger && "hover:border-danger/60 hover:text-danger",
      )}
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
  return (
    <div className="flex h-full items-center justify-end gap-0.5" data-testid={`articulos-actions-${data.campaignId}`}>
      {iconButton("Editar programación", CalendarDays, () => context.onSchedule(data))}
      {iconButton("Ver preview", Eye, () => context.onPreview(data))}
      {iconButton("Editar artículo", Pencil, () => context.onEdit(data))}
      {iconButton("Eliminar artículo", Trash2, () => context.onDelete(data), true)}
    </div>
  );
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
    setStatusBanner,
    sessionState,
    loading,
    canMutate,
  } = useSupervisionStore();

  const [filters, setFilters] = useState<ArticleFilterState>(DEFAULT_ARTICLE_FILTERS);
  const [channelFilter, setChannelFilter] = useState<"all" | "blog" | "linkedin" | "x">("all");
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [derivativeQueue, setDerivativeQueue] = useState<DerivativeQueueItemDto[]>([]);
  const [operationalCampaigns, setOperationalCampaigns] = useState<Array<{
    campaign_id: string;
    state: string;
    updated_at?: string | null;
    failed?: boolean;
    blocked?: boolean;
    recovery_classification?: string;
  }>>([]);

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

  useEffect(() => {
    if (sessionState !== "authenticated") {
      setOperationalCampaigns([]);
      return;
    }
    let cancelled = false;
    void client.getFlowAOperationalStatus().then((response) => {
      if (!cancelled) setOperationalCampaigns(response.campaigns ?? []);
    }).catch(() => {
      if (!cancelled) setOperationalCampaigns([]);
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
    const scheduleRecords = buildArticleRecords({
      scheduleItems: scheduleSnapshot?.items ?? [],
      issues,
    });
    const known = new Set(scheduleRecords.map((article) => article.campaignId));
    const campaignRecords: ArticleRecord[] = operationalCampaigns
      .filter((campaign) => !known.has(campaign.campaign_id))
      .map((campaign) => {
        const needsAttention = Boolean(campaign.failed || campaign.blocked || campaign.recovery_classification);
        const stateLabel = campaign.state.replaceAll("_", " ");
        return {
          campaignId: campaign.campaign_id,
          title: slugDerivedTitle(campaign.campaign_id),
          origin: "flow_a",
          originLabel: "Flow A",
          blogStatusLabel: campaign.state === "blog_published" ? "Publicada en blog" : stateLabel,
          linkedInPackageScheduleLabel: "Sin paquete/calendario LinkedIn evidenciado",
          linkedInPublicationCount: 0,
          xScheduleLabel: "Sin publicaciones X evidenciadas",
          xPublicationCount: 0,
          nextScheduledAtUtc: null,
          attention: needsAttention ? "needs_attention" : "none",
          attentionLabel: needsAttention ? "Requiere atención" : null,
          requiresAttention: needsAttention,
          pipeline: [],
          publications: [],
          xPublications: [],
          diagnostics: {
            technicalId: campaign.campaign_id,
            flowState: campaign.state,
            sourcePaths: [],
            technicalEvidence: [`campaign:${campaign.campaign_id}:${campaign.state}`],
            rawReasonCodes: campaign.recovery_classification ? [campaign.recovery_classification] : [],
          },
          activityAtUtc: campaign.updated_at ?? null,
        };
      });
    return [...scheduleRecords, ...campaignRecords];
  }, [scheduleSnapshot, snapshot, operationalCampaigns]);

  const filtered = useMemo(
    () =>
      filterArticleRecords(articles, filters)
        .filter((article) => {
          if (channelFilter === "all") return true;
          if (channelFilter === "linkedin") return article.linkedInPublicationCount > 0;
          if (channelFilter === "x") return article.xPublicationCount > 0;
          return article.blogStatusLabel !== "Sin evidencia de blog en el rango cargado";
        })
        .sort((a, b) => Date.parse(articleDate(b)) - Date.parse(articleDate(a))),
    [articles, filters, channelFilter],
  );

  const selected: ArticleRecord | null = useMemo(() => {
    if (!selectedArticleId) {
      return null;
    }
    return articles.find((a) => a.campaignId === selectedArticleId) ?? null;
  }, [articles, selectedArticleId]);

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
      <ArticleUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
      <Panel className="articulos-grid-card grid min-w-0 gap-3" data-testid="articulos-grid-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-black text-ink">Artículos</h2>
          <Button
            type="button"
            className="articulos-upload-primary"
            data-testid="articulos-create-new"
            onClick={() => setUploadOpen(true)}
          >
            Crear nuevo
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(9rem,0.8fr)_minmax(9rem,0.8fr)_minmax(9rem,0.8fr)] md:items-end" data-testid="articulos-filters">
          <label className="grid gap-1">
            <span className="meta">Estado</span>
            <select data-testid="articulos-filter-status" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ArticleFilterState["status"] }))}>
              <option value="all">Todos</option><option value="blog_live">Publicada en blog</option><option value="linkedin_live">Publicada en LinkedIn</option><option value="scheduled">Programada</option><option value="waiting">En espera de envío</option><option value="failed">Fallida</option><option value="blocked">Bloqueada</option><option value="attention">Requiere atención</option>
            </select>
          </label>
          <label className="grid gap-1">
            <span className="meta">Canal</span>
            <select data-testid="articulos-filter-channel" value={channelFilter} onChange={(e) => setChannelFilter(e.target.value as typeof channelFilter)}>
              <option value="all">Todos</option><option value="blog">Blog</option><option value="linkedin">LinkedIn</option><option value="x">X</option>
            </select>
          </label>
          <label className="grid gap-1">
            <span className="meta">Fecha</span>
            <input type="date" data-testid="articulos-filter-date-from" onChange={(e) => setFilters((f) => ({ ...f, dateFromUtc: e.target.value ? `${e.target.value}T00:00:00Z` : null }))} />
          </label>
        </div>

        <div className="ag-theme-quartz silverman-articles-grid" data-testid="articulos-grid">
          <AgGridReact<ArticleRecord>
            rowData={filtered}
            columnDefs={[
              { field: "title", headerName: "Artículo", flex: 2, minWidth: 220, sortable: true, filter: true },
              { field: "blogStatusLabel", headerName: "Estado", flex: 1.2, minWidth: 170, sortable: true, filter: true },
              { headerName: "Canal", valueGetter: ({ data }) => data ? articleChannel(data) : "—", flex: 0.8, minWidth: 120, sortable: true, filter: true },
              { headerName: "Fecha", valueGetter: ({ data }) => data ? articleDate(data) : "", flex: 1, minWidth: 150, sort: "desc", sortable: true, filter: "agDateColumnFilter", valueFormatter: ({ value }) => value ? new Date(value).toLocaleDateString() : "—" },
              { headerName: "Acciones", pinned: "right", width: 170, minWidth: 170, maxWidth: 190, sortable: false, filter: false, cellRenderer: ArticleActionsCell, cellRendererParams: { context: { onSchedule: (article: ArticleRecord) => openCalendarSlot(article.nextScheduledAtUtc), onPreview: (article: ArticleRecord) => selectArticle(article.campaignId), onEdit: (article: ArticleRecord) => selectArticle(article.campaignId), onDelete: (article: ArticleRecord) => setStatusBanner({ kind: "warn", text: `Eliminar ${article.title} requiere confirmación del API.` }) } } },
            ] as ColDef<ArticleRecord>[]}
            defaultColDef={{ resizable: true, suppressHeaderMenuButton: true }}
            pagination
            paginationPageSize={10}
            paginationPageSizeSelector={false}
            rowSelection="single"
            onRowClicked={(event) => event.data && selectArticle(event.data.campaignId)}
            domLayout="autoHeight"
            overlayNoRowsTemplate={articles.length === 0 ? "No hay artículos en el rango cargado" : "Ningún artículo coincide con los filtros"}
          />
        </div>
      </Panel>

      {articleNotFoundId ? (
        <div className="articulos-not-found rounded-panel border border-border bg-surface p-4 text-sm text-muted" data-testid="articulos-not-found" role="status">
          No hay evidencia del {OPERATOR_ENTITY.article.toLowerCase()} con {OPERATOR_ENTITY.technicalId} «{articleNotFoundId}» en el rango cargado.
        </div>
      ) : null}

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
