import { useEffect, useState } from "react";
import type { SupervisionApiClient } from "../api/client";
import { Button } from "./ui";

function toUtc(value: string): string { return new Date(value).toISOString().replace(".000Z", "Z"); }
export function ArticleScheduleModal({ open, campaignId, blogPublished = false, linkedinPackageReady = false, xEnabled = false, client, onClose, onSaved, onGenerated }: { open: boolean; campaignId: string | null; blogPublished?: boolean; linkedinPackageReady?: boolean; xEnabled?: boolean; client: SupervisionApiClient; onClose: () => void; onSaved: () => void; onGenerated?: () => void }) {
  const [blog, setBlog] = useState(""); const [linkedin, setLinkedin] = useState(""); const [plan, setPlan] = useState<Array<{ variant?: string; scheduled_at_utc?: string; local_scheduled_at?: string }>>([]); const [message, setMessage] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [packageReady, setPackageReady] = useState(linkedinPackageReady);
  useEffect(() => { setPackageReady(linkedinPackageReady); }, [linkedinPackageReady]);
  if (!open) return null;
  async function generatePackage() {
    if (!campaignId) return;
    setBusy(true); setMessage(null);
    try {
      const result = await client.generateLinkedInPackage(campaignId);
      if (result.status === "failed" || result.status === "error") throw new Error(result.errors?.[0] ?? "No se pudo generar el paquete LinkedIn.");
      setPackageReady(true);
      setMessage("Paquete LinkedIn generado. Ya puedes elegir fecha y hora.");
      onGenerated?.();
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo generar el paquete LinkedIn."); } finally { setBusy(false); }
  }
  async function save() {
    if (!campaignId || (!blog && !blogPublished)) { setMessage("Elige fecha y hora para Blog."); return; }
    if (!packageReady && linkedin) { setMessage("Genera primero el paquete LinkedIn."); return; }
    if (linkedin && new Date(linkedin) <= new Date()) { setMessage("La hora de LinkedIn debe ser futura."); return; }
    if (linkedin && blog && new Date(linkedin) < new Date(blog)) { setMessage("LinkedIn no puede programarse antes que Blog."); return; }
    setBusy(true); setMessage(null);
    try { const result = await client.scheduleArticle(campaignId, { blog_at_utc: blog ? toUtc(blog) : null, linkedin_at_utc: linkedin ? toUtc(linkedin) : null, strategy: "weekly_editorial_v1" }); setPlan(result.variant_schedules ?? []); setMessage("Programación guardada."); onSaved(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo guardar la programación."); } finally { setBusy(false); }
  }
  async function preview() {
    if (!campaignId || (!blog && !blogPublished) || !linkedin) { setMessage("Elige Blog y el primer envío de LinkedIn."); return; }
    setBusy(true); setMessage(null);
    try { const result = await client.scheduleArticle(campaignId, { blog_at_utc: blog ? toUtc(blog) : null, linkedin_at_utc: toUtc(linkedin), strategy: "weekly_editorial_v1", dry_run: true }); setPlan(result.variant_schedules ?? []); setMessage("Secuencia calculada. Revisa las tres fechas antes de guardar."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo calcular la secuencia."); } finally { setBusy(false); }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Programar artículo"><div className="w-full max-w-lg rounded-panel border border-border bg-surface p-5 shadow-panel"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black text-ink">Programar publicaciones</h2><Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button></div><div className="grid gap-4"><label className="grid gap-1 text-sm font-bold text-ink">Blog{blogPublished ? <span className="rounded-control border border-border bg-surface-raised p-2 text-muted">Publicado en blog</span> : <input className="rounded-control border border-border bg-surface-raised p-2" type="datetime-local" value={blog} onChange={(e) => setBlog(e.target.value)} />}</label>{packageReady ? <label className="grid gap-1 text-sm font-bold text-ink">LinkedIn<span className="text-xs text-muted">Primer envío; los otros dos se calculan automáticamente</span><input className="rounded-control border border-border bg-surface-raised p-2" aria-label="LinkedIn" type="datetime-local" value={linkedin} onChange={(e) => { setLinkedin(e.target.value); setPlan([]); }} /></label> : <div className="rounded-control border border-border bg-surface-raised p-3 text-sm text-muted"><p>LinkedIn necesita un paquete antes de programarse.</p><Button className="mt-2" disabled={busy} onClick={() => void generatePackage()}>Generar paquete LinkedIn</Button></div>}{plan.length > 0 ? <div className="rounded-control border border-border bg-surface-raised p-3 text-sm text-muted"><strong className="text-ink">Secuencia calculada</strong>{plan.map((item, index) => <div key={`${item.variant}-${index}`} className="mt-1 flex justify-between"><span>{index + 1}. {item.variant}</span><span>{item.local_scheduled_at ?? item.scheduled_at_utc}</span></div>)}</div> : null}<label className="grid gap-1 text-sm font-bold text-ink">X<input disabled={!xEnabled} className="rounded-control border border-border bg-surface-raised p-2 disabled:opacity-50" type="datetime-local" aria-label={xEnabled ? "Fecha X" : "X no operativo"} />{!xEnabled ? <span className="text-xs text-muted">X no está operativo</span> : null}</label></div>{message ? <p className="mt-3 text-sm font-bold text-accent" role="status">{message}</p> : null}<div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button>{packageReady && linkedin ? <Button variant="ghost" disabled={busy} onClick={() => void preview()}>Previsualizar</Button> : null}<Button disabled={busy || (!packageReady && !blogPublished)} onClick={() => void save()}>Guardar programación</Button></div></div></div>;
}
