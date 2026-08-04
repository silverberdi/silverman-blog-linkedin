/**
 * App shell: Authority Manager chrome (US-106 nav + language), quiet session
 * (US-100), Tools overflow for Gap settings (US-101), Week | Month under Calendario.
 */
import { type ReactNode, useCallback, useState } from "react";
import { AccountMenu } from "./AccountMenu";
import { Banner } from "./Banner";
import { ContentBacklogModal } from "./ContentBacklogModal";
import { FiltersModal } from "./FiltersModal";
import { FlowBPendingDraftsModal } from "./FlowBPendingDraftsModal";
import { GapSettingsModal } from "./GapSettingsModal";
import { ArticulosWorkArea } from "./ArticulosWorkArea";
import { InicioActionInbox } from "./InicioActionInbox";
import { PrimaryNav } from "./PrimaryNav";
import { SistemaWorkArea } from "./SistemaWorkArea";
import { StatusSummary } from "./StatusSummary";
import { ToastHost } from "./ToastHost";
import { ToolsMenu } from "./ToolsMenu";
import { ViewSwitcher } from "./ViewSwitcher";
import { WorkAreaScaffold } from "./WorkAreaScaffold";
import { countActiveFilters } from "../models/supervision";
import { useSupervisionStore } from "../models/store";
import {
  displayDeploymentEnvironment,
  type DeploymentEnvironment,
} from "../config/operatorUiConfig";
import { isCalendarWorkArea, type WorkArea } from "../models/workArea";
import { WORK_AREA_LABEL } from "../models/workArea";

