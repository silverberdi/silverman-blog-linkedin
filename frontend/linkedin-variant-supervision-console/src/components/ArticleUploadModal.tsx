/**
 * US-113 — Artículos Markdown upload stepper (preview → mode → commit → result).
 */
import { useEffect, useId, useRef, useState } from "react";
import type { ApiError } from "../api/errors";
import { explainErrorCodes } from "../api/errors";
import type { ArticleUploadMode, ArticleUploadResult } from "../api/types";
import { useSupervisionStore } from "../models/store";
import { OperationalMessage, StatusBadge, type OperationalTone } from "./OperationalMessage";
import { Button, cn } from "./ui";

type Step = "file" | "preview" | "mode" | "result";

export interface ArticleUploadModalProps {
  open: boolean;
  onClose: () => void;
}

function mutationModeLabel(dryRun: boolean): string {
  return dryRun ? "Vista previa (dry-run)" : "Commit real";
}

function stepIndex(step: Step): number {
  return { file: 1, preview: 2, mode: 3, result: 4 }[step];
}

function uploadTone(res: ArticleUploadResult | null, fallback: OperationalTone = "info"): OperationalTone {
  if (!res) {
    return fallback;
  }
  if (!res.ok) {
    return "danger";
  }
  if (res.dry_run) {
    return "info";
  }
  if (res.incomplete) {
    return "warning";
  }
  return "success";
}

function resultWhat(result: ArticleUploadResult, mode: ArticleUploadMode): string {
  if (!result.ok) {
    return uploadResultError(result, "El procesamiento no terminó correctamente.");
  }
  if (result.dry_run) {
    return "La vista previa terminó OK y no hizo cambios duraderos.";
  }
  if (mode === "ready_only") {
    return "El Markdown quedó en ready para la próxima corrida de Flow A.";
  }
  return "Flow A procesó el artículo ahora y dejó LinkedIn programado según estrategia.";
}

function uploadResultError(result: ArticleUploadResult, fallback: string): string {
  if (result.error_code === "duplicate_slug") {
    return "Ya existe un artículo con este slug. Es un duplicado o una colisión de URL.";
  }
  if (result.error_code === "invalid_markdown_frontmatter") {
    return "El frontmatter del Markdown es inválido o está incompleto. Revisa que incluya: title, audience, type, language, layout: post, date, categories, tags, description e image.";
  }
  if (result.error_code === "process_now_failed") {
    return "Procesar ahora falló durante Flow A. Puede existir trabajo parcial.";
  }
  return translateUploadMessage(result.error) || fallback;
}

function translateUploadMessage(message: string | null | undefined): string | null {
  if (!message) {
    return null;
  }
  const normalized = message.toLowerCase();
  if (
    normalized.includes("article with this slug already exists") ||
    normalized.includes("duplicate/collision")
  ) {
    return "Ya existe un artículo con este slug. Usa otro slug o revisa el artículo existente antes de reintentar.";
  }
  if (
    normalized.includes("markdown frontmatter is invalid") ||
    normalized.includes("frontmatter is missing required fields")
  ) {
    return "El frontmatter del Markdown es inválido o está incompleto. Revisa los campos requeridos antes de reintentar.";
  }
  if (normalized.includes("process-now failed")) {
    return "Procesar ahora falló durante Flow A. Revisa el Centro de recuperación si se creó trabajo parcial.";
  }
  if (normalized.includes("open recovery center")) {
    return "Abre el Centro de recuperación si se creó trabajo parcial.";
  }
  return message;
}

function uploadNextStep(result: ArticleUploadResult | null): string | null {
  return translateUploadMessage(result?.next_safe_step);
}

function completedFrontmatterFields(result: ArticleUploadResult | null): string[] {
  if (!result?.frontmatter_completion) {
    return [];
  }
  return Object.keys(result.frontmatter_completion).sort();
}

function formatUploadError(err: unknown): string {
  const apiErr = err as ApiError | undefined;
  if (apiErr?.httpStatus === 504) {
    return (
      "El worker tardó demasiado en responder mientras procesaba Flow A. " +
      "El archivo puede estar correcto; refresca Artículos/Calendario y revisa Recovery Center antes de reintentar."
    );
  }
  if (apiErr?.codes?.length) {
    const explained = explainErrorCodes(apiErr.codes);
    if (explained && !explained.startsWith("Request failed without")) {
      return explained;
    }
  }
  if (apiErr?.message) {
    return translateUploadMessage(apiErr.message) || apiErr.message;
  }
  if (err instanceof Error) {
    return translateUploadMessage(err.message) || err.message;
  }
  if (typeof err === "string") {
    return translateUploadMessage(err) || err;
  }
  return "No se recibió un diagnóstico legible. Reintenta o revisa el log del worker.";
}

