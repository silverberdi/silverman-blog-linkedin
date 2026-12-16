import type { ConsoleView } from "../models/supervision";
import { Button, cn } from "./ui";

/**
 * Persistent desktop/mobile view switcher (US-040G): Week | Month only.
 * Context preservation is owned by the store; this control only requests a view
 * change (which may warn on unsaved drafts).
 */
export function ViewSwitcher({
  activeView,
  onChange,
}: {
  activeView: ConsoleView;
  onChange: (view: ConsoleView) => void;
}) {
  return (
    <div
      className="inline-grid grid-cols-2 rounded-control border border-border bg-surface-raised p-0.5"
      role="tablist"
      aria-label="Vistas de calendario"
    >
      <Button
        type="button"
        role="tab"
        aria-selected={activeView === "week"}
        variant={activeView === "week" ? "primary" : "ghost"}
        size="sm"
        className={cn(
          "min-w-20 border-transparent",
          activeView !== "week" && "text-muted hover:text-accent",
        )}
        onClick={() => onChange("week")}
        data-testid="view-week"
      >
        Semana
      </Button>
      <Button
        type="button"
        role="tab"
        aria-selected={activeView === "month"}
        variant={activeView === "month" ? "primary" : "ghost"}
        size="sm"
        className={cn(
          "min-w-20 border-transparent",
          activeView !== "month" && "text-muted hover:text-accent",
        )}
        onClick={() => onChange("month")}
        data-testid="view-month"
      >
        Mes
      </Button>
    </div>
  );
}
