/** Local-only visual QA transport. Never used outside Vite development mode. */

const json = (payload: unknown): Response =>
  new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const scheduleItems = [
  {
    item_id: "qa-linkedin-1",
    channel: "linkedin",
    campaign_id: "qa-article",
    variant_id: "technical-architect",
    title: "Bounded Contexts Are Not Folders",
    scheduled_at_utc: "2026-12-21T15:00:00Z",
    publication_state: "scheduled",
    source_state: "scheduled",
    blocked: false,
    critical: false,
    linkedin_api_published: false,
    schedule_editable: true,
  },
  {
    item_id: "qa-x-1",
    channel: "x",
    campaign_id: "qa-article",
    variant_id: "angle-01-principle",
    title: "Bounded Contexts Are Not Folders",
    scheduled_at_utc: "2026-12-22T16:00:00Z",
    publication_state: "queued",
    source_state: "queued",
    blocked: false,
    critical: false,
    schedule_editable: true,
  },
  {
    item_id: "qa-blog-1",
    channel: "blog",
    campaign_id: "qa-article",
    title: "Bounded Contexts Are Not Folders",
    scheduled_at_utc: "2026-12-20T14:00:00Z",
    publication_state: "completed",
    source_state: "completed",
    blocked: false,
    critical: false,
    schedule_editable: false,
  },
];

const visualQaEmpty = import.meta.env.VITE_VISUAL_QA_EMPTY === "true";

export function visualQaFetch(input: RequestInfo | URL): Promise<Response> {
  const url = String(input);
  if (url.includes("pending-supervision")) {
    return Promise.resolve(
      json({
        status: "ok",
        observed_at_utc: "2026-12-20T12:00:00Z",
        read_only: false,
        linkedin_publication_enabled: true,
        variants: [],
        issues: [],
        integration_failures: [],
      }),
    );
  }
  if (url.includes("schedule-visibility")) {
    return Promise.resolve(
      json({
        status: "ok",
        observed_at_utc: "2026-12-20T12:00:00Z",
        read_only: false,
        year: 2026,
        month: 12,
        from_utc: "2026-12-01T00:00:00Z",
        to_utc: "2026-12-31T23:59:59Z",
        linkedin_publication_enabled: true,
        items: visualQaEmpty ? [] : scheduleItems,
        issues: [],
      }),
    );
  }
  if (url.includes("calendar-gaps")) {
    return Promise.resolve(json({ status: "ok", gaps: [] }));
  }
  if (url.includes("pending-approval-drafts") || url.includes("content-backlog")) {
    return Promise.resolve(json({ status: "ok", drafts: [], items: [] }));
  }
  if (url.includes("gap-operator-settings")) {
    return Promise.resolve(json({ status: "ok", settings: {} }));
  }
  return Promise.resolve(json({ status: "ok" }));
}
