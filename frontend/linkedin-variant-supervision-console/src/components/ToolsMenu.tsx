import { useCallback, useEffect, useId, useRef, useState } from "react";

type ToolsMenuProps = {
  gapSettingsOpen: boolean;
  contentBacklogOpen: boolean;
  flowBDraftsOpen: boolean;
  onOpenGapSettings: () => void;
  onOpenContentBacklog: () => void;
  onOpenFlowBDrafts: () => void;
  /** When set, show quiet publish-guard detail inside the menu. */
  enablementDetail?: string | null;
};

/**
 * Secondary header actions (US-101) — Gap settings, Content backlog, Flow B drafts.
 * Primary Week/Month, Filters, Refresh, dry-run stay outside this menu.
 */
export function ToolsMenu({
  gapSettingsOpen,
  contentBacklogOpen,
  flowBDraftsOpen,
  onOpenGapSettings,
  onOpenContentBacklog,
  onOpenFlowBDrafts,
  enablementDetail,
}: ToolsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback(() => setOpen(false), []);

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
    <div className="tools-menu" ref={rootRef} data-testid="tools-menu">
      <button
        type="button"
        className="icon-button tools-menu-trigger"
        data-testid="header-tools-btn"
        aria-label="Tools menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
      >
        Tools
      </button>
      {open ? (
        <div
          id={menuId}
          className="tools-menu-panel"
          role="menu"
          data-testid="tools-menu-panel"
        >
          <button
            type="button"
            role="menuitem"
            className="tools-menu-item"
            aria-label="Flow B gap operator settings"
            aria-haspopup="dialog"
            aria-expanded={gapSettingsOpen}
            data-testid="header-gap-settings-btn"
            onClick={() => {
              close();
              onOpenGapSettings();
            }}
          >
            Gap settings
          </button>
          <button
            type="button"
            role="menuitem"
            className="tools-menu-item"
            aria-label="Editorial content backlog"
            aria-haspopup="dialog"
            aria-expanded={contentBacklogOpen}
            data-testid="header-content-backlog-btn"
            onClick={() => {
              close();
              onOpenContentBacklog();
            }}
          >
            Content backlog
          </button>
          <button
            type="button"
            role="menuitem"
            className="tools-menu-item"
            aria-label="Flow B pending blog drafts"
            aria-haspopup="dialog"
            aria-expanded={flowBDraftsOpen}
            data-testid="header-flow-b-drafts-btn"
            onClick={() => {
              close();
              onOpenFlowBDrafts();
            }}
          >
            Flow B drafts
          </button>
          {enablementDetail ? (
            <p
              className="tools-menu-enablement"
              data-testid="tools-enablement-detail"
            >
              {enablementDetail}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
