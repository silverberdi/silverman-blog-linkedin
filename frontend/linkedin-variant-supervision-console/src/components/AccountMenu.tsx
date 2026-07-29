import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  accountInitials,
  sessionHonestyDetailText,
} from "../api/session";
import { useSupervisionStore } from "../models/store";

/**
 * Compact authenticated account chrome (US-100).
 * Identity + clear session + on-demand honesty — not a permanent strip.
 */
export function AccountMenu() {
  const { operatorEmail, clearAuth, googleAuthEnabled } = useSupervisionStore();
  const [open, setOpen] = useState(false);
  const [honestyOpen, setHonestyOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const initials = accountInitials(operatorEmail);
  const identityLabel = operatorEmail?.trim() || "Authenticated session";

  const close = useCallback(() => {
    setOpen(false);
    setHonestyOpen(false);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        close();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  return (
    <div className="account-menu" ref={rootRef} data-testid="account-menu">
      <button
        type="button"
        className="account-menu-trigger"
        data-testid="account-menu-trigger"
        aria-label={`Account menu for ${identityLabel}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="account-avatar" aria-hidden="true">
          {initials}
        </span>
      </button>
      {open ? (
        <div
          id={menuId}
          className="account-menu-panel"
          role="menu"
          data-testid="account-menu-panel"
        >
          <p className="account-menu-identity" data-testid="account-menu-identity">
            {identityLabel}
          </p>
          <button
            type="button"
            role="menuitem"
            className="account-menu-item"
            data-testid="account-honesty-btn"
            aria-expanded={honestyOpen}
            onClick={() => setHonestyOpen((prev) => !prev)}
          >
            About supervision honesty
          </button>
          {honestyOpen ? (
            <p
              className="account-menu-honesty"
              data-testid="account-honesty-detail"
            >
              {sessionHonestyDetailText({ googleAuthEnabled })}
            </p>
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="account-menu-item account-menu-sign-out"
            data-testid="account-clear-session-btn"
            onClick={() => {
              close();
              clearAuth();
            }}
          >
            Clear session / Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
