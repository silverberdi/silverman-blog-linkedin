import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ArticleScheduleModal } from "../components/ArticleScheduleModal";

function clientStub() {
  return {
    generateLinkedInPackage: vi.fn().mockResolvedValue({ status: "completed", variants: [{ publish_state: "pending" }] }),
    getFlowACampaignIndex: vi.fn().mockResolvedValue({ campaigns: [{ campaign_id: "camp", linkedin_package_ready: true }] }),
    getScheduleVisibility: vi.fn().mockResolvedValue({ items: [{ campaign_id: "camp", channel: "linkedin", scheduled_at_utc: "2026-12-23T17:00:00Z" }] }),
    scheduleArticle: vi.fn().mockResolvedValue({ status: "scheduled", campaign_id: "camp", linkedin_at_utc: "2026-12-23T17:00:00Z", variant_schedules: [] }),
    canMutate: vi.fn().mockReturnValue(true),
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

  it("does not report package success when a fresh projection is still missing it", async () => {
    const client = clientStub() as any;
    client.getFlowACampaignIndex.mockResolvedValue({ campaigns: [{ campaign_id: "camp", linkedin_package_ready: false }] });
    render(<ArticleScheduleModal open campaignId="camp" blogPublished client={client} onClose={vi.fn()} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Generar paquete LinkedIn" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("linkedin_package_persistence_mismatch"));
  });

  it("does not close or claim success when the calendar projection belongs to another campaign", async () => {
    const client = clientStub() as any;
    client.getScheduleVisibility.mockResolvedValue({ items: [{ campaign_id: "other", channel: "linkedin", scheduled_at_utc: "2026-12-23T17:00:00Z" }] });
    const onSaved = vi.fn();
    render(<ArticleScheduleModal open campaignId="camp" blogPublished linkedinPackageReady client={client} onClose={vi.fn()} onSaved={onSaved} />);
    fireEvent.change(screen.getByLabelText("LinkedIn"), { target: { value: "2026-12-23T12:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Programar" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("schedule_persistence_mismatch"));
    expect(onSaved).not.toHaveBeenCalled();
  });
});
