import { useEffect, useState, type ReactNode } from "react";
import type { SupervisionApiClient } from "../api/client";
import type { ArticleDetailResponse } from "../api/types";
import { Button, cn } from "./ui";

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (link) return <a key={index} href={link[2]} target="_blank" rel="noreferrer" className="text-accent underline">{link[1]}</a>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    return <span key={index}>{part}</span>;
  });
}

function FormattedMarkdown({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).filter(Boolean);
  return <div className="grid gap-4 leading-7 text-ink">{blocks.map((block, index) => {
    const lines = block.split("\n");
    if (/^#{1,3} /.test(lines[0])) { const level = lines[0].match(/^#+/)?.[0].length ?? 1; const Tag = (`h${Math.min(level, 3)}`) as "h1" | "h2" | "h3"; return <Tag key={index} className="text-xl font-black">{renderInline(lines[0].replace(/^#{1,3} /, ""))}</Tag>; }
    if (lines.every((line) => /^[-*] /.test(line))) return <ul key={index} className="list-disc pl-6">{lines.map((line) => <li key={line}>{renderInline(line.replace(/^[-*] /, ""))}</li>)}</ul>;
    return <p key={index}>{renderInline(lines.join(" "))}</p>;
  })}</div>;
}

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
          {mode === "edit" ? <textarea className="min-h-[420px] w-full rounded-control border border-border bg-surface-raised p-3 font-mono text-sm text-ink" value={content} onChange={(event) => setContent(event.target.value)} aria-label="Contenido Markdown" /> : <div className={cn("rounded-control border border-border bg-surface-raised p-4 text-sm") }><FormattedMarkdown content={content} /></div>}
          {message ? <p className="mt-3 text-sm font-bold text-accent" role="status">{message}</p> : null}
          {mode === "edit" ? <div className="mt-4 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={busy} onClick={() => void save()}>Guardar cambios</Button></div> : null}
        </> : null}
      </div>
    </div>
  );
}
