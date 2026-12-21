import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ArticleScheduleModal } from "../components/ArticleScheduleModal";

function clientStub() {
  return {
    generateLinkedInPackage: vi.fn().mockResolvedValue({ status: "completed", variants: [{ publish_state: "pending" }] }),
    scheduleArticle: vi.fn().mockResolvedValue({ status: "scheduled" }),
  } as never;
}

describe("LinkedIn package scheduling gate", () => {
  it("offers package generation instead of a LinkedIn date when variants are missing", () => {
    render(
      <ArticleScheduleModal
        open
        campaignId="camp"
        blogPublished
        client={clientStub()}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Generar paquete LinkedIn" })).toBeInTheDocument();
    expect(screen.queryByLabelText("LinkedIn")).not.toBeInTheDocument();
  });

  it("enables LinkedIn scheduling after successful package generation", async () => {
    const client = clientStub();
    const onGenerated = vi.fn();
    render(
      <ArticleScheduleModal
        open
        campaignId="camp"
        blogPublished
        client={client}
        onClose={vi.fn()}
        onSaved={vi.fn()}
        onGenerated={onGenerated}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Generar paquete LinkedIn" }));
    await waitFor(() => expect(screen.getByLabelText("LinkedIn")).toBeInTheDocument());
    expect(client.generateLinkedInPackage).toHaveBeenCalledWith("camp");
    expect(onGenerated).toHaveBeenCalledTimes(1);
  });
});
