import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";
import type { EditorialContentBacklogItem } from "../api/types";

const DRAFT_SUMMARY = {
  draft_id: "draft-alpha",
  slug: "draft-alpha",
  title: "Authority framing for remote architects",
  topic_id: "topic-1",
  thesis: "Operators need clear authority framing",
  referent_positioning: "Senior architect referent",
  rationale: "Positions for leadership conversations",
  status: "pending_approval",
  blog_relative_path: "blog-posts/pending-approval/draft-alpha.md",
  image_relative_path: "blog-posts/pending-approval/draft-alpha.png",
  metadata_relative_path: "blog-posts/pending-approval/draft-alpha.flow-b.json",
  image_url: "/flow-b/pending-approval-drafts/draft-alpha/image",
  generated_at_utc: "2026-07-19T12:00:00Z",
  target_week: "2026-W30",
  empty_days: ["2026-07-20", "2026-07-22"],
};

const DRAFT_DETAIL = {
  ...DRAFT_SUMMARY,
  body_markdown: "# Authority framing\n\nBody copy.",
};

function sampleItem(
  overrides?: Partial<EditorialContentBacklogItem>,
): EditorialContentBacklogItem {
  return {
    item_id: "item-1",
    topic: "Domain-first API boundaries",
    audience: "Senior engineering leaders",
    objective: "Show practical trade-offs",
    format: "both",
    priority: "high",
    status: "idea",
    target_date: "2026-08-01",
    linkedin_derivatives: [
      {
        audience_hint: "hiring managers",
        format_hint: "short post",
        notes: "Link to blog after review",
      },
    ],
    depends_on_item_ids: [],
    queue_rank: 0,
    created_at_utc: "2026-07-20T12:00:00Z",
    updated_at_utc: "2026-07-20T12:00:00Z",
    row_version: 1,
    ...overrides,
  };
}

function basePending() {
  return {
    status: "ok",
    observed_at_utc: "2026-07-18T12:00:00Z",
    read_only: false,
    linkedin_publication_enabled: false,
    variants: [],
    issues: [],
    integration_failures: [],
  };
}

function baseSchedule() {
  return {
    status: "ok",
    observed_at_utc: "2026-07-18T12:00:00Z",
    read_only: false,
    year: 2026,
    month: 7,
    from_utc: "2026-07-01T00:00:00Z",
    to_utc: "2026-07-31T23:59:59Z",
    linkedin_publication_enabled: false,
    items: [],
    issues: [],
  };
}

