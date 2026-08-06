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
import { ArticleUploadModal } from "./ArticleUploadModal";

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
  } = useSupervisionStore();

  const [filters, setFilters] = useState<ArticleFilterState>(DEFAULT_ARTICLE_FILTERS);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    if (sessionState !== "authenticated") {
      return;
    }
    void refreshAll({ quiet: true, preserveActionBanner: true });
  }, [sessionState, refreshAll]);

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
    setActiveWorkArea("linkedin");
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
      ? "articulos-detail articulos-detail-visible"
      : "articulos-detail";

  return (
    <section
      className="articulos-work-area"
      data-testid="work-area-articulos"
      aria-label="Artículos"
    >
      <header className="articulos-header">
        <div className="articulos-header-row">
          <div>
            <h2>Artículos</h2>
            <p className="meta">
              Cada {OPERATOR_ENTITY.article.toLowerCase()} agrupa el post del blog y
              sus {OPERATOR_ENTITY.linkedInPublication.toLowerCase()}s — sin jerga de
              campaña.
            </p>
          </div>
          <button
            type="button"
            className="articulos-upload-primary"
            data-testid="articulos-upload-markdown"
            onClick={() => setUploadOpen(true)}
          >
            Subir Markdown
          </button>
        </div>
      </header>

      <ArticleUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />

      <div className="articulos-filters" data-testid="articulos-filters">
        <label className="articulos-filter-field">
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
        <label className="articulos-filter-field">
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
        <label className="articulos-filter-field">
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
        <label className="articulos-filter-check">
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
        <label className="articulos-filter-field">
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
        <label className="articulos-filter-field">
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
        <button
          type="button"
          data-testid="articulos-refresh"
          onClick={() => void refreshAll()}
        >
          Actualizar
        </button>
      </div>

      {articleNotFoundId ? (
        <div
          className="articulos-not-found"
          data-testid="articulos-not-found"
          role="status"
        >
          No hay evidencia del {OPERATOR_ENTITY.article.toLowerCase()} con{" "}
          {OPERATOR_ENTITY.technicalId} «{articleNotFoundId}» en el rango
          cargado. No se inventa el registro.
        </div>
      ) : null}

      <div className="articulos-layout">
        <div
          className={
            mobileShowDetail && selected
              ? "articulos-list articulos-list-hidden-mobile"
              : "articulos-list"
          }
          data-testid="articulos-list"
        >
          {filtered.length === 0 ? (
            <div
              className="articulos-empty"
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
            <ul className="articulos-card-list">
              {filtered.map((rec) => (
                <li key={rec.campaignId}>
                  <button
                    type="button"
                    className={
                      selectedArticleId === rec.campaignId
                        ? "articulos-card selected"
                        : "articulos-card"
                    }
                    data-testid={`articulos-row-${rec.campaignId}`}
                    data-attention={rec.attention}
                    onClick={() => selectArticle(rec.campaignId)}
                  >
                    <strong className="articulos-card-title">{rec.title}</strong>
                    <div className="articulos-card-statuses">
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
                    </div>
                    <div className="articulos-card-meta meta">
                      <span>{rec.originLabel}</span>
                      <span>
                        {rec.linkedInPublicationCount}{" "}
                        {OPERATOR_ENTITY.linkedInPublication.toLowerCase()}
                        {rec.linkedInPublicationCount === 1 ? "" : "es"}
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
                    <span className="articulos-card-id meta">
                      {OPERATOR_ENTITY.technicalId}: {rec.campaignId}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={detailClass} data-testid="articulos-detail">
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
            />
          ) : (
            <div className="articulos-detail-placeholder meta" data-testid="articulos-detail-placeholder">
              Selecciona un {OPERATOR_ENTITY.article.toLowerCase()} para ver el
              pipeline y las publicaciones LinkedIn.
            </div>
          )}
        </div>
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
}: {
  article: ArticleRecord;
  diagnosticsOpen: boolean;
  onToggleDiagnostics: () => void;
  onBack: () => void;
  onOpenPublication: (itemId: string, scheduledAtUtc: string | null) => void;
  onOpenCalendar: (scheduledAtUtc: string | null) => void;
  onOpenRecovery: () => void;
  onRefresh: () => void;
}) {
  return (
    <div data-testid={`articulos-detail-${article.campaignId}`}>
      <button
        type="button"
        className="articulos-back"
        data-testid="articulos-detail-back"
        onClick={onBack}
      >
        ← Lista
      </button>
      <h3 className="articulos-detail-title">{article.title}</h3>
      <p className="meta">{article.originLabel}</p>
      <div className="articulos-detail-statuses">
        <p data-testid="articulos-detail-blog-status">
          <strong>Blog:</strong> {article.blogStatusLabel}
        </p>
        <p data-testid="articulos-detail-li-status">
          <strong>LinkedIn:</strong> {article.linkedInPackageScheduleLabel}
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

      <h4>Pipeline</h4>
      <ol className="articulos-pipeline" data-testid="articulos-pipeline">
        {article.pipeline.map((stage) => (
          <li
            key={stage.id}
            data-testid={`articulos-pipeline-${stage.id}`}
            data-evidenced={stage.evidenced ? "true" : "false"}
            className={stage.evidenced ? "evidenced" : "pending-stage"}
          >
            <span>{stage.label}</span>
            {stage.evidenced && stage.detail ? (
              <span className="meta"> — {stage.detail}</span>
            ) : (
              <span className="meta"> — sin evidencia</span>
            )}
          </li>
        ))}
      </ol>

      <h4>Publicaciones LinkedIn</h4>
      {article.publications.length === 0 ? (
        <p className="meta" data-testid="articulos-pubs-empty">
          Sin publicaciones LinkedIn evidencias en el rango cargado.
        </p>
      ) : (
        <ul className="articulos-pubs" data-testid="articulos-pubs">
          {article.publications.map((pub) => (
            <li key={pub.itemId} data-testid={`articulos-pub-${pub.itemId}`}>
              <strong>{pub.title ?? pub.variantId ?? pub.itemId}</strong>
              <span className="meta"> · {pub.operatorStateLabel}</span>
              <p className="meta">{pub.nextAction}</p>
              <button
                type="button"
                data-testid={`articulos-open-pub-${pub.itemId}`}
                onClick={() =>
                  onOpenPublication(pub.itemId, pub.scheduledAtUtc)
                }
              >
                Abrir publicación
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="articulos-actions" data-testid="articulos-actions">
        <button
          type="button"
          data-testid="articulos-open-calendar"
          disabled={!article.nextScheduledAtUtc && !article.activityAtUtc}
          onClick={() =>
            onOpenCalendar(article.nextScheduledAtUtc ?? article.activityAtUtc)
          }
        >
          Abrir hueco de calendario
        </button>
        {article.requiresAttention ? (
          <button
            type="button"
            data-testid="articulos-open-recovery"
            onClick={onOpenRecovery}
          >
            Abrir Recovery Center
          </button>
        ) : null}
        <button
          type="button"
          data-testid="articulos-detail-refresh"
          onClick={onRefresh}
        >
          Actualizar
        </button>
        <button
          type="button"
          data-testid="articulos-view-diagnostics"
          onClick={onToggleDiagnostics}
          aria-expanded={diagnosticsOpen}
        >
          {diagnosticsOpen ? "Ocultar diagnósticos" : "Ver diagnósticos"}
        </button>
      </div>

      {diagnosticsOpen ? (
        <div
          className="articulos-diagnostics"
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
