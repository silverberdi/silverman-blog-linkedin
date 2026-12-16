/**
 * US-109 — Centro de recuperación panel (Sistema).
 * Inspect + confirmation-gated resume/repair/cancel over existing worker endpoints.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  IncompleteCampaignRecoveryResult,
  IncompleteCampaignRepairAction,
} from "../api/types";
import { buildArticleRecords } from "../models/articleAdministration";
import { OPERATOR_ENTITY } from "../models/operatorLabels";
import {
  buildInspectView,
  buildRecoveryCandidateSeeds,
  candidateViewFromSeed,
  commitEffectFor,
  mutationModeLabel,
  type RecoveryCandidateView,
  type RecoveryInspectView,
  type RecoveryMutatingAction,
} from "../models/recoveryCenter";
import { useSupervisionStore } from "../models/store";
import {
  confirmRealMutation,
  confirmRecoveryCancel,
} from "./ConfirmationFlow";
import { Badge, Button, Panel, cn } from "./ui";

export function RecoveryCenterPanel() {
  const {
    client,
    scheduleSnapshot,
    snapshot,
    dryRunDefault,
    refreshAll,
    sessionState,
    sistemaRecoveryFocus,
    setSistemaRecoveryFocus,
    selectedRecoveryCampaignId,
    setSelectedRecoveryCampaignId,
    setActiveWorkArea,
  } = useSupervisionStore();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectView, setInspectView] = useState<RecoveryInspectView | null>(
    null,
  );
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [mutationBusy, setMutationBusy] = useState(false);
  const [lastMutationNote, setLastMutationNote] = useState<string | null>(null);
  const [localDryRun, setLocalDryRun] = useState(dryRunDefault);
  const [techOpen, setTechOpen] = useState(false);
  const [emptyRefreshRequested, setEmptyRefreshRequested] = useState(false);

  useEffect(() => {
    setLocalDryRun(dryRunDefault);
  }, [dryRunDefault]);

  const scheduleItems = scheduleSnapshot?.items ?? [];
  const scheduleIssues = scheduleSnapshot?.issues ?? [];
  const pendingIssues = snapshot?.issues ?? [];
  const allIssues = useMemo(
    () => [...scheduleIssues, ...pendingIssues],
    [scheduleIssues, pendingIssues],
  );

  const articles = useMemo(
    () =>
      buildArticleRecords({
        scheduleItems,
        issues: allIssues,
      }),
    [scheduleItems, allIssues],
  );

  const candidates: RecoveryCandidateView[] = useMemo(() => {
    const seeds = buildRecoveryCandidateSeeds({
      scheduleIssues,
      pendingIssues,
      articles,
      deepLinkCampaignIds: selectedRecoveryCampaignId
        ? [selectedRecoveryCampaignId]
        : [],
      articleTitleByCampaignId: Object.fromEntries(
        articles.map((a) => [a.campaignId, a.title]),
      ),
    });
    return seeds.map(candidateViewFromSeed);
  }, [scheduleIssues, pendingIssues, articles, selectedRecoveryCampaignId]);

  useEffect(() => {
    if (
      sessionState !== "authenticated" ||
      emptyRefreshRequested ||
      candidates.length > 0 ||
      scheduleSnapshot ||
      snapshot
    ) {
      return;
    }
    setEmptyRefreshRequested(true);
    void refreshAll({ quiet: true, preserveActionBanner: true });
  }, [
    candidates.length,
    emptyRefreshRequested,
    refreshAll,
    scheduleSnapshot,
    sessionState,
    snapshot,
  ]);

  const runInspect = useCallback(
    async (campaignId: string) => {
      setInspectLoading(true);
      setInspectError(null);
      try {
        const result = await client.inspectIncompleteCampaignRecovery(campaignId);
        setInspectView(buildInspectView(result));
      } catch (err) {
        setInspectView(null);
        setInspectError(
          err instanceof Error ? err.message : "No se pudo inspeccionar",
        );
      } finally {
        setInspectLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    if (selectedRecoveryCampaignId) {
      setSelectedId(selectedRecoveryCampaignId);
    }
  }, [selectedRecoveryCampaignId]);

  useEffect(() => {
    if (!selectedId) {
      setInspectView(null);
      return;
    }
    void runInspect(selectedId);
  }, [selectedId, runInspect]);

  useEffect(() => {
    if (!sistemaRecoveryFocus) {
      return;
    }
    const el = document.querySelector("[data-testid='recovery-center-panel']");
    if (el instanceof HTMLElement && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setSistemaRecoveryFocus(false);
  }, [sistemaRecoveryFocus, setSistemaRecoveryFocus]);

  const selectedCandidate =
    candidates.find((c) => c.campaignId === selectedId) ?? null;

  const applyMutationResult = useCallback(
    async (
      result: IncompleteCampaignRecoveryResult,
      action: RecoveryMutatingAction,
    ) => {
      const dry = Boolean(result.dry_run);
      setLastMutationNote(
        `${mutationModeLabel(dry)} · ${action}: ${result.outcome} — ${result.summary}`,
      );
      setInspectView(buildInspectView(result));
      if (!dry) {
        await refreshAll({ quiet: true, preserveActionBanner: true });
        await runInspect(result.campaign_id);
      }
    },
    [refreshAll, runInspect],
  );

  const onMutate = useCallback(
    async (
      action: RecoveryMutatingAction,
      repairAction?: IncompleteCampaignRepairAction,
    ) => {
      if (!selectedId) return;
      const dryRun = localDryRun;
      if (!dryRun) {
        if (action === "cancel") {
          if (!confirmRecoveryCancel(selectedId)) return;
        } else if (!confirmRealMutation(`recovery ${action}`)) {
          return;
        }
      }
      setMutationBusy(true);
      setLastMutationNote(null);
      try {
        let result: IncompleteCampaignRecoveryResult;
        if (action === "resume") {
          result = await client.resumeIncompleteCampaignRecovery({
            campaign_id: selectedId,
            dry_run: dryRun,
          });
        } else if (action === "cancel") {
          result = await client.cancelIncompleteCampaignRecovery({
            campaign_id: selectedId,
            dry_run: dryRun,
            reason_code: "operator_cancelled",
            summary: "Operator cancelled recovery from Recovery Center",
          });
        } else {
          const repair =
            repairAction ??
            (action === "clear_stale_execution_claim"
              ? "clear_stale_execution_claim"
              : "sync_location_from_filesystem");
          result = await client.repairIncompleteCampaignRecovery({
            campaign_id: selectedId,
            repair_action: repair,
            dry_run: dryRun,
          });
        }
        await applyMutationResult(result, action);
      } catch (err) {
        setLastMutationNote(
          err instanceof Error ? err.message : "Mutación de recuperación fallida",
        );
      } finally {
        setMutationBusy(false);
      }
    },
    [selectedId, localDryRun, client, applyMutationResult],
  );

  const display = inspectView;
  const actions = display?.actions;

  return (
    <Panel
      className="grid min-w-0 gap-4 overflow-hidden"
      data-testid="recovery-center-panel"
      aria-label="Centro de recuperación"
    >
      <header className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
            Recuperación
          </p>
          <h3 className="mt-1 text-xl font-black text-ink">
            Centro de recuperación
          </h3>
          <p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted">
            Artículos con procesamiento incompleto, detenido o inconsistente.
            Usa inspect/resume/repair/cancel del worker, sin mover archivos desde
            el navegador ni editar JSON.
          </p>
        </div>
        <p
          className="rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-bold text-muted"
          data-testid="recovery-dry-run-badge"
        >
          Modo: <strong className="text-ink">{mutationModeLabel(localDryRun)}</strong>
          {dryRunDefault ? " · global" : ""}
        </p>
        <label className="flex min-w-0 items-center gap-2 text-sm font-bold text-muted lg:col-span-2">
          <input
            className="size-4 accent-accent"
            type="checkbox"
            data-testid="recovery-dry-run-toggle"
            checked={localDryRun}
            onChange={(e) => setLocalDryRun(e.target.checked)}
          />
          Vista previa (dry-run) — desmarcar solo para commit real
        </label>
      </header>

      {candidates.length === 0 ? (
        <div
          className="rounded-control border border-border bg-surface-raised p-4 text-sm text-muted"
          data-testid="recovery-empty"
        >
          No hay candidatos de recuperación evidenciados en issues o artículos.
          Deep-links por ID técnico aún pueden inspeccionarse cuando existan.
        </div>
      ) : (
        <ul
          className="grid min-w-0 gap-3 2xl:grid-cols-2"
          data-testid="recovery-candidate-list"
        >
          {candidates.map((c) => (
            <li key={c.campaignId}>
              <button
                type="button"
                className={cn(
                  "grid w-full min-w-0 gap-2 rounded-control border bg-surface-raised p-3 text-left transition hover:border-accent/60",
                  selectedId === c.campaignId
                    ? "border-accent shadow-[0_0_0_1px_var(--color-accent)]"
                    : "border-border",
                )}
                data-testid={`recovery-candidate-${c.campaignId}`}
                data-operator-class={c.operatorClass}
                onClick={() => {
                  setSelectedId(c.campaignId);
                  setSelectedRecoveryCampaignId(c.campaignId);
                }}
              >
                <strong className="truncate text-base text-ink">{c.title}</strong>
                <span className="flex flex-wrap gap-2">
                  <Badge tone={c.risk === "blocked" || c.risk === "high" ? "warning" : "neutral"}>
                    {c.operatorLabel}
                  </Badge>
                  <Badge tone="neutral">Riesgo: {c.risk}</Badge>
                </span>
                <span className="text-sm text-muted">{c.whyStuck}</span>
                <span className="text-sm font-bold text-ink">
                  Recomendado: {c.recommendedActionLabel}
                </span>
                <span className="text-sm text-muted">Si se confirma: {c.commitEffect}</span>
                <span className="text-xs font-bold uppercase tracking-wide text-muted">
                  {OPERATOR_ENTITY.technicalId}: {c.campaignId}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selectedId ? (
        <div
          className="grid min-w-0 gap-4 rounded-control border border-border bg-surface-raised p-4"
          data-testid="recovery-detail"
          data-campaign-id={selectedId}
        >
          <h4 className="text-lg font-black text-ink">Inspección</h4>
          {inspectLoading ? (
            <p className="text-sm text-muted">Cargando inspect...</p>
          ) : null}
          {inspectError ? (
            <p
              className="rounded-control border border-danger/50 bg-danger-soft p-3 text-sm font-bold text-danger"
              data-testid="recovery-inspect-error"
            >
              {inspectError}
            </p>
          ) : null}
          {display ? (
            <>
              <dl className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div>
                  <dt className="text-xs font-black uppercase tracking-wide text-muted">Estado</dt>
                  <dd className="mt-1 font-bold text-ink" data-testid="recovery-operator-label">
                    {display.operatorLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-black uppercase tracking-wide text-muted">Última etapa válida</dt>
                  <dd className="mt-1 font-bold text-ink" data-testid="recovery-last-valid-stage">
                    {display.lastValidStage ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-black uppercase tracking-wide text-muted">Acción recomendada</dt>
                  <dd className="mt-1 font-bold text-ink" data-testid="recovery-recommended-action">
                    {display.recommendedActionLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-black uppercase tracking-wide text-muted">Motivo</dt>
                  <dd className="mt-1 font-bold text-ink" data-testid="recovery-reason-code">{display.reasonCode}</dd>
                </div>
                <div>
                  <dt className="text-xs font-black uppercase tracking-wide text-muted">Resumen</dt>
                  <dd className="mt-1 font-bold text-ink" data-testid="recovery-summary">{display.summary}</dd>
                </div>
                <div>
                  <dt className="text-xs font-black uppercase tracking-wide text-muted">Siguiente etapa</dt>
                  <dd className="mt-1 font-bold text-ink" data-testid="recovery-next-stage">
                    {display.nextStage ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-black uppercase tracking-wide text-muted">Si se confirma</dt>
                  <dd className="mt-1 font-bold text-ink" data-testid="recovery-commit-effect">
                    {display.commitEffect}
                  </dd>
                </div>
              </dl>

              {actions?.nextSafeStep ? (
                <p
                  className="rounded-control border border-warning/50 bg-warning-soft p-3 text-sm font-bold text-warning"
                  data-testid="recovery-next-safe-step"
                >
                  {actions.nextSafeStep}
                </p>
              ) : null}

              <div
                className="flex flex-wrap gap-2"
                data-testid="recovery-actions"
              >
                {actions?.resume ? (
                  <Button
                    type="button"
                    data-testid="recovery-action-resume"
                    disabled={mutationBusy}
                    onClick={() => void onMutate("resume")}
                  >
                    Reanudar (resume)
                  </Button>
                ) : null}
                {actions?.repair ? (
                  <Button
                    type="button"
                    variant="secondary"
                    data-testid="recovery-action-repair"
                    disabled={mutationBusy}
                    onClick={() =>
                      void onMutate("repair", "sync_location_from_filesystem")
                    }
                  >
                    Reparar ubicación (repair)
                  </Button>
                ) : null}
                {actions?.clearStaleClaim ? (
                  <Button
                    type="button"
                    variant="secondary"
                    data-testid="recovery-action-clear-stale"
                    disabled={mutationBusy}
                    onClick={() =>
                      void onMutate(
                        "clear_stale_execution_claim",
                        "clear_stale_execution_claim",
                      )
                    }
                  >
                    Liberar claim obsoleto
                  </Button>
                ) : null}
                {actions?.cancel ? (
                  <Button
                    type="button"
                    variant="danger"
                    data-testid="recovery-action-cancel"
                    disabled={mutationBusy}
                    onClick={() => void onMutate("cancel")}
                  >
                    Cancelar recuperación
                  </Button>
                ) : null}
                {!actions?.resume &&
                !actions?.repair &&
                !actions?.clearStaleClaim &&
                !actions?.cancel ? (
                  <p className="text-sm font-bold text-muted" data-testid="recovery-actions-blocked">
                    No hay mutaciones seguras disponibles.
                  </p>
                ) : null}
              </div>

              {lastMutationNote ? (
                <p
                  className="rounded-control border border-accent/50 bg-accent/[0.12] p-3 text-sm font-bold text-accent"
                  data-testid="recovery-mutation-note"
                >
                  {lastMutationNote}
                </p>
              ) : null}

              <div
                className="grid min-w-0 gap-2"
                data-testid="recovery-attempts"
              >
                <h5 className="text-base font-black text-ink">Intentos recientes</h5>
                {display.attemptsNewestFirst.length === 0 ? (
                  <p className="text-sm text-muted">Sin intentos registrados.</p>
                ) : (
                  <ol className="grid gap-2">
                    {display.attemptsNewestFirst.map((a, idx) => (
                      <li
                        className="rounded-control border border-border bg-surface p-3 text-sm text-muted"
                        key={a.attempt_id ?? `${a.recorded_at}-${idx}`}
                        data-testid={`recovery-attempt-${idx}`}
                      >
                        <strong className="text-ink">
                          {a.executed_recovery_action ?? a.operation ?? "attempt"}
                        </strong>{" "}
                        · {a.outcome ?? "—"} · {a.summary ?? ""}
                        <span className="block text-xs font-bold uppercase tracking-wide text-muted">
                          {" "}
                          {a.recorded_at ?? ""} {a.reason_code ?? ""}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <details
                className="rounded-control border border-border bg-surface p-3 text-sm text-muted"
                data-testid="recovery-tech-details"
                open={techOpen}
                onToggle={(e) =>
                  setTechOpen((e.target as HTMLDetailsElement).open)
                }
              >
                <summary className="cursor-pointer font-bold text-ink">Detalles técnicos</summary>
                <dl className="mt-3 grid gap-2 md:grid-cols-2">
                  <div>
                    <dt className="text-xs font-black uppercase tracking-wide text-muted">recovery_classification</dt>
                    <dd className="font-mono text-xs text-ink">{display.classification}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-black uppercase tracking-wide text-muted">recommended_recovery_action</dt>
                    <dd className="font-mono text-xs text-ink">{display.recommendedAction ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-black uppercase tracking-wide text-muted">outcome</dt>
                    <dd className="font-mono text-xs text-ink">{display.outcome}</dd>
                  </div>
                  {(display.technicalStaleNote ||
                    selectedCandidate?.technicalStaleNote) && (
                    <div>
                      <dt className="text-xs font-black uppercase tracking-wide text-muted">stale / claim</dt>
                      <dd className="font-mono text-xs text-ink" data-testid="recovery-stale-tech">
                        {display.technicalStaleNote ??
                          selectedCandidate?.technicalStaleNote}
                      </dd>
                    </div>
                  )}
                </dl>
              </details>
            </>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              data-testid="recovery-open-articulos"
              onClick={() => {
                setActiveWorkArea("articulos");
              }}
            >
              Ver en Artículos
            </Button>
          </div>
        </div>
      ) : null}
    </Panel>
  );
}

/** Exported for tests — commit effect copy must stay honest. */
export function recoveryCommitEffectPreview(
  action: RecoveryMutatingAction,
): string {
  return commitEffectFor("processing_stopped", action);
}
