/**
 * US-106 — app-style primary navigation (desktop rail + mobile drawer).
 */
import { useCallback, useEffect, useId, useState } from "react";
import {
  WORK_AREAS,
  WORK_AREA_LABEL,
  workAreaTestId,
  type WorkArea,
} from "../models/workArea";

type PrimaryNavProps = {
  activeWorkArea: WorkArea;
  onSelect: (area: WorkArea) => void;
};

export function PrimaryNav({ activeWorkArea, onSelect }: PrimaryNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerId = useId();

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMobile();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, closeMobile]);

  function select(area: WorkArea) {
    onSelect(area);
    closeMobile();
  }

  return (
    <>
      <div className="primary-nav-mobile-bar" data-testid="primary-nav-mobile">
        <button
          type="button"
          className="icon-button primary-nav-toggle"
          data-testid="primary-nav-toggle"
          aria-label="Abrir navegación"
          aria-expanded={mobileOpen}
          aria-controls={drawerId}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          Menú
        </button>
        <span
          className="primary-nav-mobile-current"
          data-testid="primary-nav-current"
        >
          {WORK_AREA_LABEL[activeWorkArea]}
        </span>
      </div>

      {mobileOpen ? (
        <div
          className="primary-nav-drawer-backdrop"
          data-testid="primary-nav-drawer-backdrop"
          onClick={closeMobile}
          aria-hidden="true"
        />
      ) : null}

      <nav
        id={drawerId}
        className={`primary-nav${mobileOpen ? " is-drawer-open" : ""}`}
        data-testid="primary-nav"
        aria-label="Navegación principal"
      >
        <div className="primary-nav-drawer-header">
          <p className="primary-nav-heading">Authority Manager</p>
          <button
            type="button"
            className="secondary primary-nav-close"
            data-testid="primary-nav-close"
            aria-label="Cerrar navegación"
            onClick={closeMobile}
          >
            Cerrar
          </button>
        </div>
        <ul className="primary-nav-list" role="list">
          {WORK_AREAS.map((area) => {
            const active = area === activeWorkArea;
            return (
              <li key={area}>
                <button
                  type="button"
                  className={`primary-nav-item${active ? " is-active" : ""}`}
                  data-testid={workAreaTestId(area)}
                  aria-current={active ? "page" : undefined}
                  onClick={() => select(area)}
                >
                  {WORK_AREA_LABEL[area]}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
