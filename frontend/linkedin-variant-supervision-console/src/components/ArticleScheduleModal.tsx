import { useEffect, useState } from "react";
import type { SupervisionApiClient } from "../api/client";
import { Button } from "./ui";
import type { ArticleActionCapabilities } from "../api/types";

function toUtc(value: string): string { return new Date(value).toISOString().replace(".000Z", "Z"); }
export function ArticleScheduleModal({ open, campaignId, blogPublished = false, linkedinPackageReady = false, xEnabled = false, capabilities, client, onClose, onSaved, onGenerated }: { open: boolean; campaignId: string | null; blogPublished?: boolean; linkedinPackageReady?: boolean; xEnabled?: boolean; capabilities?: ArticleActionCapabilities; client: SupervisionApiClient; onClose: () => void; onSaved: () => void; onGenerated?: () => void }) {
  const [blog, setBlog] = useState(""); const [linkedin, setLinkedin] = useState(""); const [plan, setPlan] = useState<Array<{ variant?: string; scheduled_at_utc?: string; local_scheduled_at?: string }>>([]); const [message, setMessage] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [packageReady, setPackageReady] = useState(linkedinPackageReady);
  useEffect(() => { setPackageReady(linkedinPackageReady); }, [linkedinPackageReady]);
  const canMutate = typeof client.canMutate === "function" ? client.canMutate() : true;
  const canGenerate = canMutate && (capabilities?.generate_package?.allowed ?? true);
  const canSchedule = canMutate && (capabilities?.schedule?.allowed ?? true);
  if (!open) return null;
  async function generatePackage() {
    if (!campaignId || !canGenerate) { setMessage("No tienes permisos o el artículo no está listo para generar el paquete."); return; }
    setBusy(true); setMessage(null);
    try {
      const result = await client.generateLinkedInPackage(campaignId);
      if (result.status === "failed" || result.status === "error") throw new Error(result.errors?.[0] ?? "No se pudo generar el paquete LinkedIn.");
      if (result.campaign_id && result.campaign_id !== campaignId) throw new Error("campaign_identity_mismatch");
      const projection = await client.getFlowACampaignIndex();
      const persisted = projection.campaigns?.find((item) => item.campaign_id === campaignId);
      if (!persisted?.linkedin_package_ready) throw new Error("linkedin_package_persistence_mismatch");
      setPackageReady(true);
      setMessage("Paquete LinkedIn generado. Ya puedes elegir fecha y hora.");
      onGenerated?.();
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo generar el paquete LinkedIn."); } finally { setBusy(false); }
  }
  async function save() {
    if (!canSchedule) { setMessage("La programación no está disponible para este artículo."); return; }
    if (!campaignId || (!blog && !blogPublished)) { setMessage("Elige fecha y hora para Blog."); return; }
    if (!packageReady && linkedin) { setMessage("Genera primero el paquete LinkedIn."); return; }
    if (linkedin && new Date(linkedin) <= new Date()) { setMessage("La hora de LinkedIn debe ser futura."); return; }
    if (linkedin && blog && new Date(linkedin) < new Date(blog)) { setMessage("LinkedIn no puede programarse antes que Blog."); return; }
    setBusy(true); setMessage(null);
    try {
      const requestedLinkedin = linkedin ? toUtc(linkedin) : null;
      const result = await client.scheduleArticle(campaignId, { blog_at_utc: blog ? toUtc(blog) : null, linkedin_at_utc: requestedLinkedin, strategy: "weekly_editorial_v1" });
      if (result.campaign_id !== campaignId) throw new Error("campaign_identity_mismatch");
      if (requestedLinkedin) {
        const anchor = new Date(requestedLinkedin);
        const visibility = await client.getScheduleVisibility({ year: anchor.getUTCFullYear(), month: anchor.getUTCMonth() + 1 });
        const matching = visibility.items?.some((item) => item.campaign_id === campaignId && item.channel === "linkedin" && item.scheduled_at_utc === requestedLinkedin);
        if (!matching) throw new Error("schedule_persistence_mismatch");
      }
      setPlan(result.variant_schedules ?? []); setMessage("Programación guardada."); onSaved();
    }
    catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo guardar la programación."); } finally { setBusy(false); }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Programar artículo"><div className="w-full max-w-lg rounded-panel border border-border bg-surface p-5 shadow-panel"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black text-ink">Programar publicaciones</h2><Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button></div><div className="grid gap-4"><label className="grid gap-1 text-sm font-bold text-ink">Blog{blogPublished ? <span className="rounded-control border border-border bg-surface-raised p-2 text-muted">Publicado en blog</span> : <input className="rounded-control border border-border bg-surface-raised p-2" type="datetime-local" value={blog} onChange={(e) => setBlog(e.target.value)} />}</label>{packageReady ? <label className="grid gap-1 text-sm font-bold text-ink">LinkedIn<span className="text-xs text-muted">Primer envío; los otros dos se calculan automáticamente</span><input className="rounded-control border border-border bg-surface-raised p-2" aria-label="LinkedIn" type="datetime-local" value={linkedin} onChange={(e) => { setLinkedin(e.target.value); setPlan([]); }} /></label> : <div className="rounded-control border border-border bg-surface-raised p-3 text-sm text-muted"><p>LinkedIn necesita un paquete antes de programarse.</p><Button className="mt-2" disabled={busy || !canGenerate} onClick={() => void generatePackage()}>Generar paquete LinkedIn</Button></div>}{plan.length > 0 ? <div className="rounded-control border border-border bg-surface-raised p-3 text-sm text-muted"><strong className="text-ink">Programación guardada</strong>{plan.map((item, index) => <div key={`${item.variant}-${index}`} className="mt-1 flex justify-between"><span>{index + 1}. {item.variant}</span><span>{item.local_scheduled_at ?? item.scheduled_at_utc}</span></div>)}</div> : null}<label className="grid gap-1 text-sm font-bold text-ink">X<input disabled={!xEnabled} className="rounded-control border border-border bg-surface-raised p-2 disabled:opacity-50" type="datetime-local" aria-label={xEnabled ? "Fecha X" : "X no operativo"} />{!xEnabled ? <span className="text-xs text-muted">X no está operativo</span> : null}</label></div>{message ? <p className="mt-3 text-sm font-bold text-accent" role="status">{message}</p> : null}<div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={busy || !canSchedule || (!packageReady && !blogPublished)} onClick={() => void save()}>Programar</Button></div></div></div>;
}
