/**
 * App shell: Authority Manager chrome (US-106 nav + language), quiet session
 * (US-100), Tools overflow for Gap settings (US-101), Week | Month under Calendario.
 * US-112: Drafts IA + Backlog are first-class work areas (not modal-primary).
 */
import { type ReactNode, useCallback, useState } from "react";
import { AccountMenu } from "./AccountMenu";
import { Banner } from "./Banner";
import { FiltersModal } from "./FiltersModal";
import { ArticulosWorkArea } from "./ArticulosWorkArea";
import { BacklogWorkArea } from "./BacklogWorkArea";
import { DraftsIaWorkArea } from "./DraftsIaWorkArea";
import { InicioActionInbox } from "./InicioActionInbox";
import { PrimaryNav, TopLevelNav, type TopLevelArea } from "./PrimaryNav";
import { SistemaWorkArea } from "./SistemaWorkArea";
import { ToastHost } from "./ToastHost";
import { ViewSwitcher } from "./ViewSwitcher";
import { monthLabel, weekLabel } from "../models/dateHelpers";
import { countActiveFilters } from "../models/supervision";
import { useSupervisionStore } from "../models/store";
import {
  displayDeploymentEnvironment,
  type DeploymentEnvironment,
} from "../config/operatorUiConfig";
import { isCalendarWorkArea, type WorkArea } from "../models/workArea";
import { WORK_AREA_LABEL } from "../models/workArea";
import { Button, cn } from "./ui";

