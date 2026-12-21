import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ImmediateSendModal } from "../components/ArticulosWorkArea";

const action = {
  article: { title: "Guardrails", campaignId: "camp" } as never,
  channel: "linkedin" as const,
};

describe("LinkedIn immediate-send package gate", () => {
  it("keeps confirm disabled and offers package generation when missing", () => {
    render(
      <ImmediateSendModal
        action={action}
        packageReady={false}
        busy={false}
        onCancel={vi.fn()}
        onGeneratePackage={vi.fn()}
        onSend={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Generar paquete LinkedIn" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar envío" })).toBeDisabled();
  });

  it("enables immediate confirmation after package generation", () => {
    render(
      <ImmediateSendModal
        action={action}
        packageReady
        busy={false}
        onCancel={vi.fn()}
        onGeneratePackage={vi.fn()}
        onSend={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Confirmar envío" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Generar paquete LinkedIn" })).not.toBeInTheDocument();
  });
});
