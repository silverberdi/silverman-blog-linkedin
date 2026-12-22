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
import { CalendarDays, Eye, Pencil, Trash2, BookOpen, Linkedin, X, Check } from "lucide-react";
import {
  buildArticleRecords,
  DEFAULT_ARTICLE_FILTERS,
  filterArticleRecords,
  slugDerivedTitle,
  type ArticleFilterState,
  type ArticleRecord,
} from "../models/articleAdministration";
import { useSupervisionStore } from "../models/store";
import { OPERATOR_ENTITY } from "../models/operatorLabels";
import type { SupervisionApiClient } from "../api/client";
import type {
  DerivativeQueueActionResponse,
  DerivativeQueueItemDto,
  GenerateLinkedInPackageResponse,
  ArticleActionCapabilities,
} from "../api/types";
import { CreateArticleModal } from "./CreateArticleModal";
import { ArticleContentModal } from "./ArticleContentModal";
import { ArticleScheduleModal } from "./ArticleScheduleModal";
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

function statusClass(status: string | undefined): string {
  if (status === "completed") return "bg-accent text-accent-ink";
  if (status === "in_progress") return "border border-warn bg-warn/20 text-warn";
  if (status === "failed") return "bg-danger text-white";
  if (status === "not_operational") return "bg-muted text-surface";
  return "border border-white/70 bg-transparent text-white";
}

function ChannelStatusCell({ data, context }: ICellRendererParams<ArticleRecord> & { context?: { onChannelAction?: (article: ArticleRecord, channel: "blog" | "linkedin" | "x") => void } }) {
  if (!data) return null;
  const statuses = data.channelStatus ?? { blog: "pending", linkedin: "pending", x: "not_operational" };
  return <div className="flex h-full items-center gap-2" aria-label="Estado de canales">
    {([['Blog', statuses.blog, BookOpen, 'blog'], ['LinkedIn', statuses.linkedin, Linkedin, 'linkedin'], ['X', statuses.x, X, 'x']] as const).map(([label, value, Icon, channel]) => {
      const progress = channel === "linkedin" && data.linkedinTotalCount && data.linkedinPublishedCount
        ? `${data.linkedinPublishedCount}/${data.linkedinTotalCount}`
        : null;
      const description = value === "completed" ? "realizado" : value === "in_progress" ? "en progreso" : value === "failed" ? "fallido" : value === "not_operational" ? "no operativo" : "pendiente";
      const DisplayIcon = value === "completed" ? Check : Icon;
      const inProgress = value === "in_progress" && progress;
      const canPublish = channel === "linkedin" ? (data.actionCapabilities?.publish?.allowed ?? true) : true;
      return <button key={label} type="button" disabled={value === "pending" && !canPublish} className={cn("inline-flex h-9 items-center justify-center rounded-full text-[0.7rem] font-black", inProgress ? "min-w-[3.25rem] gap-1 px-1.5" : "size-9", statusClass(value), value === "pending" && !canPublish && "cursor-not-allowed opacity-50")} title={`${label}: ${description}${progress ? ` (${progress})` : ""}`} aria-label={`${label}: ${description}${progress ? ` ${progress}` : ""}`} onClick={() => value === "pending" && canPublish && context?.onChannelAction?.(data, channel)}><DisplayIcon className={cn("size-5", inProgress && "size-4")} aria-hidden="true" />{inProgress ? <span className="rounded-full border border-surface bg-warn px-1.5 py-0.5 text-[0.65rem] font-black leading-none text-surface">{progress}</span> : null}</button>;
    })}
  </div>;
}

function articleDate(article: ArticleRecord): string {
  return article.activityAtUtc ?? article.nextScheduledAtUtc ?? "";
}

type ArticleActionsContext = {
  onSchedule: (article: ArticleRecord) => void;
  onPreview: (article: ArticleRecord) => void;
  onEdit: (article: ArticleRecord) => void;
  onDelete: (article: ArticleRecord) => void;
  onChannelAction?: (article: ArticleRecord, channel: "blog" | "linkedin" | "x") => void;
};

