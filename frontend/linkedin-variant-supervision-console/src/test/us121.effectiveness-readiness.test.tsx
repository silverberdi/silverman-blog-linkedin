import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EffectivenessReadinessPanel } from "../components/EffectivenessReadinessPanel";
import {
  assertNoScheduleAsPerformanceCopy,
  buildDefaultMetricReadiness,
  displayMetricValue,
} from "../models/effectivenessMetrics";

describe("US-121 evidence-backed effectiveness readiness", () => {
  it("labels unavailable metrics explicitly instead of rendering false zeros", () => {
    const items = buildDefaultMetricReadiness();

    expect(items.every((item) => item.value === null)).toBe(true);
    expect(items.map(displayMetricValue)).toEqual([
      "Pendiente de carga manual",
      "Sin permiso",
      "No disponible por API",
      "No configurado",
    ]);
  });

  it("renders source states and explains that schedule is not performance", () => {
    render(<EffectivenessReadinessPanel />);

    expect(screen.getByTestId("effectiveness-readiness-panel")).toHaveTextContent(
      "Métricas con evidencia",
    );
    expect(screen.getByText("Sin evidencia ≠ cero")).toBeInTheDocument();
    expect(screen.getByText("Agenda ≠ desempeño")).toBeInTheDocument();
    expect(screen.getAllByText("Sin permiso").length).toBeGreaterThan(0);
    expect(screen.getAllByText("No disponible por API").length).toBeGreaterThan(0);
  });

  it("rejects copy that treats scheduled work as performance evidence", () => {
    expect(
      assertNoScheduleAsPerformanceCopy(
        "La agenda no se usa como desempeño y requiere evidencia.",
      ),
    ).toBe(true);
    expect(
      assertNoScheduleAsPerformanceCopy("La agenda cuenta como desempeño."),
    ).toBe(false);
  });
});
