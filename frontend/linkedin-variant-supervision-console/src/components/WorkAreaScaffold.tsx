/**
 * US-106 — scaffolding panels for destinations owned by later BL-038 stories.
 */
import { OPERATOR_ENTITY } from "../models/operatorLabels";
import type { WorkArea } from "../models/workArea";
import { WORK_AREA_LABEL } from "../models/workArea";

const SCAFFOLD_COPY: Partial<
  Record<WorkArea, { title: string; body: string; nextStory: string }>
> = {
  inicio: {
    title: "Inicio",
    body: "Aquí verás la bandeja de acciones prioritarias: fallos, bloqueos, borradores IA pendientes, huecos de calendario y salud del sistema.",
    nextStory: "US-107",
  },
  articulos: {
    title: "Artículos",
    body: `Cada ${OPERATOR_ENTITY.article.toLowerCase()} agrupa el post del blog y sus ${OPERATOR_ENTITY.linkedInPublication.toLowerCase()}s asociadas, con estado operativo sin jerga de campaña.`,
    nextStory: "US-108",
  },
  sistema: {
    title: "Sistema",
    body: "Salud operativa, frescura de datos y (más adelante) recuperación y LinkedIn Health. La sesión del operador no se confunde con el estado de LinkedIn.",
    nextStory: "US-109 / US-110",
  },
  "drafts-ia": {
    title: "Drafts IA",
    body: "Revisa y aprueba borradores de blog generados por Flow B. Abre el panel de trabajo para continuar.",
    nextStory: "US-112",
  },
  backlog: {
    title: "Backlog",
    body: "Plan editorial de temas, prioridades y dependencias. Abre el panel de trabajo para continuar.",
    nextStory: "US-112",
  },
};

export function WorkAreaScaffold({
  area,
  onOpenWork,
}: {
  area: WorkArea;
  onOpenWork?: () => void;
}) {
  const copy = SCAFFOLD_COPY[area];
  if (!copy) {
    return null;
  }

  return (
    <section
      className="work-area-scaffold"
      data-testid={`work-area-${area}`}
      aria-label={WORK_AREA_LABEL[area]}
    >
      <h2>{copy.title}</h2>
      <p>{copy.body}</p>
      <p className="meta">
        Alcance profundo en {copy.nextStory}. Esta vista solo asegura navegación
        y lenguaje de operador (US-106).
      </p>
      {onOpenWork ? (
        <button type="button" data-testid={`work-area-${area}-open`} onClick={onOpenWork}>
          Abrir {copy.title}
        </button>
      ) : null}
    </section>
  );
}