export function AppShell({
  children,
  deploymentEnvironment,
}: {
  children: ReactNode;
  /** US-094: active paired environment when separated UI pairing succeeds. */
  deploymentEnvironment?: DeploymentEnvironment;
}) {
  const {
    activeView,
    requestViewChange,
    activeWorkArea,
    setActiveWorkArea,
    monthCursor,
    weekCursor,
    loading,
    quietRefreshInFlight,
    statusBanner,
    sessionBanner,
    sessionState,
    clearAuth,
    signIn,
    refreshAll,
    canMutate,
    filters,
    dryRunDefault,
    lastScheduleRefreshAt,
    hiddenCriticalCount,
    operationalCounts,
  } = useSupervisionStore();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [topLevelArea, setTopLevelArea] = useState<TopLevelArea>("inicio");
  const closeFilters = useCallback(() => setFiltersOpen(false), []);

  const activeFilterCount = countActiveFilters(filters);
  const filtersActive = activeFilterCount > 0;
  const showCalendarChrome = isCalendarWorkArea(activeWorkArea);
  const calendarPeriodLabel =
    activeView === "month" ? monthLabel(monthCursor) : weekLabel(weekCursor);
  const needsReauth =
    sessionState === "anonymous" ||
    sessionState === "expired" ||
    sessionState === "forbidden";

  const actionRequiredSession = sessionState !== "authenticated";

  const showStatusBanner =
    Boolean(statusBanner.text) &&
    (statusBanner.kind === "warn" || statusBanner.kind === "error");
  const lastRefreshLabel = quietRefreshInFlight
    ? "Actualizando"
    : lastScheduleRefreshAt != null
      ? `Actualizado ${new Date(lastScheduleRefreshAt).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })}`
      : "Sin actualización";
  const globalHealthLabel =
    hiddenCriticalCount > 0
      ? `${hiddenCriticalCount} críticas ocultas`
      : operationalCounts.failed > 0
        ? `${operationalCounts.failed} fallidas`
        : operationalCounts.blocked > 0
          ? `${operationalCounts.blocked} bloqueadas`
          : "Operación estable";

  function selectWorkArea(area: WorkArea) {
    setActiveWorkArea(area);
  }

  function selectTopLevelArea(area: TopLevelArea) {
    setTopLevelArea(area);
  }

  const showingLegacyMenu = topLevelArea === "menu-antiguo";
  const showingInicioCalendar = topLevelArea === "inicio";
  const showingNewArticles = topLevelArea === "articulos";

  const calendarToolbar = (
    <div
      className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-2 rounded-panel border border-border bg-surface p-2 max-md:grid-cols-2"
      data-testid="calendar-local-toolbar"
      aria-label="Controles de calendario"
    >
      <ViewSwitcher activeView={activeView} onChange={requestViewChange} />
      <h2
        className="truncate text-center text-base font-black text-ink max-md:col-span-2 max-md:row-start-2 max-md:text-left"
        data-testid="calendar-toolbar-title"
      >
        {calendarPeriodLabel}
      </h2>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        data-testid="load-btn"
        disabled={loading || quietRefreshInFlight}
        onClick={() => void refreshAll({ quiet: true, preserveActionBanner: true })}
      >
        Actualizar
      </Button>
      <Button
        type="button"
        variant={filtersActive ? "primary" : "secondary"}
        size="sm"
        className="relative"
        aria-label={filtersActive ? `Filtros, ${activeFilterCount} activos` : "Filtros"}
        aria-haspopup="dialog"
        aria-expanded={filtersOpen}
        data-testid="header-filters-btn"
        onClick={() => setFiltersOpen(true)}
      >
        Filtros
        {filtersActive && (
          <span
            className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-warning text-xs font-black text-warning-ink"
            data-testid="filters-active-badge"
            aria-hidden="true"
          >
            {activeFilterCount}
          </span>
        )}
      </Button>
    </div>
  );

  return (
    <main
      className="min-h-screen bg-canvas px-2.5 pb-12 pt-2 text-ink sm:px-4 lg:px-5"
      data-testid="app-shell"
    >
      <ToastHost />
      <div className="mx-auto min-h-[calc(100vh-3rem)] max-w-[1920px]">
        <div className="grid gap-3">
          <header
            className="sticky top-0 z-40 -mx-2.5 grid grid-cols-[minmax(12rem,max-content)_minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-canvas/95 px-2.5 py-2 shadow-[0_12px_26px_rgba(0,0,0,0.24)] backdrop-blur max-md:grid-cols-[minmax(0,1fr)_auto] sm:-mx-4 sm:px-4 lg:-mx-5 lg:px-5"
            data-testid="app-header"
          >
            <div className="min-w-0">
              <p className="text-[0.68rem] font-black uppercase tracking-[0.22em] text-accent">
                Silverman
              </p>
              <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-black tracking-normal text-ink md:text-2xl">
                  Consola Silverman
                </h1>
              {deploymentEnvironment ? (
                <span
                  className="inline-flex min-h-6 items-center rounded-control border border-success/50 px-2 text-[0.7rem] font-black uppercase tracking-wide text-success"
                  data-testid="deployment-environment-badge"
                  title={`Emparejada con API ${deploymentEnvironment}`}
                >
                  {displayDeploymentEnvironment(deploymentEnvironment)}
                </span>
              ) : null}
              </div>
            </div>

            <TopLevelNav activeArea={topLevelArea} onSelect={selectTopLevelArea} />

            <section
              className="flex items-center justify-end"
              data-testid="affordance-nav"
              aria-label="Cuenta"
            >
              {sessionState === "authenticated" ? <AccountMenu /> : null}
            </section>
          </header>

          <span className="sr-only" data-testid="work-area-title">
            {WORK_AREA_LABEL[activeWorkArea]}
          </span>

          {actionRequiredSession ? (
            <section
              className={cn(
                "flex flex-col gap-2 rounded-panel border p-3 md:flex-row md:items-center md:justify-between",
                sessionState === "forbidden"
                  ? "border-danger/60 bg-danger-soft"
                  : "border-warning/60 bg-warning-soft",
              )}
              data-testid="affordance-session"
              aria-label="Sesión"
            >
              <div className="flex items-center gap-3 font-bold text-ink">
                <span
                  className={cn(
                    "size-2.5 rounded-full",
                    sessionState === "forbidden" ? "bg-danger" : "bg-warning",
                  )}
                  aria-hidden="true"
                />
                <span data-testid="session-banner">{sessionBanner.text}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {needsReauth && (
                  <Button
                    type="button"
                    data-testid="sign-in-btn"
                    disabled={loading}
                    onClick={() => void signIn()}
                  >
                    Iniciar sesión
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  data-testid="clear-key-btn"
                  onClick={clearAuth}
                >
                  Cerrar sesión local
                </Button>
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
              Las acciones están bloqueadas hasta iniciar sesión con permisos de escritura.
            </p>
          )}
          {sessionState === "authenticated" && !canMutate && (
            <p className="note" data-testid="readonly-gated-note">
              Sesión de solo lectura: puedes revisar, pero no aplicar cambios.
            </p>
          )}

          {showingLegacyMenu && showCalendarChrome ? calendarToolbar : null}

          {showingInicioCalendar ? (
            <section
              className="grid min-w-0 gap-3 rounded-panel border border-border bg-surface p-2"
              data-testid="inicio-calendar-card"
              aria-label="Calendario de Inicio"
            >
              {calendarToolbar}
              <div className="calendario-planning-layout min-w-0">
                {children}
              </div>
            </section>
          ) : null}

          {showingLegacyMenu && showCalendarChrome ? (
            <section
              className="affordance-group affordance-content"
              data-testid="affordance-content"
              aria-label={
                activeView === "month"
                    ? "Vista mensual"
                    : "Vista semanal"
              }
            >
              {children}
            </section>
          ) : null}

          {showingNewArticles ? (
            <ArticulosWorkArea />
          ) : !showingInicioCalendar && showingLegacyMenu ? (
            <>
              <section
                className="rounded-panel border border-border bg-surface px-3 py-2"
                data-testid="legacy-menu-panel"
                aria-label="Menú antiguo"
              >
                <PrimaryNav activeWorkArea={activeWorkArea} onSelect={selectWorkArea} />
              </section>
              {activeWorkArea === "inicio" ? (
                <InicioActionInbox onSelectWorkArea={selectWorkArea} />
              ) : null}
              {activeWorkArea === "articulos" ? <ArticulosWorkArea /> : null}
              {activeWorkArea === "sistema" ? <SistemaWorkArea /> : null}
              {activeWorkArea === "drafts-ia" ? <DraftsIaWorkArea /> : null}
              {activeWorkArea === "backlog" ? <BacklogWorkArea /> : null}
            </>
          ) : !showingInicioCalendar ? (
            <section
              className="min-h-[calc(100vh-12rem)] rounded-panel border border-border bg-surface"
              data-testid={`blank-work-area-${topLevelArea}`}
              aria-label={topLevelArea}
            />
          ) : null}

        </div>
      </div>

      <footer
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-canvas/95 px-3 py-2 text-[0.7rem] font-bold text-muted shadow-[0_-8px_24px_rgba(0,0,0,0.18)] backdrop-blur"
        data-testid="console-status-bar"
        aria-label="Estado de operación"
      >
        <div className="mx-auto grid max-w-[1920px] grid-cols-2 gap-2 sm:grid-cols-4" data-testid="console-status-grid">
          <span className="min-w-0 truncate rounded-control border border-border bg-surface-raised px-2 py-1" data-testid="console-status-refresh">
            <span className="mr-1 uppercase tracking-wide text-accent">Datos</span>{lastRefreshLabel}
          </span>
          <span className="min-w-0 truncate rounded-control border border-border bg-surface-raised px-2 py-1" data-testid="console-status-mode">
            <span className="mr-1 uppercase tracking-wide text-accent">Modo</span>{dryRunDefault ? "Vista previa" : "Commit real"}
          </span>
          <span className="min-w-0 truncate rounded-control border border-border bg-surface-raised px-2 py-1" data-testid="console-status-environment">
            <span className="mr-1 uppercase tracking-wide text-accent">Entorno</span>{deploymentEnvironment ? displayDeploymentEnvironment(deploymentEnvironment) : "Sin emparejar"}
          </span>
          <span className={cn("min-w-0 truncate rounded-control border px-2 py-1", hiddenCriticalCount > 0 || operationalCounts.failed > 0 ? "border-warning/50 bg-warning-soft text-warning" : "border-success/50 bg-success-soft text-success")} data-testid="console-status-health">
            <span className="mr-1 uppercase tracking-wide">Estado</span>{globalHealthLabel}
          </span>
        </div>
      </footer>

      <FiltersModal open={filtersOpen} onClose={closeFilters} />
    </main>
  );
}