export function ImmediateSendModal({
  action,
  packageReady,
  busy,
  onCancel,
  onGeneratePackage,
  onSend,
}: {
  action: { article: ArticleRecord; channel: "blog" | "linkedin" };
  packageReady: boolean;
  busy: boolean;
  onCancel: () => void;
  onGeneratePackage: () => void;
  onSend: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="presentation">
      <div className="w-full max-w-md rounded-panel border border-line bg-panel p-5 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="immediate-send-title">
        <h3 id="immediate-send-title" className="text-lg font-black text-ink">Enviar ahora</h3>
        <p className="mt-2 text-sm text-muted">Se enviará <strong>{action.article.title}</strong> a {action.channel === "blog" ? "Blog" : "LinkedIn"}. Solo se marcará como realizado cuando el worker devuelva evidencia.</p>
        {action.channel === "linkedin" && !packageReady ? (
          <div className="mt-4 rounded-control border border-border bg-surface-raised p-3 text-sm text-muted">
            <p>Este artículo todavía no tiene paquete LinkedIn.</p>
            <Button type="button" className="mt-3" onClick={onGeneratePackage} disabled={busy}>
              {busy ? "Generando…" : "Generar paquete LinkedIn"}
            </Button>
          </div>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>Cancelar</Button>
          <Button type="button" onClick={onSend} disabled={busy || (action.channel === "linkedin" && !packageReady)}>{busy ? "Enviando…" : "Confirmar envío"}</Button>
        </div>
      </div>
    </div>
  );
}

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
    disabled = false,
  ) => (
    <button
      type="button"
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-control border border-transparent text-muted transition hover:border-accent/60 hover:text-accent",
        danger && "hover:border-danger/60 hover:text-danger",
        disabled && "cursor-not-allowed opacity-40 hover:border-transparent hover:text-muted",
      )}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        if (disabled) return;
        onClick();
      }}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
  return (
    <div className="flex h-full items-center justify-end gap-0.5" data-testid={`articulos-actions-${data.campaignId}`}>
      {iconButton("Editar programación", CalendarDays, () => context.onSchedule(data), false, !(data.actionCapabilities?.schedule?.allowed ?? true) && !(data.actionCapabilities?.reschedule?.allowed ?? true))}
      {iconButton("Ver preview", Eye, () => context.onPreview(data))}
      {iconButton("Editar artículo", Pencil, () => context.onEdit(data), false, !(data.actionCapabilities?.edit?.allowed ?? true))}
      {iconButton("Eliminar artículo", Trash2, () => context.onDelete(data), true)}
    </div>
  );
}

