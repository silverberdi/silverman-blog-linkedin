/**
 * US-113 — Artículos Markdown upload stepper (preview → mode → commit → result).
 */
import { useEffect, useId, useRef, useState } from "react";
import type { ArticleUploadMode, ArticleUploadResult } from "../api/types";
import { useSupervisionStore } from "../models/store";

type Step = "file" | "preview" | "mode" | "result";

export interface ArticleUploadModalProps {
  open: boolean;
  onClose: () => void;
}

function mutationModeLabel(dryRun: boolean): string {
  return dryRun ? "Vista previa (dry-run)" : "Commit real";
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
        setError(res.error || "Validación fallida.");
        setStep("preview");
        return;
      }
      setStep("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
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
        setError(res.error || "Commit fallido.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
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

  function goLinkedInPublications() {
    const id = result?.campaign_id || preview?.campaign_id;
    if (id) {
      setSelectedArticleId(id);
    }
    setActiveWorkArea("linkedin");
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

  return (
    <div
      className="article-upload-backdrop"
      data-testid="article-upload-modal"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div
        className="article-upload-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="article-upload-header">
          <h3 id={titleId}>Subir Markdown</h3>
          <p className="meta">
            Un solo archivo .md. Listo para la próxima corrida ≠ procesado ahora ≠
            programado en LinkedIn ≠ publicado en vivo en LinkedIn.
          </p>
          <p className="meta" data-testid="article-upload-dry-run-badge">
            Modo mutación: <strong>{mutationModeLabel(localDryRun)}</strong>
            {dryRunDefault ? " (dry-run global activo)" : ""}
          </p>
        </header>

        {step === "file" ? (
          <div className="article-upload-step" data-testid="article-upload-step-file">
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
            <div className="article-upload-actions">
              <button
                type="button"
                className="ghost-btn"
                data-testid="article-upload-cancel"
                onClick={onClose}
                disabled={busy}
              >
                Cancelar
              </button>
              <button
                type="button"
                data-testid="article-upload-run-preview"
                onClick={() => void runPreview()}
                disabled={busy || !file}
              >
                Validar / vista previa
              </button>
            </div>
          </div>
        ) : null}

        {step === "preview" && preview ? (
          <div className="article-upload-step" data-testid="article-upload-step-preview">
            <dl className="article-upload-preview-fields">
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
            <div className="article-upload-actions">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setStep("file")}
                disabled={busy}
              >
                Atrás
              </button>
              <button
                type="button"
                data-testid="article-upload-continue-mode"
                onClick={() => setStep("mode")}
                disabled={busy || !preview.ok}
              >
                Elegir modo
              </button>
            </div>
          </div>
        ) : null}

        {step === "mode" ? (
          <div className="article-upload-step" data-testid="article-upload-step-mode">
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
            <div className="article-upload-actions">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setStep("preview")}
                disabled={busy}
              >
                Atrás
              </button>
              <button
                type="button"
                data-testid="article-upload-confirm-commit"
                onClick={() => void runCommit()}
                disabled={busy}
              >
                {localDryRun ? "Confirmar vista previa" : "Confirmar commit"}
              </button>
            </div>
          </div>
        ) : null}

        {step === "result" && result ? (
          <div className="article-upload-step" data-testid="article-upload-step-result">
            <p data-testid="article-upload-result-status">
              {result.ok
                ? result.dry_run
                  ? "Vista previa OK — sin cambios duraderos."
                  : mode === "ready_only"
                    ? "Listo en ready para la próxima corrida."
                    : "Procesado ahora (programado ≠ en vivo en LinkedIn)."
                : "Falló — revisa el siguiente paso."}
            </p>
            {result.timeline && result.timeline.length > 0 ? (
              <ol data-testid="article-upload-timeline">
                {result.timeline.map((item) => (
                  <li key={`${item.step}-${item.status}`}>
                    {item.step}: {item.status}
                    {item.detail ? ` — ${item.detail}` : ""}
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
                {result.next_safe_step}
              </p>
            ) : null}
            {result.ok && result.mode === "process_now" ? (
              <p className="meta" data-testid="article-upload-linkedin-honesty">
                Programado en LinkedIn ≠ publicado en vivo en LinkedIn.
              </p>
            ) : null}
            <div className="article-upload-actions article-upload-nav">
              <button
                type="button"
                data-testid="article-upload-nav-article"
                onClick={goArticle}
              >
                Abrir Artículo
              </button>
              <button
                type="button"
                data-testid="article-upload-nav-calendar"
                onClick={goCalendar}
              >
                Abrir Calendario
              </button>
              {result.mode === "process_now" || result.planned_linkedin_schedule ? (
                <button
                  type="button"
                  data-testid="article-upload-nav-linkedin"
                  onClick={goLinkedInPublications}
                >
                  Abrir publicaciones LinkedIn
                </button>
              ) : null}
              {result.incomplete || (!result.ok && result.campaign_id) ? (
                <button
                  type="button"
                  data-testid="article-upload-nav-recovery"
                  onClick={goRecovery}
                >
                  Abrir Recovery Center
                </button>
              ) : null}
              <button
                type="button"
                className="ghost-btn"
                data-testid="article-upload-close"
                onClick={onClose}
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="article-upload-error" data-testid="article-upload-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
