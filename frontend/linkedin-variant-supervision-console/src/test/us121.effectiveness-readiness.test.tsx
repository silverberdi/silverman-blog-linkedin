import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { EffectivenessReadinessPanel } from "../components/EffectivenessReadinessPanel";
import {
  assertNoScheduleAsPerformanceCopy,
  buildDefaultMetricReadiness,
  buildMetricSuggestionPrompt,
  displayMetricValue,
  METRIC_SUGGESTION_GUARD,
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

  it("lets the operator scope evidence to an explicit reporting period", async () => {
    const user = userEvent.setup();
    render(<EffectivenessReadinessPanel />);
    expect(screen.getByTestId("effectiveness-period-label")).toHaveTextContent(
      "Periodo no seleccionado",
    );
    await user.type(screen.getByTestId("effectiveness-period"), "2026-12");
    expect(screen.getByTestId("effectiveness-period-label")).toHaveTextContent(
      /diciembre de 2026/i,
    );
    expect(screen.getByTestId("effectiveness-period-label")).toHaveTextContent(
      /Carga manual disponible/i,
    );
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

  it("builds a bounded metric suggestion prompt that abstains without evidence", () => {
    const prompt = buildMetricSuggestionPrompt(buildDefaultMetricReadiness(), "Resume tendencias");
    expect(prompt).toContain(METRIC_SUGGESTION_GUARD);
    expect(prompt).toContain("Evidencia disponible: ninguna");
    expect(prompt).toMatch(/no inventes valores/i);
  });
});
