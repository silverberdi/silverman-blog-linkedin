import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  accountInitials,
  sessionHonestyDetailText,
} from "../api/session";
import { useSupervisionStore } from "../models/store";
import { cn } from "./ui";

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
  const identityLabel = operatorEmail?.trim() || "Sesión autenticada";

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
    <div className="relative" ref={rootRef} data-testid="account-menu">
      <button
        type="button"
        className={cn(
          "inline-flex size-12 items-center justify-center rounded-full border border-border-strong bg-surface-raised text-sm font-black text-ink shadow-sm transition",
          "hover:border-accent/70 hover:text-accent",
        )}
        data-testid="account-menu-trigger"
        aria-label={`Menú de cuenta de ${identityLabel}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span aria-hidden="true">
          {initials}
        </span>
      </button>
      {open ? (
        <div
          id={menuId}
          className="absolute right-0 z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] rounded-panel border border-border bg-surface-raised p-3 shadow-panel"
          role="menu"
          data-testid="account-menu-panel"
        >
          <p
            className="break-words border-b border-border pb-3 text-sm font-extrabold text-ink"
            data-testid="account-menu-identity"
          >
            {identityLabel}
          </p>
          <button
            type="button"
            role="menuitem"
            className="mt-2 flex min-h-touch w-full items-center rounded-control px-3 py-2 text-left text-sm font-bold text-muted transition hover:text-accent"
            data-testid="account-honesty-btn"
            aria-expanded={honestyOpen}
            onClick={() => setHonestyOpen((prev) => !prev)}
          >
            Honestidad de publicación
          </button>
          {honestyOpen ? (
            <p
              className="rounded-control border border-border bg-surface p-3 text-sm leading-relaxed text-muted"
              data-testid="account-honesty-detail"
            >
              {sessionHonestyDetailText({ googleAuthEnabled })}
            </p>
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="mt-2 flex min-h-touch w-full items-center rounded-control px-3 py-2 text-left text-sm font-bold text-danger transition hover:text-danger/80"
            data-testid="account-clear-session-btn"
            onClick={() => {
              close();
              clearAuth();
            }}
          >
            Cerrar sesión local
          </button>
        </div>
      ) : null}
    </div>
  );
}
