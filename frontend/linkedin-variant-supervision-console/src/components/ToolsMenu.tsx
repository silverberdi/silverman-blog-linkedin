/**
 * Explicit operational configuration surface. This intentionally lives in Sistema:
 * execution mode and channel actions are not global navigation.
 */
import { useMemo, useState } from "react";
import { explainErrorCodes, type ApiError } from "../api/errors";
import { publicationStateLabel } from "../models/supervision";
import { useSupervisionStore } from "../models/store";
import { GapSettingsModal } from "./GapSettingsModal";

export function OperationsSettingsPanel() {
  const [gapSettingsOpen, setGapSettingsOpen] = useState(false);
  const [xBusyId, setXBusyId] = useState<string | null>(null);
  const {
    canMutate,
    client,
    dryRunDefault,
    setDryRunDefault,
    refreshAll,
    scheduleSnapshot,
    pushToast,
  } = useSupervisionStore();

  const xCandidates = useMemo(
    () =>
      (scheduleSnapshot?.items ?? [])
        .filter(
          (item) =>
            item.channel === "x" &&
            !item.blocked &&
            !item.critical &&
            item.publicationState !== "published" &&
            item.publicationState !== "cancelled",
        )
        .sort((a, b) =>
          (a.scheduledAtUtc ?? "").localeCompare(b.scheduledAtUtc ?? ""),
        )
        .slice(0, 3),
    [scheduleSnapshot?.items],
  );

  async function publishXNow(
    campaignId: string | null,
    xPostId: string | null,
    dryRun: boolean,
  ) {
    if (!campaignId || !xPostId || !canMutate) {
      pushToast({
        kind: "error",
        text: "No hay permisos o falta el identificador de la publicación X.",
      });
      return;
    }
    if (!dryRun && !window.confirm("Enviar ahora esta publicación X por Buffer?")) {
      return;
    }
    const busyKey = `${campaignId}:${xPostId}:${dryRun ? "preview" : "real"}`;
    setXBusyId(busyKey);
    try {
      const result = await client.publishXDuePosts({
        campaign_id: campaignId,
        x_post_id: xPostId,
        dry_run: dryRun,
        publish_now: true,
      });
      const published = (result.results ?? []).some(
        (row) => row.status === "completed" && row.publish_state === "published",
      );
      if (dryRun) {
        pushToast({
          kind: "info",
          text: `Vista previa X lista para ${xPostId}: no se llamó a Buffer.`,
        });
        return;
      }
      pushToast({
        kind: published ? "ok" : "info",
        text: published
          ? `Publicación X enviada por Buffer: ${xPostId}.`
          : `Buffer respondió sin evidencia final para ${xPostId}; revisa Sistema > X Health.`,
      });
      await refreshAll({ preserveActionBanner: true });
    } catch (err) {
      const apiErr = err as ApiError;
      const text =
        apiErr?.codes?.length
          ? explainErrorCodes(apiErr.codes)
          : apiErr?.message || String(err);
      pushToast({ kind: "error", text });
    } finally {
      setXBusyId(null);
    }
  }

  return (
    <section className="operation-settings-panel" data-testid="operation-settings-panel">
      <header className="operation-settings-header">
        <div>
          <p className="eyebrow">Operación</p>
          <h3>Modo de ejecución y canales</h3>
          <p className="meta">
            Los cambios reales se activan aquí; cada acción conserva además su propia vista previa.
          </p>
        </div>
        <div className="mode-toggle">
          <input
            type="checkbox"
            id="system-dry-run-default"
            data-testid="shell-dry-run-default"
            checked={dryRunDefault}
            onChange={(event) => setDryRunDefault(event.target.checked)}
          />
          <label htmlFor="system-dry-run-default">
            {dryRunDefault ? "Vista previa" : "Cambios reales"}
          </label>
        </div>
      </header>
      <div className="operation-settings-grid">
        <section className="operation-settings-card">
          <h4>Planificación editorial</h4>
          <p className="meta">Define cómo se detectan huecos para los borradores de IA.</p>
          <button
            type="button"
            data-testid="header-gap-settings-btn"
            onClick={() => {
              setGapSettingsOpen(true);
            }}
          >
            Configurar huecos
          </button>
        </section>
        <section className="operation-settings-card" data-testid="tools-x-section">
            <h4>X / Buffer</h4>
            <p className="meta">La consola controla la agenda; Buffer solo recibe un envío al momento de publicar.</p>
            {xCandidates.length === 0 ? (
              <p className="meta">
                No hay publicaciones X programadas en el rango cargado.
              </p>
            ) : (
              <ul className="tools-x-list">
                {xCandidates.map((item) => {
                  const baseBusy = `${item.campaignId}:${item.variantId}`;
                  const label = item.title || item.variantId || "Publicación X";
                  return (
                    <li key={item.itemId} className="tools-x-item">
                      <div>
                        <strong>{label}</strong>
                        <span className="meta">
                          {publicationStateLabel(
                            item.publicationState,
                            item.linkedinApiPublished,
                            item.channel,
                          )}
                          {item.scheduledAtUtc
                            ? ` · ${new Date(item.scheduledAtUtc).toLocaleString()}`
                            : ""}
                        </span>
                      </div>
                      <div className="tools-x-actions">
                        <button
                          type="button"
                          className="secondary"
                          disabled={xBusyId === `${baseBusy}:preview`}
                          onClick={() =>
                            void publishXNow(item.campaignId, item.variantId, true)
                          }
                        >
                          Probar
                        </button>
                        <button
                          type="button"
                          disabled={
                            !canMutate ||
                            dryRunDefault ||
                            xBusyId === `${baseBusy}:real`
                          }
                          title={
                            dryRunDefault
                              ? "Cambia a Aplicar cambios para enviar real"
                              : undefined
                          }
                          onClick={() =>
                            void publishXNow(item.campaignId, item.variantId, false)
                          }
                        >
                          Enviar X
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
        </section>
      </div>
      <GapSettingsModal
        open={gapSettingsOpen}
        onClose={() => setGapSettingsOpen(false)}
      />
    </section>
  );
}
