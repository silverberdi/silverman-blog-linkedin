import { render, screen } from "@testing-library/react";
import { CalendarDays } from "lucide-react";
import {
  Badge,
  Button,
  MetricTile,
  OperationalAlert,
  ProgressBar,
} from "../components/ui";

describe("US-118 Tailwind visual system primitives", () => {
  it("renders open-source icon-ready buttons with accessible names", () => {
    render(
      <Button aria-label="Abrir calendario" size="icon" variant="secondary">
        <CalendarDays aria-hidden="true" size={18} />
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Abrir calendario" })).toHaveClass(
      "rounded-control",
    );
  });

  it("provides reusable badges, metric tiles, and progress bars", () => {
    render(
      <section>
        <Badge tone="success">Publicado</Badge>
        <MetricTile label="Programadas" value={4} helper="Proxima semana" />
        <ProgressBar label="Cobertura LinkedIn" value={3} max={4} />
      </section>,
    );

    expect(screen.getByText("Publicado")).toHaveClass("border-success/50");
    expect(screen.getByText("Programadas")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Cobertura LinkedIn" }))
      .toHaveAttribute("aria-valuenow", "3");
  });

  it("standardizes concise operational alerts", () => {
    render(
      <OperationalAlert
        title="Riesgo operativo"
        what="Bloqueo de secuencia"
        why="La publicacion siguiente no debe adelantarse sin resolver la anterior."
        next="Abrir la publicacion bloqueante y aplicar una reparacion elegible."
        action={<Button>Resolver</Button>}
      />,
    );

    expect(screen.getByText("Riesgo operativo")).toBeInTheDocument();
    expect(screen.getByText("Qué pasó")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resolver" })).toBeEnabled();
  });
});
