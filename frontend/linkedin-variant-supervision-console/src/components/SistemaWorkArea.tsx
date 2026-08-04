/**
 * US-110 — Sistema work area with LinkedIn Health panel.
 * Recovery Center remains US-109 placeholder only (no recovery mutations).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LinkedInOAuthStatusResponse } from "../api/types";
import { buildActionInboxItems } from "../models/actionInbox";
import {
  buildLinkedInHealthViewModel,
  containsSecretLikePayload,
  sanitizeHealthText,
  type LinkedInHealthViewModel,
} from "../models/linkedinHealth";
import { useSupervisionStore } from "../models/store";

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
      className="sistema-work-area"
      data-testid="work-area-sistema"
      aria-label="Sistema"
    >
      <header className="sistema-header">
        <h2>Sistema</h2>
        <p className="meta">
          Salud LinkedIn y preparación de publicación. La sesión del operador no
          se confunde con OAuth/token de LinkedIn.
        </p>
      </header>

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
          setActiveWorkArea("linkedin");
          openEventModal(itemId, "week");
        }}
        onOpenInbox={() => setActiveWorkArea("inicio")}
      />

      <aside
        className="sistema-recovery-placeholder"
        data-testid="sistema-recovery-placeholder"
      >
        <h3>Centro de recuperación</h3>
        <p className="meta">
          Recuperación de artículos incompletos o detenidos llega en US-109.
          Esta vista no ofrece resume, repair ni cancel de recuperación.
        </p>
      </aside>
    </section>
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
    <div
      className="linkedin-health-panel"
      data-testid="linkedin-health-panel"
      aria-label="LinkedIn Health"
    >
      <div className="linkedin-health-primary" data-testid="linkedin-health-primary">
        <div
          className={`linkedin-health-overall severity-${health.overallSeverity}`}
          data-testid="linkedin-health-overall"
          data-severity={health.overallSeverity}
        >
          <h3>LinkedIn Health</h3>
          <p data-testid="linkedin-health-overall-label">{health.overallLabel}</p>
        </div>

        {health.reauthRequired ? (
          <div className="linkedin-health-reauth" data-testid="linkedin-health-reauth">
            {health.reauthAvailable ? (
              <button
                type="button"
                className="primary"
                data-testid="linkedin-health-reconnect"
                disabled={reconnectBusy}
                onClick={onReconnect}
              >
                Reconectar LinkedIn
              </button>
            ) : (
              <p className="meta" data-testid="linkedin-health-reauth-next-step">
                {reconnectNote ||
                  "Reautorización requerida. Completa OAuth por el flujo documentado — la consola no fingirá que LinkedIn quedó conectado."}
              </p>
            )}
            {reconnectNote && health.reauthAvailable ? (
              <p className="meta" data-testid="linkedin-health-reconnect-note">
                {reconnectNote}
              </p>
            ) : null}
          </div>
        ) : null}

        <button
          type="button"
          data-testid="linkedin-health-refresh"
          onClick={onRefresh}
          disabled={loading}
        >
          Actualizar estado
        </button>
      </div>

      {loadError ? (
        <p className="banner-error" data-testid="linkedin-health-load-error">
          {loadError}
        </p>
      ) : null}
      {loading ? (
        <p className="meta" data-testid="linkedin-health-loading">
          Cargando estado OAuth…
        </p>
      ) : null}

      <ul className="linkedin-health-cards" data-testid="linkedin-health-cards">
        <li data-testid="linkedin-health-card-oauth">
          <strong>OAuth / token</strong>
          <p>{health.oauthTokenLabel}</p>
        </li>
        <li data-testid="linkedin-health-card-member">
          <strong>Identidad de miembro</strong>
          <p>{health.memberIdentityLabel}</p>
        </li>
        {health.scopesLabel ? (
          <li data-testid="linkedin-health-card-scopes">
            <strong>Alcances</strong>
            <p>{health.scopesLabel}</p>
          </li>
        ) : null}
        <li
          data-testid="linkedin-health-card-guard"
          data-enabled={health.publishGuardEnabled ? "true" : "false"}
        >
          <strong>Guardia de publicación</strong>
          <p data-testid="linkedin-health-guard-label">{health.publishGuardLabel}</p>
          <p className="meta">{health.publishGuardHint}</p>
        </li>
        <li data-testid="linkedin-health-card-last-success">
          <strong>Última publicación API exitosa</strong>
          {health.lastSuccessfulPublication ? (
            <p data-testid="linkedin-health-last-success">
              {health.lastSuccessfulPublication.title}
              {health.lastSuccessfulPublication.atUtc
                ? ` · ${health.lastSuccessfulPublication.atUtc}`
                : ""}
            </p>
          ) : (
            <p className="meta" data-testid="linkedin-health-last-success-none">
              Sin evidencia de Publicada en LinkedIn en los datos cargados.
            </p>
          )}
        </li>
      </ul>

      <div
        className="linkedin-health-blockers"
        data-testid="linkedin-health-blockers"
      >
        <h4>Bloqueos actuales</h4>
        {health.blockers.length === 0 ? (
          <p className="meta" data-testid="linkedin-health-blockers-empty">
            Sin bloqueos evidentes en los datos actuales.
          </p>
        ) : (
          <ul>
            {health.blockers.map((b) => (
              <li
                key={b.id}
                data-testid={`linkedin-health-blocker-${b.classId}`}
                data-severity={b.severity}
                className={`severity-${b.severity}`}
              >
                <strong>{b.title}</strong>
                <span className="meta"> · {b.severity}</span>
                <p>{b.nextStep}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        className="linkedin-health-affected"
        data-testid="linkedin-health-affected"
      >
        <h4>Publicaciones afectadas</h4>
        {health.affectedPublications.length === 0 ? (
          <p className="meta" data-testid="linkedin-health-affected-empty">
            No hay publicaciones bloqueadas o fallidas vinculadas en la ventana
            cargada.
          </p>
        ) : (
          <ul>
            {health.affectedPublications.map((p) => (
              <li key={p.itemId} data-testid={`linkedin-health-affected-${p.itemId}`}>
                <button
                  type="button"
                  data-testid={`linkedin-health-open-pub-${p.itemId}`}
                  onClick={() => onOpenPublication(p.itemId)}
                >
                  {p.title}
                </button>
                <span className="meta"> · {p.publicationState}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {health.hasLinkedInAuthInboxItems ? (
        <button
          type="button"
          data-testid="linkedin-health-open-inbox"
          onClick={onOpenInbox}
        >
          Ver Action Inbox
        </button>
      ) : null}

      <details className="linkedin-health-tech" data-testid="linkedin-health-tech">
        <summary>Detalles técnicos</summary>
        <dl>
          <dt>Token presente</dt>
          <dd data-testid="linkedin-health-tech-token">
            {health.tokenPresent ? "sí" : "no"}
          </dd>
          <dt>Refresh presente</dt>
          <dd data-testid="linkedin-health-tech-refresh">
            {health.refreshPresent ? "sí" : "no"}
          </dd>
          <dt>Acceso expira</dt>
          <dd data-testid="linkedin-health-tech-access-exp">
            {health.accessExpiresAt ?? "—"}
          </dd>
          <dt>Refresh expira</dt>
          <dd data-testid="linkedin-health-tech-refresh-exp">
            {health.refreshExpiresAt ?? "—"}
          </dd>
          <dt>URN miembro</dt>
          <dd data-testid="linkedin-health-tech-urn">
            {health.memberUrnPresent ? "presente" : "ausente"}
          </dd>
        </dl>
      </details>
    </div>
  );
}
