/**
 * US-106 — primary work-area destinations for Authority Manager navigation.
 */
export type WorkArea =
  | "inicio"
  | "calendario"
  | "articulos"
  | "linkedin"
  | "drafts-ia"
  | "backlog"
  | "sistema";

export const WORK_AREAS: readonly WorkArea[] = [
  "inicio",
  "calendario",
  "articulos",
  "linkedin",
  "drafts-ia",
  "backlog",
  "sistema",
] as const;

export const WORK_AREA_LABEL: Record<WorkArea, string> = {
  inicio: "Inicio",
  calendario: "Calendario",
  articulos: "Artículos",
  linkedin: "LinkedIn",
  "drafts-ia": "Drafts IA",
  backlog: "Backlog",
  sistema: "Sistema",
};

export function isCalendarWorkArea(area: WorkArea): boolean {
  return area === "calendario" || area === "linkedin";
}

export function workAreaTestId(area: WorkArea): string {
  return `nav-${area}`;
}