export function ArticleUploadModal({ open, onClose }: ArticleUploadModalProps) {
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { client, dryRunDefault, refreshAll, setActiveWorkArea, setSelectedArticleId, setSistemaRecoveryFocus, setSelectedRecoveryCampaignId, setSelectedDayKey, setActiveView } =
    useSupervisionStore();

  const [step, setStep] = useState<Step>("file");
  const [file, setFile] = useState<File | null>(null);
  const [localDryRun, setLocalDryRun] = useState(true);
  const [mode, setMode] = useState<ArticleUploadMode>("ready_only");
  const [preview, setPreview] = useState<ArticleUploadResult | null>(null);
  const [result, setResult] = useState<ArticleUploadResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setStep("file");
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    setBusy(false);
    setLocalDryRun(dryRunDefault);
    setMode("ready_only");
  }, [open, dryRunDefault]);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) {
    return null;
  }

  async function runPreview() {
    if (!file) {
      setError("Elige un archivo Markdown (.md).");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await client.previewArticleUpload(file);
      setPreview(res);
      if (!res.ok) {
        setError(uploadResultError(res, "Validación fallida."));
        setStep("preview");
        return;
      }
      setStep("preview");
    } catch (err) {
      setError(formatUploadError(err));
    } finally {
      setBusy(false);
    }
  }

  async function runCommit() {
    if (!file) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await client.commitArticleUpload(file, {
        mode,
        dryRun: localDryRun,
      });
      setResult(res);
      setStep("result");
      if (res.ok && !res.dry_run) {
        await refreshAll({ quiet: true, preserveActionBanner: true });
      }
      if (!res.ok) {
        setError(uploadResultError(res, "Commit fallido."));
      }
    } catch (err) {
      setError(formatUploadError(err));
      setStep("result");
    } finally {
      setBusy(false);
    }
  }

  function goArticle() {
    const id = result?.campaign_id || preview?.campaign_id;
    if (id) {
      setSelectedArticleId(id);
    }
    setActiveWorkArea("articulos");
    onClose();
  }

  function goCalendar() {
    const date = result?.publication_date || preview?.publication_date;
    if (date) {
      setSelectedDayKey(date);
    }
    setActiveView("month");
    setActiveWorkArea("calendario");
    onClose();
  }

  function goRecovery() {
    const id = result?.campaign_id || preview?.campaign_id;
    if (id) {
      setSelectedRecoveryCampaignId(id);
      setSistemaRecoveryFocus(true);
    }
    setActiveWorkArea("sistema");
    onClose();
  }

  const showStandaloneError =
    Boolean(error) &&
    !(step === "preview" && preview && !preview.ok) &&
    !(step === "result" && result && !result.ok);
  const standaloneError = showStandaloneError ? error : null;

  function goLinkedInPublications() {
    const id = result?.campaign_id || preview?.campaign_id;
    if (id) {
      setSelectedArticleId(id);
    }
    setActiveWorkArea("calendario");
    onClose();
  }

  function readyOnlyScanCopy(res: ArticleUploadResult): string {
    if (res.expected_next_scan_known && res.expected_next_scan_at_utc) {
      return `Estado ready: ${res.ready_intake_status ?? "ready_for_next_run"}. Próximo escaneo estimado: ${res.expected_next_scan_at_utc}${
        res.expected_next_scan_note ? ` — ${res.expected_next_scan_note}` : ""
      }`;
    }
    return "Estado ready: en intake para la próxima corrida. El próximo escaneo programado no está disponible ahora (no se inventa una hora).";
  }

  function renderFrontmatterCompletion(res: ArticleUploadResult | null) {
    const fields = completedFrontmatterFields(res);
    if (!fields.length) {
      return null;
    }
    return (
      <div
        className="article-upload-completion"
        data-testid="article-upload-frontmatter-completion"
      >
        <p className="meta">
          Metadatos completados para validar Flow A. Esta nota es solo de consola;
          no se escribe como marca en el blog ni en LinkedIn.
        </p>
        <div className="status-badge-row">
          {fields.map((field) => (
            <StatusBadge key={field} tone="info">
              {field}
            </StatusBadge>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="article-upload-backdrop fixed inset-0 z-50 grid place-items-center bg-black/70 p-3"
      data-testid="article-upload-modal"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div
        className="article-upload-dialog grid max-h-[min(88vh,56rem)] w-full max-w-5xl overflow-hidden rounded-panel border border-border bg-surface shadow-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="article-upload-header grid gap-2 border-b border-border p-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div className="min-w-0">
            <p className="eyebrow">Nuevo artículo</p>
            <h3 id={titleId} className="text-xl font-black text-ink">Subir Markdown</h3>
            <p className="meta">
              Un solo archivo .md. Ready ≠ procesado ahora ≠ programado en LinkedIn ≠ publicado en vivo en LinkedIn.
            </p>
          </div>
          <StatusBadge tone={localDryRun ? "info" : "warning"}>
            {mutationModeLabel(localDryRun)}
          </StatusBadge>
          <ol className="article-upload-stepper col-span-full grid grid-cols-4 gap-2" data-testid="article-upload-stepper">
            {[
              ["file", "Archivo"],
              ["preview", "Validación"],
              ["mode", "Modo"],
              ["result", "Resultado"],
            ].map(([id, label], index) => (
              <li
                key={id}
                className={cn(
                  "rounded-control border border-border bg-surface-raised px-2 py-1 text-xs font-black text-muted",
                  stepIndex(step) >= index + 1 && "is-active border-accent/60 bg-accent/[0.12] text-accent",
                )}
                data-current={step === id ? "true" : "false"}
              >
                <span>{index + 1}</span>
                {label}
              </li>
            ))}
          </ol>
          <p className="meta col-span-full" data-testid="article-upload-dry-run-badge">
            {dryRunDefault ? "Dry-run global activo. " : ""}
            Cambia a commit real solo cuando quieras escribir archivos o ejecutar Flow A.
          </p>
        </header>

        {step === "file" ? (
          <div className="article-upload-step grid gap-3 overflow-auto p-3" data-testid="article-upload-step-file">
            <OperationalMessage
              tone="info"
              title="Carga controlada"
              what="Vas a cargar un solo archivo Markdown desde la consola."
              why="Evita copiar archivos por SSH y mantiene validación, auditoría y seguridad en el servidor."
              next="Elige un .md y ejecuta la vista previa antes de cualquier cambio."
              notAutomatic="No se aceptan imágenes; la imagen se genera con Flow A."
              testId="article-upload-file-guidance"
            />
            <label className="article-upload-file-field">
              <span>Archivo Markdown</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,text/markdown,text/plain"
                data-testid="article-upload-file-input"
                onChange={(e) => {
                  const next = e.target.files?.[0] ?? null;
                  setFile(next);
                  setError(null);
                }}
              />
            </label>
            <p className="meta">
              No se aceptan imágenes. La imagen del artículo se genera con Flow A.
            </p>
            <div className="article-upload-actions flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                data-testid="article-upload-cancel"
                onClick={onClose}
                disabled={busy}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                data-testid="article-upload-run-preview"
                onClick={() => void runPreview()}
                disabled={busy || !file}
              >
                Validar / vista previa
              </Button>
            </div>
          </div>
        ) : null}

        {step === "preview" && preview ? (
          <div className="article-upload-step grid gap-3 overflow-auto p-3" data-testid="article-upload-step-preview">
            <OperationalMessage
              tone={uploadTone(preview)}
              title={preview.ok ? "Markdown validado" : "Markdown rechazado"}
              what={
                preview.ok
                  ? "La estructura básica pasó validación y se pudo calcular el plan."
                  : uploadResultError(preview, "La validación no pudo completarse.")
              }
              why={
                preview.ok
                  ? "Ahora puedes decidir si dejarlo en ready o procesarlo inmediatamente."
                  : "No se debe escribir en ready ni ejecutar Flow A con contenido inválido o duplicado."
              }
              next={
                preview.ok
                  ? "Revisa título, slug, estrategia y programación antes de elegir modo."
                  : "Corrige el archivo o usa otro slug y vuelve a validar."
              }
              notAutomatic="Esta vista previa no escribe archivos, no genera imagen y no agenda LinkedIn."
              testId="article-upload-preview-guidance"
            />
            <dl className="article-upload-preview-fields grid gap-2 md:grid-cols-2">
              <div>
                <dt>Archivo normalizado</dt>
                <dd>{preview.normalized_filename ?? "—"}</dd>
              </div>
              <div>
                <dt>Título</dt>
                <dd>{preview.title ?? "—"}</dd>
              </div>
              <div>
                <dt>Slug</dt>
                <dd>{preview.slug ?? "—"}</dd>
              </div>
              <div>
                <dt>Fecha</dt>
                <dd>{preview.publication_date ?? "—"}</dd>
              </div>
              <div>
                <dt>Destino intake</dt>
                <dd>{preview.target_intake_location ?? "blog-posts/ready"}</dd>
              </div>
              <div>
                <dt>Estrategia</dt>
                <dd>{preview.selected_strategy ?? "—"}</dd>
              </div>
              <div>
                <dt>ID técnico</dt>
                <dd className="meta">{preview.campaign_id ?? "—"}</dd>
              </div>
            </dl>
            {preview.planned_linkedin_schedule ? (
              <div data-testid="article-upload-planned-schedule">
                <p className="meta">Plan LinkedIn (programado ≠ en vivo):</p>
                <ul>
                  {Object.entries(preview.planned_linkedin_schedule).map(([k, v]) => (
                    <li key={k}>
                      {k}: {v}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {renderFrontmatterCompletion(preview)}
            <div className="article-upload-actions flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep("file")}
                disabled={busy}
              >
                Atrás
              </Button>
              {!preview.ok && preview.error_code === "duplicate_slug" && preview.campaign_id ? (
                <>
                  <Button
                    type="button"
                    data-testid="article-upload-open-existing"
                    onClick={goArticle}
                    disabled={busy}
                  >
                    Abrir artículo existente
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    data-testid="article-upload-open-existing-calendar"
                    onClick={goCalendar}
                    disabled={busy}
                  >
                    Ver en calendario
                  </Button>
                </>
              ) : null}
              <Button
                type="button"
                data-testid="article-upload-continue-mode"
                onClick={() => setStep("mode")}
                disabled={busy || !preview.ok}
              >
                Elegir modo
              </Button>
            </div>
          </div>
        ) : null}

        {step === "mode" ? (
          <div className="article-upload-step grid gap-3 overflow-auto p-3" data-testid="article-upload-step-mode">
            <OperationalMessage
              tone={localDryRun ? "info" : "warning"}
              title="Elige cómo avanzar"
              what={
                mode === "ready_only"
                  ? "Ready-only dejará el archivo para la próxima corrida."
                  : "Procesar ahora ejecutará Flow A desde esta acción."
              }
              why="Son operaciones distintas: ready no ejecuta; process-now ejecuta imagen, blog/package/schedule según Flow A."
              next="Confirma dry-run para revisar o desmárcalo para commit real."
              notAutomatic="Ninguna opción publica directamente en vivo en LinkedIn."
              testId="article-upload-mode-guidance"
            />
            <fieldset className="article-upload-modes">
              <legend>Modo de commit</legend>
              <label>
                <input
                  type="radio"
                  name="article-upload-mode"
                  value="ready_only"
                  checked={mode === "ready_only"}
                  data-testid="article-upload-mode-ready"
                  onChange={() => setMode("ready_only")}
                />
                <span>
                  <strong>Dejar en ready / próxima corrida</strong>
                  <br />
                  <span className="meta">
                    Escribe el Markdown en ready. El escaneo diario n8n/Flow A sigue
                    siendo responsable de la ejecución.
                  </span>
                </span>
              </label>
              <label>
                <input
                  type="radio"
                  name="article-upload-mode"
                  value="process_now"
                  checked={mode === "process_now"}
                  data-testid="article-upload-mode-process"
                  onChange={() => setMode("process_now")}
                />
                <span>
                  <strong>Procesar ahora</strong>
                  <br />
                  <span className="meta">
                    Ejecuta Flow A ahora (imagen, paquete, programación). No publica
                    en vivo en LinkedIn.
                  </span>
                </span>
              </label>
            </fieldset>
            <label className="article-upload-dry-run-toggle">
              <input
                type="checkbox"
                data-testid="article-upload-dry-run-toggle"
                checked={localDryRun}
                onChange={(e) => setLocalDryRun(e.target.checked)}
              />
              Vista previa (dry-run) — desmarcar solo para commit real
            </label>
            <div className="article-upload-actions flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep("preview")}
                disabled={busy}
              >
                Atrás
              </Button>
              <Button
                type="button"
                data-testid="article-upload-confirm-commit"
                onClick={() => void runCommit()}
                disabled={busy}
              >
                {localDryRun ? "Confirmar vista previa" : "Confirmar commit"}
              </Button>
            </div>
          </div>
        ) : null}

        {step === "result" && result ? (
          <div className="article-upload-step grid gap-3 overflow-auto p-3" data-testid="article-upload-step-result">
            <OperationalMessage
              tone={uploadTone(result)}
              title={result.ok ? "Resultado de operación" : "Operación incompleta o fallida"}
              what={resultWhat(result, mode)}
              why={
                result.ok
                  ? "El estado determina si debes esperar la corrida, revisar calendario o abrir el artículo."
                  : "Puede existir trabajo parcial que requiera Recovery Center o corrección del archivo/configuración."
              }
              next={uploadNextStep(result) || "Abre Artículo, Calendario o Centro de recuperación según corresponda."}
              notAutomatic="Programado en LinkedIn no significa publicado en vivo en LinkedIn."
              testId="article-upload-result-status"
            />
            {result.timeline && result.timeline.length > 0 ? (
              <ol className="article-upload-timeline" data-testid="article-upload-timeline">
                {result.timeline.map((item) => (
                  <li key={`${item.step}-${item.status}`}>
                    <span className="timeline-step">{item.step}</span>
                    <StatusBadge tone={item.status === "failed" ? "danger" : item.status === "completed" ? "success" : "info"}>
                      {item.status}
                    </StatusBadge>
                    {item.detail ? <span className="meta">{item.detail}</span> : null}
                  </li>
                ))}
              </ol>
            ) : null}
            {result.ok && !result.dry_run && result.mode === "ready_only" ? (
              <p className="meta" data-testid="article-upload-ready-scan">
                {readyOnlyScanCopy(result)}
              </p>
            ) : null}
            {result.next_safe_step ? (
              <p className="meta" data-testid="article-upload-next-step">
                {uploadNextStep(result)}
              </p>
            ) : null}
            {renderFrontmatterCompletion(result)}
            {result.ok && result.mode === "process_now" ? (
              <p className="meta" data-testid="article-upload-linkedin-honesty">
                Programado en LinkedIn ≠ publicado en vivo en LinkedIn.
              </p>
            ) : null}
            <div className="article-upload-actions article-upload-nav flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                data-testid="article-upload-nav-article"
                onClick={goArticle}
              >
                Abrir Artículo
              </Button>
              <Button
                type="button"
                data-testid="article-upload-nav-calendar"
                onClick={goCalendar}
              >
                Abrir Calendario
              </Button>
              {result.mode === "process_now" || result.planned_linkedin_schedule ? (
                <Button
                  type="button"
                  data-testid="article-upload-nav-linkedin"
                  onClick={goLinkedInPublications}
                >
                  Abrir en Calendario
                </Button>
              ) : null}
              {result.incomplete || (!result.ok && result.campaign_id) ? (
                <Button
                  type="button"
                  variant="danger"
                  data-testid="article-upload-nav-recovery"
                  onClick={goRecovery}
                >
                  Abrir Centro de recuperación
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                data-testid="article-upload-close"
                onClick={onClose}
              >
                Cerrar
              </Button>
            </div>
          </div>
        ) : null}

        {standaloneError ? (
          <OperationalMessage
            tone="danger"
            title="No se pudo continuar"
            what={standaloneError}
            why={
              standaloneError.includes("tardó demasiado")
                ? "La operación larga pudo seguir corriendo en el servidor aunque el navegador recibiera timeout."
                : "El sistema bloqueó la operación para evitar duplicados, contenido inválido o una ejecución incompleta."
            }
            next={
              standaloneError.includes("tardó demasiado")
                ? "Refresca la consola y revisa Artículos, Calendario o Centro de recuperación. Reintenta solo si no se creó ningún avance."
                : "Corrige el archivo, cambia el modo o abre el Centro de recuperación si se creó trabajo parcial."
            }
            testId="article-upload-error"
          />
        ) : null}
      </div>
    </div>
  );
}
