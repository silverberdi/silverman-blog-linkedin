import { useState } from "react";
import type { SupervisionApiClient } from "../api/client";
import { Button } from "./ui";

function toUtc(value: string): string { return new Date(value).toISOString().replace(".000Z", "Z"); }
export function ArticleScheduleModal({ open, campaignId, blogPublished = false, xEnabled = false, client, onClose, onSaved }: { open: boolean; campaignId: string | null; blogPublished?: boolean; xEnabled?: boolean; client: SupervisionApiClient; onClose: () => void; onSaved: () => void }) {
  const [blog, setBlog] = useState(""); const [linkedin, setLinkedin] = useState(""); const [message, setMessage] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  if (!open) return null;
  async function save() {
    if (!campaignId || !blog) { setMessage("Elige fecha y hora para Blog."); return; }
    if (linkedin && new Date(linkedin) < new Date(blog)) { setMessage("LinkedIn no puede programarse antes que Blog."); return; }
    setBusy(true); setMessage(null);
    try { await client.scheduleArticle(campaignId, { blog_at_utc: toUtc(blog), linkedin_at_utc: linkedin ? toUtc(linkedin) : null }); setMessage("Programación guardada."); onSaved(); }
    catch { setMessage("No se pudo guardar la programación."); } finally { setBusy(false); }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Programar artículo"><div className="w-full max-w-lg rounded-panel border border-border bg-surface p-5 shadow-panel"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black text-ink">Programar publicaciones</h2><Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button></div><div className="grid gap-4"><label className="grid gap-1 text-sm font-bold text-ink">Blog{blogPublished ? <span className="rounded-control border border-border bg-surface-raised p-2 text-muted">Publicado en blog</span> : <input className="rounded-control border border-border bg-surface-raised p-2" type="datetime-local" value={blog} onChange={(e) => setBlog(e.target.value)} />}</label><label className="grid gap-1 text-sm font-bold text-ink">LinkedIn<input className="rounded-control border border-border bg-surface-raised p-2" type="datetime-local" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} /></label><label className="grid gap-1 text-sm font-bold text-ink">X<input disabled={!xEnabled} className="rounded-control border border-border bg-surface-raised p-2 disabled:opacity-50" type="datetime-local" aria-label={xEnabled ? "Fecha X" : "X no operativo"} />{!xEnabled ? <span className="text-xs text-muted">X no está operativo</span> : null}</label></div>{message ? <p className="mt-3 text-sm font-bold text-accent" role="status">{message}</p> : null}<div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={busy} onClick={() => void save()}>Guardar programación</Button></div></div></div>;
}