function createClient(options?: {
  drafts?: typeof DRAFT_SUMMARY[];
  backlogItems?: EditorialContentBacklogItem[];
}) {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  let drafts = [...(options?.drafts ?? [DRAFT_SUMMARY])];
  let items = [...(options?.backlogItems ?? [sampleItem()])];
  let detail = { ...DRAFT_DETAIL, status: drafts[0]?.status ?? "pending_approval" };

  const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || "GET").toUpperCase();

    if (url.includes("/flow-a/linkedin-variants/pending-supervision")) {
      return new Response(JSON.stringify(basePending()), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/flow-a/schedule-visibility")) {
      return new Response(JSON.stringify(baseSchedule()), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/flow-b/gap-operator-settings")) {
      return new Response(
        JSON.stringify({
          settings_id: "default",
          source: "defaults",
          gap_trigger_enabled: false,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("/flow-b/calendar-gaps")) {
      return new Response(
        JSON.stringify({ status: "ok", gaps: [] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.match(/\/flow-b\/pending-approval-drafts\/[^/]+\/approve/)) {
      return new Response(
        JSON.stringify({
          status: "approved",
          draft_id: "draft-alpha",
          promoted: false,
          promotion_pending: true,
          dry_run: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.match(/\/flow-b\/pending-approval-drafts\/[^/]+\/reject/)) {
      return new Response(
        JSON.stringify({
          status: "rejected",
          draft_id: "draft-alpha",
          promoted: false,
          promotion_pending: false,
          dry_run: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.match(/\/flow-b\/pending-approval-drafts\/[^/]+\/promote/)) {
      return new Response(
        JSON.stringify({
          status: "promoted",
          draft_id: "draft-alpha",
          promoted: true,
          promotion_pending: false,
          already_promoted: false,
          dry_run: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.match(/\/flow-b\/pending-approval-drafts\/[^/]+\/image/)) {
      return new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "Content-Type": "image/png" },
      });
    }
    if (url.match(/\/flow-b\/pending-approval-drafts\/[^/?]+$/) && method === "GET") {
      return new Response(JSON.stringify(detail), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/flow-b/pending-approval-drafts")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          drafts,
          observed_at_utc: "2026-07-19T20:00:00Z",
          filter_status: null,
          count: drafts.length,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.endsWith("/editorial/content-backlog/reorder")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          items,
          observed_at_utc: "2026-07-21T12:00:00Z",
          count: items.length,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("/editorial/content-backlog") && method === "POST") {
      const body = JSON.parse(String(init?.body ?? "{}"));
      const created = sampleItem({
        item_id: "item-new",
        topic: body.topic,
        audience: body.audience,
        objective: body.objective,
        queue_rank: items.length,
      });
      items = [...items, created];
      return new Response(JSON.stringify(created), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.match(/\/editorial\/content-backlog\/[^/?]+/) && method === "PUT") {
      const body = JSON.parse(String(init?.body ?? "{}"));
      items = items.map((row) =>
        row.item_id === "item-1"
          ? { ...row, ...body, row_version: row.row_version + 1 }
          : row,
      );
      return new Response(JSON.stringify(items.find((r) => r.item_id === "item-1")), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/editorial/content-backlog")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          items,
          observed_at_utc: "2026-07-21T12:00:00Z",
          count: items.length,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ detail: "not found" }), { status: 404 });
  });

  return new SupervisionApiClient(auth, fetchImpl as typeof fetch);
}

describe("US-112 Drafts IA and Backlog first-class work areas", () => {
  it("reaches Drafts IA and Backlog from primary nav without Tools or modal roots", async () => {
    const user = userEvent.setup();
    render(<App client={createClient()} initialWorkArea="calendario" />);

    await user.click(screen.getByTestId("nav-drafts-ia"));
    expect(await screen.findByTestId("work-area-drafts-ia")).toBeInTheDocument();
    expect(screen.queryByTestId("flow-b-drafts-modal")).not.toBeInTheDocument();
    expect(screen.queryByTestId("tools-menu-panel")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("nav-backlog"));
    expect(await screen.findByTestId("work-area-backlog")).toBeInTheDocument();
    expect(screen.queryByTestId("content-backlog-modal")).not.toBeInTheDocument();
  });

  it("shows Drafts IA list fields, human-gate copy, and approve/promote actions", async () => {
    const user = userEvent.setup();
    render(<App client={createClient()} initialWorkArea="calendario" />);
    await user.click(screen.getByTestId("nav-drafts-ia"));
    const area = await screen.findByTestId("work-area-drafts-ia");

    expect(within(area).getByTestId("flow-b-drafts-scope-note")).toHaveTextContent(
      /Revisa, aprueba y promueve borradores de Flow B/i,
    );
    expect(within(area).getByTestId("flow-b-drafts-scope-note")).toHaveTextContent(
      /Promover no publica el blog ni LinkedIn/i,
    );
    expect(within(area).getByTestId("flow-b-drafts-scope-note")).not.toHaveTextContent(
      /Publicada en LinkedIn/i,
    );

    await waitFor(() => {
      expect(within(area).getByTestId("flow-b-draft-item-draft-alpha")).toBeInTheDocument();
    });
    expect(within(area).getByTestId("drafts-ia-image-draft-alpha")).toHaveTextContent(
      /Image present/i,
    );
    expect(within(area).getByTestId("drafts-ia-gap-draft-alpha")).toHaveTextContent(
      /Gap 2026-W30/i,
    );
    expect(within(area).getByTestId("drafts-ia-next-draft-alpha")).toHaveTextContent(
      /Aprobar o rechazar/i,
    );

    await waitFor(() => {
      expect(within(area).getByTestId("flow-b-drafts-title")).toHaveTextContent(
        /Authority framing/i,
      );
    });
    expect(within(area).getByTestId("flow-b-drafts-approve")).toBeInTheDocument();
    expect(within(area).getByTestId("drafts-ia-open-calendar")).toBeInTheDocument();
    expect(within(area).getByTestId("flow-b-drafts-actions")).toHaveClass(
      "drafts-ia-primary-actions",
    );
  });

  it("shows purposeful Drafts IA empty state with next safe step", async () => {
    const user = userEvent.setup();
    render(
      <App client={createClient({ drafts: [] })} initialWorkArea="calendario" />,
    );
    await user.click(screen.getByTestId("nav-drafts-ia"));
    const area = await screen.findByTestId("work-area-drafts-ia");
    await waitFor(() => {
      expect(within(area).getByTestId("flow-b-drafts-empty")).toBeInTheDocument();
    });
    expect(within(area).getByTestId("flow-b-drafts-empty")).toHaveTextContent(
      /No hay borradores pendientes.*Revisa Sistema/i,
    );
    expect(within(area).getByTestId("drafts-ia-open-sistema")).toBeInTheDocument();
  });

  it("summarizes the queue and filters drafts by operator next step", async () => {
    const user = userEvent.setup();
    const drafts = [
      DRAFT_SUMMARY,
      { ...DRAFT_SUMMARY, draft_id: "draft-approved", status: "approved" },
      { ...DRAFT_SUMMARY, draft_id: "draft-rejected", status: "rejected" },
    ];
    render(<App client={createClient({ drafts })} initialWorkArea="calendario" />);
    await user.click(screen.getByTestId("nav-drafts-ia"));
    const area = await screen.findByTestId("work-area-drafts-ia");

    await waitFor(() => {
      expect(within(area).getByTestId("drafts-ia-count-all")).toHaveTextContent("3");
    });
    expect(within(area).getByTestId("drafts-ia-count-pending")).toHaveTextContent("1");
    expect(within(area).getByTestId("drafts-ia-count-approved")).toHaveTextContent("1");
    await user.selectOptions(within(area).getByTestId("drafts-ia-status-filter"), "approved");
    expect(within(area).getByTestId("flow-b-draft-item-draft-approved")).toBeInTheDocument();
    expect(within(area).queryByTestId("flow-b-draft-item-draft-alpha")).not.toBeInTheDocument();
  });

  it("shows Backlog planning fields, filters, and create/update path", async () => {
    const user = userEvent.setup();
    render(<App client={createClient()} initialWorkArea="calendario" />);
    await user.click(screen.getByTestId("nav-backlog"));
    const area = await screen.findByTestId("work-area-backlog");

    await waitFor(() => {
      expect(within(area).getByTestId("content-backlog-item-item-1")).toBeInTheDocument();
    });
    expect(within(area).getByTestId("content-backlog-item-item-1")).toHaveTextContent(
      /Domain-first/i,
    );
    expect(within(area).getByTestId("content-backlog-item-item-1")).toHaveTextContent(
      /orden 0/i,
    );
    expect(within(area).getByTestId("backlog-filters")).toBeInTheDocument();

    await user.selectOptions(within(area).getByTestId("backlog-filter-status"), "done");
    expect(within(area).getByTestId("backlog-filter-empty")).toBeInTheDocument();
    await user.click(within(area).getByTestId("backlog-filter-clear"));

    await user.click(within(area).getByTestId("content-backlog-item-item-1"));
    expect(await within(area).findByTestId("content-backlog-form")).toBeInTheDocument();
    expect(within(area).getByTestId("content-backlog-save")).toBeInTheDocument();
    expect(within(area).getByTestId("backlog-detail-open-calendar")).toBeInTheDocument();
    expect(within(area).getByTestId("content-backlog-save").closest(".backlog-primary-actions"))
      .not.toBeNull();
  });

  it("shows Reserva inventory counts alongside planning filters", async () => {
    const user = userEvent.setup();
    render(<App client={createClient()} initialWorkArea="calendario" />);
    await user.click(screen.getByTestId("nav-backlog"));
    const area = await screen.findByTestId("work-area-backlog");
    await waitFor(() => {
      expect(within(area).getByTestId("backlog-count-total")).toHaveTextContent("1");
    });
    expect(within(area).getByTestId("backlog-count-high")).toHaveTextContent("1");
    expect(within(area).getByTestId("backlog-count-filtered")).toHaveTextContent("1");
    expect(within(area).getByTestId("content-backlog-optional-note")).toHaveTextContent(
      /solo organiza intención editorial/i,
    );
  });

  it("shows purposeful Backlog empty state", async () => {
    const user = userEvent.setup();
    render(
      <App
        client={createClient({ backlogItems: [] })}
        initialWorkArea="calendario"
      />,
    );
    await user.click(screen.getByTestId("nav-backlog"));
    const area = await screen.findByTestId("work-area-backlog");
    await waitFor(() => {
      expect(within(area).getByTestId("content-backlog-empty")).toBeInTheDocument();
    });
    expect(within(area).getByTestId("content-backlog-empty")).toHaveTextContent(
      /No bloquea Flow B/i,
    );
    expect(within(area).getByTestId("backlog-empty-create")).toBeInTheDocument();
  });

  it("preserves prior BL-038 surfaces after Drafts/Backlog depth", async () => {
    const user = userEvent.setup();
    render(<App client={createClient()} initialWorkArea="inicio" />);
    expect(screen.getByTestId("work-area-inicio")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-articulos"));
    expect(screen.getByTestId("work-area-articulos")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-sistema"));
    expect(await screen.findByTestId("linkedin-health-panel")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-calendario"));
    expect(screen.getByTestId("view-week")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-drafts-ia"));
    expect(await screen.findByTestId("work-area-drafts-ia")).toBeInTheDocument();
  });
});
