/**
 * US-110 / US-109 — Sistema work area: LinkedIn Health + Recovery Center.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LinkedInOAuthStatusResponse, XHealthResponse } from "../api/types";
import type { XPublicationControlResponse } from "../api/types";
import { buildActionInboxItems } from "../models/actionInbox";
import {
  buildLinkedInHealthViewModel,
  containsSecretLikePayload,
  sanitizeHealthText,
  type LinkedInHealthViewModel,
} from "../models/linkedinHealth";
import { useSupervisionStore } from "../models/store";
import { RecoveryCenterPanel } from "./RecoveryCenterPanel";
import { OperationsSettingsPanel } from "./ToolsMenu";
import { Badge, Button, MetricTile, Panel, cn } from "./ui";

function SystemStatusCard({
  label,
  value,
  helper,
  good,
  neutral = false,
  testId,
  valueTestId,
  "data-enabled": dataEnabled,
}: {
  label: string;
  value: string;
  helper?: string;
  good: boolean;
  neutral?: boolean;
  testId?: string;
  valueTestId?: string;
  "data-enabled"?: string;
}) {
  return (
    <li
      className={cn(
        "min-w-0 rounded-control border bg-surface-raised p-3",
        neutral
          ? "border-border"
          : good
            ? "border-success/45"
            : "border-warning/50 bg-warning-soft",
      )}
      data-testid={testId}
      data-enabled={dataEnabled}
    >
      <span className="block text-xs font-black uppercase tracking-wide text-muted">
        {label}
      </span>
      <strong
        className="mt-2 block break-words text-sm font-black text-ink"
        data-testid={valueTestId}
      >
        {value}
      </strong>
      {helper ? (
        <p className="mt-2 text-sm leading-relaxed text-muted">{helper}</p>
      ) : null}
    </li>
  );
}

export function SistemaWorkArea() {
  const {
    client,
    scheduleSnapshot,
    snapshot,
    sessionState,
    refreshAll,
    openEventModal,
    setActiveWorkArea,
    sistemaHealthFocus,
    setSistemaHealthFocus,
  } = useSupervisionStore();

  const [oauthStatus, setOauthStatus] =
    useState<LinkedInOAuthStatusResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [authorizeAvailable, setAuthorizeAvailable] = useState(true);
  const [reconnectBusy, setReconnectBusy] = useState(false);
  const [reconnectNote, setReconnectNote] = useState<string | null>(null);
  const [xHealth, setXHealth] = useState<XHealthResponse | null>(null);
  const [xControl, setXControl] = useState<XPublicationControlResponse | null>(null);
  const [xLoadError, setXLoadError] = useState<string | null>(null);
  const [xControlBusy, setXControlBusy] = useState(false);
  const [xControlNote, setXControlNote] = useState<string | null>(null);

  const scheduleItems = scheduleSnapshot?.items ?? [];
  const enablement =
    snapshot?.linkedinPublicationEnabled ??
    scheduleSnapshot?.linkedinPublicationEnabled ??
    null;
  const integrationFailures = snapshot?.integrationFailures ?? [];

  useEffect(() => {
    if (sessionState !== "authenticated") {
      return;
    }
    void refreshAll({ quiet: true, preserveActionBanner: true });
  }, [sessionState, refreshAll]);

  const fetchStatus = useCallback(async () => {
    if (sessionState !== "authenticated" && !client.canRead()) {
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const status = await client.getLinkedInOAuthStatus();
      if (containsSecretLikePayload(status)) {
        setLoadError("Respuesta OAuth rechazada: contenido sensible detectado.");
        setOauthStatus(null);
        return;
      }
      setOauthStatus(status);
    } catch (err) {
      setLoadError(
        sanitizeHealthText(
          err instanceof Error ? err.message : "No se pudo cargar LinkedIn Health",
        ),
      );
      setOauthStatus(null);
    }

    try {
      const xStatus = await client.getXHealth();
      if (containsSecretLikePayload(xStatus)) {
        setXLoadError("Respuesta X Health rechazada: contenido sensible detectado.");
        setXHealth(null);
        return;
      }
      setXHealth(xStatus);
      const control = await client.getXPublicationControl();
      setXControl(control);
      setXLoadError(null);
    } catch (err) {
      setXLoadError(
        sanitizeHealthText(
          err instanceof Error ? err.message : "No se pudo cargar X Health",
        ),
      );
      setXHealth(null);
    } finally {
      setLoading(false);
    }
  }, [client, sessionState]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (!sistemaHealthFocus) {
      return;
    }
    const el = document.querySelector("[data-testid='linkedin-health-panel']");
    if (el instanceof HTMLElement && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setSistemaHealthFocus(false);
  }, [sistemaHealthFocus, setSistemaHealthFocus]);

  useEffect(() => {
    function onVis() {
      if (document.visibilityState === "visible") {
        void fetchStatus();
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [fetchStatus]);

  const hasTokenInbox = useMemo(() => {
    const items = buildActionInboxItems({
      scheduleItems,
      integrationFailures,
      linkedinPublicationEnabled: enablement,
      sessionState,
      hiddenCriticalCount: 0,
    });
    return items.some((i) => i.type === "linkedin_auth_token");
  }, [scheduleItems, integrationFailures, enablement, sessionState]);

  const health: LinkedInHealthViewModel = useMemo(
    () =>
      buildLinkedInHealthViewModel({
        oauthStatus,
        sessionState,
        linkedinPublicationEnabled: enablement,
        scheduleItems,
        integrationFailures,
        hasLinkedInAuthInboxItems: hasTokenInbox,
        authorizeAvailable,
      }),
    [
      oauthStatus,
      sessionState,
      enablement,
      scheduleItems,
      integrationFailures,
      hasTokenInbox,
      authorizeAvailable,
    ],
  );
  const linkedinAffectedCount = health.affectedPublications.length;
  const linkedinBlockerCount = health.blockers.length;
  const xBlockerCount = xHealth?.blockers?.length ?? 0;
  const xAffectedCount = xHealth?.affected_posts?.length ?? 0;
  const failedPublicationCount = scheduleItems.filter(
    (item) => item.publicationState === "failed" || item.critical || item.blocked,
  ).length;

  const onReconnect = useCallback(async () => {
    setReconnectBusy(true);
    setReconnectNote(null);
    try {
      const result = await client.getLinkedInOAuthAuthorizeUrl();
      const url = result.authorization_url;
      if (!url) {
        setAuthorizeAvailable(false);
        setReconnectNote(
          sanitizeHealthText(
            (result.errors ?? []).join(", ") ||
              "No hay URL de autorización disponible. Completa OAuth por el flujo documentado del operador — la consola no fingirá que LinkedIn quedó conectado.",
          ),
        );
        return;
      }
      window.location.assign(url);
    } catch (err) {
      setAuthorizeAvailable(false);
      setReconnectNote(
        sanitizeHealthText(
          err instanceof Error
            ? err.message
            : "No se pudo iniciar Reconectar LinkedIn. Usa el flujo OAuth documentado.",
        ),
      );
    } finally {
      setReconnectBusy(false);
    }
  }, [client]);

  return (
    <section
      className="grid min-w-0 gap-4"
      data-testid="work-area-sistema"
      aria-label="Sistema"
    >
      <header className="grid min-w-0 gap-4 rounded-panel border border-border bg-surface p-4 shadow-panel lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
            Sistema
          </p>
          <h2 className="mt-1 text-2xl font-black text-ink sm:text-3xl">
            Centro técnico de operación
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted">
            Conexiones, guardias, recuperación y evidencias que explican por qué algo se publica o se bloquea.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={loading}
          onClick={async () => {
            await fetchStatus();
            await refreshAll({ quiet: true, preserveActionBanner: true });
          }}
        >
          Actualizar salud
        </Button>
      </header>

      <details
        className="rounded-panel border border-border bg-surface p-4"
        data-testid="sistema-diagnostics"
      >
        <summary className="cursor-pointer text-sm font-black text-ink">
          Diagnóstico técnico y alcance de la consola
        </summary>
        <div className="mt-3 grid gap-2 text-sm text-muted sm:grid-cols-3">
          <p>
            <strong className="text-ink">LinkedIn OAuth:</strong>{" "}
            {loadError ? "error reportado" : oauthStatus ? "respuesta recibida" : "sin respuesta"}
          </p>
          <p>
            <strong className="text-ink">X / Buffer:</strong>{" "}
            {xLoadError ? "error reportado" : xHealth ? "respuesta recibida" : "sin respuesta"}
          </p>
          <p>
            <strong className="text-ink">Seguridad:</strong> las respuestas sensibles se
            descartan y nunca se muestran en la interfaz.
          </p>
        </div>
      </details>

      <section
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Resumen de sistema"
      >
        <MetricTile
          label="LinkedIn"
          value={health.overallLabel}
          helper={`${linkedinBlockerCount} bloqueo${linkedinBlockerCount === 1 ? "" : "s"} · ${linkedinAffectedCount} afectada${linkedinAffectedCount === 1 ? "" : "s"}`}
          tone={health.overallSeverity === "ok" ? "success" : "warning"}
        />
        <MetricTile
          label="X / Buffer"
          value={xHealth?.status === "ready" ? "Listo" : "Revisar"}
          helper={`${xBlockerCount} bloqueo${xBlockerCount === 1 ? "" : "s"} · ${xAffectedCount} afectada${xAffectedCount === 1 ? "" : "s"}`}
          tone={xBlockerCount === 0 ? "success" : "warning"}
        />
        <MetricTile
          label="Integraciones"
          value={
            integrationFailures.length === 0
              ? "Sin fallas"
              : `${integrationFailures.length} falla${integrationFailures.length === 1 ? "" : "s"}`
          }
          helper="Errores recientes registrados por la operación."
          tone={integrationFailures.length === 0 ? "success" : "warning"}
        />
        <MetricTile
          label="Agenda"
          value={
            failedPublicationCount === 0
              ? "Limpia"
              : `${failedPublicationCount} alerta${failedPublicationCount === 1 ? "" : "s"}`
          }
          helper="Publicaciones bloqueadas, críticas o fallidas."
          tone={failedPublicationCount === 0 ? "success" : "warning"}
        />
      </section>

      <div className="grid min-w-0 gap-4 xl:grid-cols-2 xl:items-start">
        <div className="grid min-w-0 gap-4">
          <div className="min-w-0 overflow-hidden rounded-panel">
            <OperationsSettingsPanel />
          </div>

          <LinkedInHealthPanel
            health={health}
            loading={loading}
            loadError={loadError}
            reconnectBusy={reconnectBusy}
            reconnectNote={reconnectNote}
            onReconnect={onReconnect}
            onRefresh={async () => {
              await fetchStatus();
              await refreshAll({ quiet: true, preserveActionBanner: true });
            }}
            onOpenPublication={(itemId) => {
              setActiveWorkArea("calendario");
              openEventModal(itemId, "week");
            }}
            onOpenInbox={() => setActiveWorkArea("inicio")}
          />
        </div>

        <div className="grid min-w-0 gap-4">
          <RecoveryCenterPanel />

          <XHealthPanel
            health={xHealth}
            control={xControl}
            loading={loading}
            controlBusy={xControlBusy}
            controlNote={xControlNote}
            onToggle={async (enabled, reason) => {
              if (enabled && !window.confirm("¿Confirmas volver a activar los envíos a X? Los posts en cola no se publicarán automáticamente por esta acción.")) {
                return;
              }
              setXControlBusy(true);
              setXControlNote(null);
              try {
                const updated = await client.updateXPublicationControl({
                  enabled,
                  confirmation: enabled ? "ENABLE_X_PUBLICATION" : null,
                  reason,
                  expected_row_version: xControl?.row_version ?? 0,
                });
                setXControl(updated);
                setXControlNote(enabled ? "Envío a X activado. No se publicó ningún post automáticamente." : "Envío a X apagado.");
                await fetchStatus();
              } catch (err) {
                setXControlNote(sanitizeHealthText(err instanceof Error ? err.message : "No se pudo actualizar el control X"));
              } finally {
                setXControlBusy(false);
              }
            }}
            loadError={xLoadError}
            onRefresh={async () => {
              await fetchStatus();
              await refreshAll({ quiet: true, preserveActionBanner: true });
            }}
            onOpenPublication={(itemId) => {
              setActiveWorkArea("calendario");
              openEventModal(itemId, "week");
            }}
          />
        </div>
      </div>
    </section>
  );
}

function XHealthPanel({
  health,
  control,
  loading,
  controlBusy,
  controlNote,
  onToggle,
  loadError,
  onRefresh,
  onOpenPublication,
}: {
  health: XHealthResponse | null;
  control: XPublicationControlResponse | null;
  loading: boolean;
  controlBusy: boolean;
  controlNote: string | null;
  onToggle: (enabled: boolean, reason: string) => Promise<void>;
  loadError: string | null;
  onRefresh: () => void;
  onOpenPublication: (itemId: string) => void;
}) {
  const affected = health?.affected_posts ?? [];
  const blockers = health?.blockers ?? [];
  return (
    <Panel
      className="grid min-w-0 gap-4 overflow-hidden"
      data-testid="x-health-panel"
      aria-label="X Health"
    >
      <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div
          className={cn(
            "min-w-0 rounded-control border p-4",
            health?.status === "ready"
              ? "border-success/50 bg-success-soft"
              : "border-warning/50 bg-warning-soft",
          )}
          data-testid="x-health-overall"
        >
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
            X / Buffer
          </p>
          <h3 className="mt-1 text-xl font-black text-ink">
            {health?.status === "ready" ? "X listo via Buffer" : "X requiere atención"}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Silverman conserva la agenda; Buffer solo recibe publicaciones al vencer
            o al usar Publicar ahora.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          data-testid="x-health-refresh"
          disabled={loading}
          onClick={onRefresh}
        >
          Actualizar
        </Button>
      </div>
      {loadError ? (
        <p
          className="rounded-control border border-danger/50 bg-danger-soft p-3 text-sm font-bold text-danger"
          data-testid="x-health-load-error"
        >
          {loadError}
        </p>
      ) : null}
      <ul
        className="grid min-w-0 gap-3 sm:grid-cols-2"
        data-testid="x-health-cards"
      >
        <SystemStatusCard
          label="Guardia X"
          value={health?.publication_enabled ? "Activa" : "Apagada"}
          good={Boolean(health?.publication_enabled)}
        />
        <SystemStatusCard
          label="API key Buffer"
          value={health?.buffer_api_key_configured ? "Configurada" : "Falta"}
          good={Boolean(health?.buffer_api_key_configured)}
        />
        <SystemStatusCard
          label="Canal X Buffer"
          value={health?.buffer_x_channel_configured ? "Configurado" : "Falta"}
          good={Boolean(health?.buffer_x_channel_configured)}
        />
        <SystemStatusCard
          label="Último envío X"
          value={health?.last_successful_publish_at ?? "Sin evidencia"}
          good={Boolean(health?.last_successful_publish_at)}
          neutral={!health?.last_successful_publish_at}
        />
      </ul>
      <div className="rounded-control border border-border bg-surface-raised p-4" data-testid="x-publication-control">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-base font-black text-ink">Envío automático a X</h4>
            <p className="mt-1 text-sm text-muted">
              {control?.enabled ? "Activo: los posts vencidos pueden enviarse a Buffer." : "Apagado: no se harán llamadas de envío a Buffer."}
            </p>
          </div>
          <Button
            type="button"
            variant={control?.enabled ? "danger" : "primary"}
            size="sm"
            disabled={controlBusy || !control}
            data-testid="x-publication-control-toggle"
            onClick={() => void onToggle(!control?.enabled, control?.enabled ? "Pausa operativa" : "Reanudación confirmada")}
          >
            {controlBusy ? "Guardando…" : control?.enabled ? "Apagar envíos" : "Activar envíos"}
          </Button>
        </div>
        {controlNote ? <p className="mt-3 text-sm font-bold text-muted" data-testid="x-publication-control-note">{controlNote}</p> : null}
      </div>
      <div data-testid="x-health-blockers">
        <h4 className="text-base font-black text-ink">Bloqueos X</h4>
        {blockers.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Sin bloqueos X detectados.</p>
        ) : (
          <ul className="mt-2 grid gap-2">
            {blockers.map((code) => (
              <li
                key={code}
                className="rounded-control border border-danger/50 bg-danger-soft p-3 text-sm font-bold text-danger"
              >
                {sanitizeHealthText(code)}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div data-testid="x-health-affected">
        <h4 className="text-base font-black text-ink">Publicaciones afectadas</h4>
        {affected.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            No hay publicaciones X pendientes o fallidas.
          </p>
        ) : (
          <ul className="mt-2 grid gap-2">
            {affected.slice(0, 8).map((raw, index) => {
              const campaignId =
                typeof raw.campaign_id === "string" ? raw.campaign_id : null;
              const xPostId =
                typeof raw.x_post_id === "string" ? raw.x_post_id : null;
              const itemId =
                campaignId && xPostId ? `x:${campaignId}:${xPostId}` : null;
              return (
                <li key={`${campaignId ?? "x"}-${xPostId ?? index}`}>
                  <span className="font-mono text-sm text-muted">
                    {campaignId ?? "sin-campaña"} · {xPostId ?? "sin-post"}
                  </span>
                  {itemId ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => onOpenPublication(itemId)}
                    >
                      Abrir
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}

function LinkedInHealthPanel({
  health,
  loading,
  loadError,
  reconnectBusy,
  reconnectNote,
  onReconnect,
  onRefresh,
  onOpenPublication,
  onOpenInbox,
}: {
  health: LinkedInHealthViewModel;
  loading: boolean;
  loadError: string | null;
  reconnectBusy: boolean;
  reconnectNote: string | null;
  onReconnect: () => void;
  onRefresh: () => void;
  onOpenPublication: (itemId: string) => void;
  onOpenInbox: () => void;
}) {
  return (
    <Panel
      className="grid min-w-0 gap-4 overflow-hidden"
      data-testid="linkedin-health-panel"
      aria-label="LinkedIn Health"
    >
      <div
        className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start"
        data-testid="linkedin-health-primary"
      >
        <div
          className={cn(
            "min-w-0 rounded-control border p-4",
            health.overallSeverity === "ok"
              ? "border-success/50 bg-success-soft"
              : health.overallSeverity === "warn"
                ? "border-warning/50 bg-warning-soft"
                : "border-danger/50 bg-danger-soft",
          )}
          data-testid="linkedin-health-overall"
          data-severity={health.overallSeverity}
        >
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
            LinkedIn
          </p>
          <h3 className="mt-1 text-xl font-black text-ink">LinkedIn Health</h3>
          <p
            className="mt-2 text-sm font-bold text-ink"
            data-testid="linkedin-health-overall-label"
          >
            {health.overallLabel}
          </p>
        </div>

        {health.reauthRequired ? (
          <div
            className="rounded-control border border-warning/50 bg-warning-soft p-3"
            data-testid="linkedin-health-reauth"
          >
            {health.reauthAvailable ? (
              <Button
                type="button"
                data-testid="linkedin-health-reconnect"
                disabled={reconnectBusy}
                onClick={onReconnect}
              >
                Reconectar LinkedIn
              </Button>
            ) : (
              <p
                className="text-sm leading-relaxed text-muted"
                data-testid="linkedin-health-reauth-next-step"
              >
                {reconnectNote ||
                  "Reautorización requerida. Completa OAuth por el flujo documentado — la consola no fingirá que LinkedIn quedó conectado."}
              </p>
            )}
            {reconnectNote && health.reauthAvailable ? (
              <p
                className="mt-2 text-sm text-muted"
                data-testid="linkedin-health-reconnect-note"
              >
                {reconnectNote}
              </p>
            ) : null}
          </div>
        ) : null}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          data-testid="linkedin-health-refresh"
          onClick={onRefresh}
          disabled={loading}
        >
          Actualizar estado
        </Button>
      </div>

      {loadError ? (
        <p
          className="rounded-control border border-danger/50 bg-danger-soft p-3 text-sm font-bold text-danger"
          data-testid="linkedin-health-load-error"
        >
          {loadError}
        </p>
      ) : null}
      {loading ? (
        <p className="text-sm text-muted" data-testid="linkedin-health-loading">
          Cargando estado OAuth…
        </p>
      ) : null}

      <ul
        className="grid min-w-0 gap-3 sm:grid-cols-2"
        data-testid="linkedin-health-cards"
      >
        <SystemStatusCard
          testId="linkedin-health-card-oauth"
          label="OAuth / token"
          value={health.oauthTokenLabel}
          good={health.tokenPresent}
        />
        <SystemStatusCard
          testId="linkedin-health-card-member"
          label="Identidad de miembro"
          value={health.memberIdentityLabel}
          good={health.memberUrnPresent}
        />
        {health.scopesLabel ? (
          <SystemStatusCard
            testId="linkedin-health-card-scopes"
            label="Alcances"
            value={health.scopesLabel}
            good={!health.scopesLabel.toLowerCase().includes("falta")}
          />
        ) : null}
        <SystemStatusCard
          testId="linkedin-health-card-guard"
          label="Guardia de publicación"
          value={health.publishGuardLabel}
          helper={health.publishGuardHint}
          good={health.publishGuardEnabled}
          data-enabled={health.publishGuardEnabled ? "true" : "false"}
          valueTestId="linkedin-health-guard-label"
        />
        <SystemStatusCard
          testId="linkedin-health-card-last-success"
          label="Última publicación API exitosa"
          value={
            health.lastSuccessfulPublication
              ? `${health.lastSuccessfulPublication.title}${
                  health.lastSuccessfulPublication.atUtc
                    ? ` · ${health.lastSuccessfulPublication.atUtc}`
                    : ""
                }`
              : "Sin evidencia de Publicada en LinkedIn en los datos cargados."
          }
          valueTestId={
            health.lastSuccessfulPublication
              ? "linkedin-health-last-success"
              : "linkedin-health-last-success-none"
          }
          good={Boolean(health.lastSuccessfulPublication)}
          neutral={!health.lastSuccessfulPublication}
        />
      </ul>

      <div
        data-testid="linkedin-health-blockers"
      >
        <h4 className="text-base font-black text-ink">Bloqueos actuales</h4>
        {health.blockers.length === 0 ? (
          <p
            className="mt-2 text-sm text-muted"
            data-testid="linkedin-health-blockers-empty"
          >
            Sin bloqueos evidentes en los datos actuales.
          </p>
        ) : (
          <ul className="mt-2 grid gap-2">
            {health.blockers.map((b) => (
              <li
                key={b.id}
                data-testid={`linkedin-health-blocker-${b.classId}`}
                data-severity={b.severity}
                className={cn(
                  "rounded-control border p-3 text-sm",
                  b.severity === "critical"
                    ? "border-danger/50 bg-danger-soft text-danger"
                    : "border-warning/50 bg-warning-soft text-warning",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-ink">{b.title}</strong>
                  <Badge tone={b.severity === "critical" ? "danger" : "warning"}>
                    {b.severity}
                  </Badge>
                </div>
                <p className="mt-2 text-muted">{b.nextStep}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        data-testid="linkedin-health-affected"
      >
        <h4 className="text-base font-black text-ink">Publicaciones afectadas</h4>
        {health.affectedPublications.length === 0 ? (
          <p
            className="mt-2 text-sm text-muted"
            data-testid="linkedin-health-affected-empty"
          >
            No hay publicaciones bloqueadas o fallidas vinculadas en la ventana
            cargada.
          </p>
        ) : (
          <ul className="mt-2 grid gap-2">
            {health.affectedPublications.map((p) => (
              <li
                className="flex flex-wrap items-center gap-2 rounded-control border border-border bg-surface-raised p-3"
                key={p.itemId}
                data-testid={`linkedin-health-affected-${p.itemId}`}
              >
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  data-testid={`linkedin-health-open-pub-${p.itemId}`}
                  onClick={() => onOpenPublication(p.itemId)}
                >
                  {p.title}
                </Button>
                <span className="text-sm text-muted">· {p.publicationState}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {health.hasLinkedInAuthInboxItems ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          data-testid="linkedin-health-open-inbox"
          onClick={onOpenInbox}
        >
          Ver Action Inbox
        </Button>
      ) : null}

      <details
        className="rounded-control border border-border bg-surface-raised p-3"
        data-testid="linkedin-health-tech"
      >
        <summary className="cursor-pointer text-sm font-black text-accent">
          Detalles técnicos
        </summary>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
          <dt>Token presente</dt>
          <dd className="text-muted" data-testid="linkedin-health-tech-token">
            {health.tokenPresent ? "sí" : "no"}
          </dd>
          <dt>Refresh presente</dt>
          <dd className="text-muted" data-testid="linkedin-health-tech-refresh">
            {health.refreshPresent ? "sí" : "no"}
          </dd>
          <dt>Acceso expira</dt>
          <dd className="text-muted" data-testid="linkedin-health-tech-access-exp">
            {health.accessExpiresAt ?? "—"}
          </dd>
          <dt>Refresh expira</dt>
          <dd className="text-muted" data-testid="linkedin-health-tech-refresh-exp">
            {health.refreshExpiresAt ?? "—"}
          </dd>
          <dt>URN miembro</dt>
          <dd className="text-muted" data-testid="linkedin-health-tech-urn">
            {health.memberUrnPresent ? "presente" : "ausente"}
          </dd>
        </dl>
      </details>
    </Panel>
  );
}
