import { useEffect, useRef, useState } from "react";
import type { ArticleUploadResult } from "../api/types";
import { useSupervisionStore } from "../models/store";
import { Button } from "./ui";

export function CreateArticleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { client, refreshAll, setStatusBanner } = useSupervisionStore();
  const [file, setFile] = useState<File | null>(null);
  const [validation, setValidation] = useState<ArticleUploadResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setFile(null); setValidation(null); setBusy(false); setDragging(false); setError(null);
  }, [open]);

  if (!open) return null;

  function choose(next: File | null) {
    setError(null); setValidation(null);
    if (!next) return;
    if (!next.name.toLowerCase().endsWith(".md")) {
      setFile(null); setError("Selecciona un único archivo Markdown (.md)."); return;
    }
    setFile(next);
  }

  async function validateAndCommit() {
    if (!file) { setError("Arrastra un archivo .md o selecciónalo."); return; }
    setBusy(true); setError(null);
    try {
      const checked = await client.previewArticleUpload(file);
      setValidation(checked);
      if (!checked.ok) { setError(checked.error || "El Markdown no pasó la validación."); return; }
      const result = await client.commitArticleUpload(file, { mode: "ready_only", dryRun: false });
      if (!result.ok || result.dry_run) { setError(result.error || "No se pudo agregar el artículo."); return; }
      await refreshAll({ quiet: true, preserveActionBanner: true });
      setStatusBanner({ kind: "ok", text: "Artículo agregado a la lista. La programación sigue siendo una acción separada." });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo validar el archivo.");
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="presentation" onClick={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div className="w-full max-w-xl rounded-panel border border-border bg-surface p-5 shadow-panel" role="dialog" aria-modal="true" aria-labelledby="create-article-title">
        <div className="flex items-start justify-between gap-3">
          <div><p className="eyebrow">Nuevo artículo</p><h3 id="create-article-title" className="text-xl font-black text-ink">Agregar Markdown</h3></div>
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy} aria-label="Cerrar">×</Button>
        </div>
        <label className={`mt-5 grid min-h-48 cursor-pointer place-items-center rounded-panel border-2 border-dashed p-6 text-center transition ${dragging ? "border-accent bg-accent/10" : "border-border-strong bg-surface-raised hover:border-accent/70"}`} data-testid="create-article-dropzone" onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files?.[0] ?? null); }}>
          <input ref={inputRef} className="sr-only" type="file" accept=".md,text/markdown" data-testid="create-article-file-input" onChange={(event) => choose(event.target.files?.[0] ?? null)} />
          <span><strong className="block text-lg text-ink">Arrastra aquí tu archivo .md</strong><span className="mt-1 block text-sm text-muted">o haz clic para seleccionarlo</span>{file ? <span className="mt-3 block font-bold text-accent">{file.name}</span> : null}</span>
        </label>
        {validation?.ok ? <p className="mt-3 text-sm text-success">Validado: {validation.title || file?.name}. Se agregará a Artículos, sin programarlo.</p> : null}
        {error ? <p className="mt-3 rounded-control border border-danger/50 bg-danger-soft p-3 text-sm text-danger" role="alert">{error}</p> : null}
        <div className="mt-5 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button><Button type="button" onClick={() => void validateAndCommit()} disabled={!file || busy}>{busy ? "Validando…" : "Agregar artículo"}</Button></div>
      </div>
    </div>
  );
}