export function AppShell({
  children,
  deploymentEnvironment,
}: {
  children: ReactNode;
  /** US-094: active paired environment when separated UI pairing succeeds. */
  deploymentEnvironment?: DeploymentEnvironment;
}) {
  const {
    snapshot,
    scheduleSnapshot,
    activeView,
    requestViewChange,
    activeWorkArea,
    setActiveWorkArea,
    loading,
    lastScheduleRefreshAt,
    quietRefreshInFlight,
    statusBanner,
    sessionBanner,
    sessionState,
    refreshAll,
    clearAuth,
    signIn,
    dryRunDefault,
    setDryRunDefault,
    canMutate,
    filters,
    unsavedEditDraft,
    unsavedScheduleDraft,
  } = useSupervisionStore();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const closeFilters = useCallback(() => setFiltersOpen(false), []);
  const [gapSettingsOpen, setGapSettingsOpen] = useState(false);
  const closeGapSettings = useCallback(() => setGapSettingsOpen(false), []);
  const [flowBDraftsOpen, setFlowBDraftsOpen] = useState(false);
  const closeFlowBDrafts = useCallback(() => setFlowBDraftsOpen(false), []);
  const [contentBacklogOpen, setContentBacklogOpen] = useState(false);
  const closeContentBacklog = useCallback(() => setContentBacklogOpen(false), []);

  const activeFilterCount = countActiveFilters(filters);
  const filtersActive = activeFilterCount > 0;
  const showCalendarChrome = isCalendarWorkArea(activeWorkArea);

  const enablementSource = snapshot ?? scheduleSnapshot;
  const publishGuardOn = Boolean(enablementSource?.linkedinPublicationEnabled);
  const enablementChipLabel = enablementSource
    ? publishGuardOn
      ? "Guard on"
      : "Guard off"
    : "";
  const enablementDetail = enablementSource
    ? publishGuardOn
      ? "Publish guard on — console supervises only (not LinkedIn API published)."
      : "Publish guard off — supervision still available (not LinkedIn API published)."
    : null;
  const enablementTitle = enablementSource
    ? publishGuardOn
      ? "LinkedIn API publish guard is on. This console still only supervises."
      : "LinkedIn API publish guard is off. Supervision stays available."
    : undefined;

  const needsReauth =
    sessionState === "anonymous" ||
    sessionState === "expired" ||
    sessionState === "forbidden";

  const actionRequiredSession = sessionState !== "authenticated";

  const pausedForDraft = unsavedEditDraft || unsavedScheduleDraft;
  const freshnessLabel = quietRefreshInFlight
    ? "Updating…"
    : pausedForDraft
      ? "Refresh paused while editing"
      : lastScheduleRefreshAt != null
        ? `Updated ${new Date(lastScheduleRefreshAt).toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
          })}`
        : null;

  const showStatusBanner =
    Boolean(statusBanner.text) &&
    (statusBanner.kind === "warn" || statusBanner.kind === "error");

  function selectWorkArea(area: WorkArea) {
    setActiveWorkArea(area);
    if (area === "drafts-ia") {
      setFlowBDraftsOpen(true);
    }
    if (area === "backlog") {
      setContentBacklogOpen(true);
    }
  }

  return (
    <main className="console-shell" data-testid="app-shell">
      <ToastHost />
      <div className="console-layout">
        <PrimaryNav
          activeWorkArea={activeWorkArea}
          onSelect={selectWorkArea}
        />

        <div className="console-main">
          <header className="app-bar">
            <div className="brand-lockup">
              <p className="eyebrow">Silverman</p>
              <h1>Authority Manager</h1>
              {deploymentEnvironment ? (
                <span
                  className={`env-badge env-${deploymentEnvironment}`}
                  data-testid="deployment-environment-badge"
                  title={`Paired with ${deploymentEnvironment} worker API`}
                >
                  {displayDeploymentEnvironment(deploymentEnvironment)}
                </span>
              ) : null}
            </div>

            <section
              className="app-controls"
              data-testid="affordance-nav"
              aria-label="View and refresh"
            >
              {showCalendarChrome ? (
                <ViewSwitcher
                  activeView={activeView}
                  onChange={requestViewChange}
                />
              ) : null}
              {showCalendarChrome ? (
                <button
                  type="button"
                  className={`icon-button filters-header-btn${filtersActive ? " is-active" : ""}`}
                  aria-label={
                    filtersActive
                      ? `Filters, ${activeFilterCount} active`
                      : "Filters"
                  }
                  aria-haspopup="dialog"
                  aria-expanded={filtersOpen}
                  data-testid="header-filters-btn"
                  onClick={() => setFiltersOpen(true)}
                >
                  Filters
                  {filtersActive && (
                    <span
                      className="filters-active-badge"
                      data-testid="filters-active-badge"
                      aria-hidden="true"
                    >
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              ) : null}
              <button
                type="button"
                className="icon-button"
                aria-label="Refresh pending and schedule data"
                data-testid="load-btn"
                disabled={loading || quietRefreshInFlight}
                onClick={() => void refreshAll()}
              >
                Refresh
              </button>
              {freshnessLabel ? (
                <span
                  className="schedule-refresh-freshness"
                  data-testid="schedule-refresh-freshness"
                  aria-live="polite"
                  title="Schedule and pending data freshness (not LinkedIn API published)"
                >
                  {freshnessLabel}
                </span>
              ) : null}
              <div className="mode-toggle toolbar-dry-run">
                <input
                  type="checkbox"
                  id="shell-dry-run-default"
                  data-testid="shell-dry-run-default"
                  checked={dryRunDefault}
                  onChange={(e) => setDryRunDefault(e.target.checked)}
                />
                <label htmlFor="shell-dry-run-default">
                  {dryRunDefault ? "Dry-run" : "Commit"}
                </label>
              </div>
              <ToolsMenu
                gapSettingsOpen={gapSettingsOpen}
                onOpenGapSettings={() => setGapSettingsOpen(true)}
                enablementDetail={enablementDetail}
              />
              {enablementChipLabel && (
                <span
                  className={`enablement-chip ${publishGuardOn ? "is-on" : "is-off"}`}
                  data-testid="enablement-chip"
                  title={enablementTitle}
                >
                  {enablementChipLabel}
                </span>
              )}
              {sessionState === "authenticated" ? <AccountMenu /> : null}
            </section>
          </header>

          {actionRequiredSession ? (
            <section
              className={`session-strip session-strip-${sessionState}`}
              data-testid="affordance-session"
              aria-label="Session"
            >
              <div>
                <span
                  className={`session-dot session-${sessionState}`}
                  aria-hidden="true"
                />
                <span data-testid="session-banner">{sessionBanner.text}</span>
              </div>
              <div className="toolbar toolbar-session">
                {needsReauth && (
                  <button
                    type="button"
                    data-testid="sign-in-btn"
                    disabled={loading}
                    onClick={() => void signIn()}
                  >
                    Sign in
                  </button>
                )}
                <button
                  type="button"
                  className="secondary"
                  data-testid="clear-key-btn"
                  onClick={clearAuth}
                >
                  Clear session credential
                </button>
              </div>
            </section>
          ) : null}

          {showStatusBanner && (
            <div className="alert-stack">
              <Banner
                kind={statusBanner.kind}
                text={statusBanner.text}
                testId="status-banner"
              />
            </div>
          )}

          {!canMutate && sessionState !== "authenticated" && (
            <p className="note" data-testid="mutation-gated-note">
              Mutations are disabled until you sign in with write permission.
            </p>
          )}
          {sessionState === "authenticated" && !canMutate && (
            <p className="note" data-testid="readonly-gated-note">
              Read-only session: review is available, mutations are disabled.
            </p>
          )}

          <p className="work-area-title" data-testid="work-area-title">
            {WORK_AREA_LABEL[activeWorkArea]}
          </p>

          {showCalendarChrome ? <StatusSummary /> : null}

          {activeWorkArea === "linkedin" ? (
            <div className="linkedin-health-entry" data-testid="linkedin-health-entry">
              <button
                type="button"
                data-testid="linkedin-open-health"
                onClick={() => setActiveWorkArea("sistema")}
              >
                LinkedIn Health
              </button>
              <span className="meta">
                {" "}
                — preparación OAuth, guardia y bloqueos (misma vista en Sistema)
              </span>
            </div>
          ) : null}

          {showCalendarChrome ? (
            <section
              className="affordance-group affordance-content"
              data-testid="affordance-content"
              aria-label={
                activeWorkArea === "linkedin"
                  ? "Publicaciones LinkedIn"
                  : activeView === "month"
                    ? "Month schedule view"
                    : "Week schedule view"
              }
            >
              {children}
            </section>
          ) : null}

          {activeWorkArea === "inicio" ? (
            <InicioActionInbox
              onSelectWorkArea={selectWorkArea}
              onOpenDrafts={() => setFlowBDraftsOpen(true)}
              onOpenBacklog={() => setContentBacklogOpen(true)}
            />
          ) : null}
          {activeWorkArea === "articulos" ? <ArticulosWorkArea /> : null}
          {activeWorkArea === "sistema" ? <SistemaWorkArea /> : null}
          {activeWorkArea === "drafts-ia" ? (
            <WorkAreaScaffold
              area="drafts-ia"
              onOpenWork={() => setFlowBDraftsOpen(true)}
            />
          ) : null}
          {activeWorkArea === "backlog" ? (
            <WorkAreaScaffold
              area="backlog"
              onOpenWork={() => setContentBacklogOpen(true)}
            />
          ) : null}

          <footer>
            Diagnósticos técnicos siguen disponibles en el detalle del evento.
            Honestidad ADR-0001 / publicación LinkedIn bajo demanda en la cuenta.
          </footer>
        </div>
      </div>

      <FiltersModal open={filtersOpen} onClose={closeFilters} />
      <GapSettingsModal open={gapSettingsOpen} onClose={closeGapSettings} />
      <ContentBacklogModal
        open={contentBacklogOpen}
        onClose={closeContentBacklog}
      />
      <FlowBPendingDraftsModal open={flowBDraftsOpen} onClose={closeFlowBDrafts} />
    </main>
  );
}
