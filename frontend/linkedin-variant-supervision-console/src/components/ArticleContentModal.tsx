import { useEffect, useState } from "react";
import type { SupervisionApiClient } from "../api/client";
import type { ArticleDetailResponse } from "../api/types";
import { Button, cn } from "./ui";

export function ArticleContentModal({
  open,
  mode,
  campaignId,
  client,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: "preview" | "edit";
  campaignId: string | null;
  client: SupervisionApiClient;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [detail, setDetail] = useState<ArticleDetailResponse | null>(null);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!open || !campaignId) return;
    setDetail(null); setMessage(null); setBusy(true);
    void client.getArticleDetail(campaignId).then((value) => { setDetail(value); setContent(value.markdown_content); }).catch(() => setMessage("No se pudo cargar el artículo.")).finally(() => setBusy(false));
  }, [open, campaignId, client]);
  if (!open) return null;
  async function save() {
    if (!campaignId || !detail) return;
    setBusy(true); setMessage(null);
    try {
      await client.updateArticleContent(campaignId, { markdown_content: content, expected_version: detail.version });
      setMessage("Artículo guardado."); onSaved();
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo guardar el artículo."); }
    finally { setBusy(false); }
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={mode === "preview" ? "Preview del artículo" : "Editar artículo"}>
      <div className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-panel border border-border bg-surface p-5 shadow-panel">
        <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-black text-ink">{mode === "preview" ? "Preview del artículo" : "Editar artículo"}</h2><Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button></div>
        {busy && !detail ? <p className="text-muted">Cargando contenido…</p> : null}
        {detail ? <>
          <p className="mb-3 text-sm font-bold text-ink">{detail.title}</p>
          {mode === "edit" ? <textarea className="min-h-[420px] w-full rounded-control border border-border bg-surface-raised p-3 font-mono text-sm text-ink" value={content} onChange={(event) => setContent(event.target.value)} aria-label="Contenido Markdown" /> : <pre className={cn("whitespace-pre-wrap rounded-control border border-border bg-surface-raised p-4 text-sm leading-6 text-ink")}>{content}</pre>}
          {message ? <p className="mt-3 text-sm font-bold text-accent" role="status">{message}</p> : null}
          {mode === "edit" ? <div className="mt-4 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={busy} onClick={() => void save()}>Guardar cambios</Button></div> : null}
        </> : null}
      </div>
    </div>
  );
}
