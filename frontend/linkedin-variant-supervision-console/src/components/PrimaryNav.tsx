/**
 * US-106 — app-style primary navigation.
 */
import {
  WORK_AREAS,
  WORK_AREA_LABEL,
  workAreaTestId,
  type WorkArea,
} from "../models/workArea";
import { cn } from "./ui";

type PrimaryNavProps = {
  activeWorkArea: WorkArea;
  onSelect: (area: WorkArea) => void;
};

export function PrimaryNav({ activeWorkArea, onSelect }: PrimaryNavProps) {
  return (
    <nav
      className="min-w-0 overflow-x-auto [scrollbar-width:thin]"
      data-testid="primary-nav"
      aria-label="Navegación principal"
    >
      <ul
        className="flex min-w-max items-center justify-center gap-4"
        role="list"
      >
        {WORK_AREAS.map((area) => {
          const active = area === activeWorkArea;
          return (
            <li key={area}>
              <button
                type="button"
                className={cn(
                  "relative min-h-9 border-0 bg-transparent px-0 py-1.5 text-sm font-extrabold text-muted transition",
                  "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-center after:scale-x-0 after:rounded-full after:bg-accent after:transition-transform",
                  "hover:bg-transparent hover:text-accent hover:after:scale-x-100",
                  active &&
                    "text-ink after:scale-x-100 hover:bg-transparent hover:text-ink",
                )}
                data-testid={workAreaTestId(area)}
                aria-current={active ? "page" : undefined}
                onClick={() => onSelect(area)}
              >
                <span className="whitespace-nowrap">{WORK_AREA_LABEL[area]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