export function ArticulosWorkArea() {
  const { scheduleSnapshot, snapshot, sessionState, refreshAll, setStatusBanner } = useSupervisionStore();

  const [filters] = useState<ArticleFilterState>(DEFAULT_ARTICLE_FILTERS);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [contentModal, setContentModal] = useState<{ mode: "preview" | "edit"; campaignId: string } | null>(null);
  const [scheduleModal, setScheduleModal] = useState<ArticleRecord | null>(null);
  const [immediateAction, setImmediateAction] = useState<{ article: ArticleRecord; channel: "blog" | "linkedin" } | null>(null);
  const [immediatePackageReady, setImmediatePackageReady] = useState(false);
  const [immediateVariantId, setImmediateVariantId] = useState<string | null>(null);
  const [immediateSubmitting, setImmediateSubmitting] = useState(false);
  const [operationalCampaigns, setOperationalCampaigns] = useState<Array<{
    campaign_id: string;
    state: string;
    updated_at?: string | null;
    failed?: boolean;
    blocked?: boolean;
    recovery_classification?: string;
    created_at?: string | null;
    channel_status?: { blog?: string; linkedin?: string; x?: string };
    linkedin_package_ready?: boolean;
    linkedin_variant_count?: number;
    linkedin_published_count?: number;
    linkedin_total_count?: number;
    source_relative_path?: string | null;
    capabilities?: ArticleActionCapabilities;
  }>>([]);

  const { client } = useSupervisionStore();
  useEffect(() => {
    if (sessionState !== "authenticated") {
      setOperationalCampaigns([]);
      return;
    }
    let cancelled = false;
    void client.getFlowACampaignIndex().then((response) => {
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
          originLabel: "Human",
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
          createdAtUtc: campaign.created_at ?? campaign.updated_at ?? null,
          channelStatus: {
            blog: campaign.channel_status?.blog ?? "pending",
            linkedin: campaign.channel_status?.linkedin ?? "pending",
            x: campaign.channel_status?.x ?? "not_operational",
          },
          linkedinPackageReady: campaign.linkedin_package_ready === true,
          linkedinPublishedCount: campaign.linkedin_published_count ?? 0,
          linkedinTotalCount: campaign.linkedin_total_count ?? campaign.linkedin_variant_count ?? 0,
          sourceRelativePath: campaign.source_relative_path ?? null,
          actionCapabilities: campaign.capabilities,
        };
      });
    const campaignById = new Map(operationalCampaigns.map((campaign) => [campaign.campaign_id, campaign]));
    return [...scheduleRecords, ...campaignRecords].map((article) => {
      const campaign = campaignById.get(article.campaignId);
      if (!campaign) return article;
      return {
        ...article,
        createdAtUtc: article.createdAtUtc ?? campaign.created_at ?? campaign.updated_at ?? null,
        // The campaign index is the authoritative read-after-write projection.
        // Schedule visibility can legitimately lag and must not overwrite a
        // freshly generated package/status with a stale false/pending value.
        channelStatus: {
          blog: campaign.channel_status?.blog ?? article.channelStatus?.blog ?? "pending",
          linkedin: campaign.channel_status?.linkedin ?? article.channelStatus?.linkedin ?? "pending",
          x: campaign.channel_status?.x ?? article.channelStatus?.x ?? "not_operational",
        },
        sourceRelativePath: article.sourceRelativePath ?? campaign.source_relative_path ?? null,
        linkedinPackageReady: campaign.linkedin_package_ready === true || article.linkedinPackageReady === true,
        linkedinPublishedCount: campaign.linkedin_published_count ?? article.linkedinPublishedCount ?? 0,
        linkedinTotalCount: campaign.linkedin_total_count ?? campaign.linkedin_variant_count ?? article.linkedinTotalCount ?? 0,
        actionCapabilities: article.actionCapabilities ?? campaign.capabilities,
      };
    });
  }, [scheduleSnapshot, snapshot, operationalCampaigns]);

  async function sendImmediately() {
    if (!immediateAction) return;
    const { article, channel } = immediateAction;
    setImmediateSubmitting(true);
    try {
      if (channel === "blog") {
        if (!article.sourceRelativePath) throw new Error("No hay ruta editorial disponible para publicar el Blog.");
        const result = await client.publishBlogPost({
          source_relative_path: article.sourceRelativePath,
          git_publication: true,
          live_site_confirmation: true,
        });
        if (result.status !== "completed" && result.ok !== true) throw new Error("El worker no confirmó la publicación del Blog.");
      } else {
        const publication = article.publications.find((item) => item.publicationState === "pending" && item.variantId);
        const variantId = immediateVariantId ?? publication?.variantId;
        if (!variantId) throw new Error("Genera primero el paquete LinkedIn.");
        const result = await client.publishDueVariant({
          campaign_id: article.campaignId,
          variant: variantId,
          publish_now: true,
          auto_queue_pending: true,
        });
        const published = result.results?.some((row) => row.status === "completed" && row.publish_state === "published" && !row.skipped);
        if (result.status !== "completed" && !published) throw new Error("El worker no confirmó la publicación de LinkedIn.");
      }
      setImmediateAction(null);
      setStatusBanner({ kind: "info", text: `${channel === "blog" ? "Blog" : "LinkedIn"} enviado; se actualizó la evidencia del artículo.` });
      await refreshAll({ preserveActionBanner: true });
    } catch (error) {
      setStatusBanner({ kind: "error", text: error instanceof Error ? error.message : "No se pudo enviar ahora." });
    } finally {
      setImmediateSubmitting(false);
    }
  }

  async function generatePackageForImmediateSend() {
    if (!immediateAction || immediateAction.channel !== "linkedin") return;
    setImmediateSubmitting(true);
    try {
      const result: GenerateLinkedInPackageResponse = await client.generateLinkedInPackage(immediateAction.article.campaignId);
      if (result.status === "failed" || result.status === "error") {
        throw new Error(result.errors?.join(", ") || "No se pudo generar el paquete LinkedIn.");
      }
      if (result.campaign_id && result.campaign_id !== immediateAction.article.campaignId) throw new Error("campaign_identity_mismatch");
      const projection = await client.getFlowACampaignIndex();
      const persisted = projection.campaigns?.find((item) => item.campaign_id === immediateAction.article.campaignId);
      if (!persisted?.linkedin_package_ready) throw new Error("linkedin_package_persistence_mismatch");
      const generatedVariant = result.variants?.find((variant) => variant.variant || variant.variant_id);
      setImmediateVariantId(generatedVariant?.variant ?? generatedVariant?.variant_id ?? null);
      setImmediatePackageReady(true);
      setStatusBanner({ kind: "info", text: "Paquete LinkedIn generado. Ya puedes confirmar el envío." });
      await refreshAll({ preserveActionBanner: true });
    } catch (error) {
      setStatusBanner({ kind: "error", text: error instanceof Error ? error.message : "No se pudo generar el paquete LinkedIn." });
    } finally {
      setImmediateSubmitting(false);
    }
  }

  function openImmediateAction(article: ArticleRecord, channel: "blog" | "linkedin" | "x") {
    if (channel === "x") {
      setStatusBanner({ kind: "warn", text: "X no está operativo todavía." });
      return;
    }
    setImmediateVariantId(null);
    setImmediatePackageReady(
      channel === "linkedin" &&
        (article.linkedinPackageReady === true || article.publications.some((item) => item.variantId)),
    );
    setImmediateAction({ article, channel });
  }

  async function openSchedule(article: ArticleRecord) {
    try {
      const response = await client.getFlowACampaignIndex();
      setOperationalCampaigns(response.campaigns ?? []);
      const campaign = response.campaigns?.find((item) => item.campaign_id === article.campaignId);
      setScheduleModal({
        ...article,
        linkedinPackageReady:
          campaign?.linkedin_package_ready ?? article.linkedinPackageReady,
        actionCapabilities: campaign?.capabilities ?? article.actionCapabilities,
      });
    } catch {
      setScheduleModal(article);
    }
  }

  const filtered = useMemo(
    () =>
      filterArticleRecords(articles, filters)
        .sort((a, b) => Date.parse(articleDate(b)) - Date.parse(articleDate(a))),
    [articles, filters],
  );

  return (
    <section
      className="articulos-work-area grid min-w-0 gap-3"
      data-testid="work-area-articulos"
      aria-label="Artículos"
    >
      <CreateArticleModal open={uploadOpen} onClose={() => { setUploadOpen(false); void refreshAll(); }} />
      <ArticleContentModal open={contentModal !== null} mode={contentModal?.mode ?? "preview"} campaignId={contentModal?.campaignId ?? null} client={client} onClose={() => setContentModal(null)} onSaved={() => { setContentModal(null); void refreshAll(); }} />
      <ArticleScheduleModal open={scheduleModal !== null} campaignId={scheduleModal?.campaignId ?? null} blogPublished={scheduleModal?.channelStatus?.blog === "completed"} linkedinPackageReady={scheduleModal?.linkedinPackageReady ?? Boolean(scheduleModal?.publications?.length)} capabilities={scheduleModal?.actionCapabilities} xEnabled={false} client={client} onClose={() => setScheduleModal(null)} onGenerated={() => { void refreshAll(); }} onSaved={() => { setScheduleModal(null); void refreshAll(); }} />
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

        <div className="ag-theme-quartz silverman-articles-grid" data-testid="articulos-grid">
          <AgGridReact<ArticleRecord>
            rowData={filtered}
            columnDefs={[
              { headerName: "Creado", valueGetter: ({ data }) => data ? (data.createdAtUtc ?? articleDate(data)) : "", width: 125, sort: "desc", sortable: true, filter: "agDateColumnFilter", valueFormatter: ({ value }) => value ? new Date(value).toLocaleDateString() : "—" },
              { field: "title", headerName: "Artículo", flex: 2, minWidth: 220, sortable: true, filter: true },
              { headerName: "Estado", width: 150, sortable: false, filter: false, cellRenderer: ChannelStatusCell, cellRendererParams: { context: { onChannelAction: openImmediateAction } } },
              { headerName: "Flujo", valueGetter: ({ data }) => data?.originLabel ?? "Desconocido", width: 110, sortable: true, filter: "agSetColumnFilter" },
              { headerName: "Acciones", pinned: "right", width: 170, minWidth: 170, maxWidth: 190, sortable: false, filter: false, cellRenderer: ArticleActionsCell, cellRendererParams: { context: { onSchedule: (article: ArticleRecord) => { void openSchedule(article); }, onPreview: (article: ArticleRecord) => setContentModal({ mode: "preview", campaignId: article.campaignId }), onEdit: (article: ArticleRecord) => setContentModal({ mode: "edit", campaignId: article.campaignId }), onDelete: async (article: ArticleRecord) => { if (!window.confirm(`¿Eliminar ${article.title}?`)) return; try { await client.deleteArticle(article.campaignId, { confirmation: true, idempotency_key: crypto.randomUUID() }); setStatusBanner({ kind: "info", text: "Artículo eliminado." }); void refreshAll(); } catch { setStatusBanner({ kind: "error", text: "No se pudo eliminar el artículo." }); } } } } },
            ] as ColDef<ArticleRecord>[]}
            defaultColDef={{ resizable: true, suppressHeaderMenuButton: false, menuTabs: ["filterMenuTab"] }}
            pagination
            paginationPageSize={10}
            paginationPageSizeSelector={false}
            rowSelection="single"
            domLayout="autoHeight"
            overlayNoRowsTemplate={articles.length === 0 ? "No hay artículos en el rango cargado" : "Ningún artículo coincide con los filtros"}
          />
        </div>
      </Panel>

      {immediateAction ? (
        <ImmediateSendModal
          action={immediateAction}
          packageReady={immediatePackageReady}
          busy={immediateSubmitting}
          onCancel={() => setImmediateAction(null)}
          onGeneratePackage={() => void generatePackageForImmediateSend()}
          onSend={() => void sendImmediately()}
        />
      ) : null}

    </section>
  );
}

export function ArticleDetail({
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
