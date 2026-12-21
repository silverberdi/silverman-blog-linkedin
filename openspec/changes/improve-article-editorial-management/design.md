# Design

## Context

The current console already reads Flow A campaign summaries and calendar/schedule visibility through the authenticated worker, but its article table is a projection of technical metadata. Existing calendar persistence and LinkedIn scheduling remain the sources of truth. See `proposal.md` and `specs/article-editorial-management/spec.md` for the required operator behavior.

## Goals / Non-Goals

**Goals:**

- Add a small authenticated worker API boundary for article content and editorial mutations.
- Reuse existing campaign files, calendar database, lifecycle checks, cadence/sequence guards, and publication evidence.
- Keep destructive operations explicit, idempotent, auditable, and concurrency-safe.
- Return a single article projection that gives the UI content identity, Flow A/B origin, creation date, and independent channel statuses.
- Make scheduling atomic across the Blog calendar item and LinkedIn distribution schedule while enforcing Blog-before-LinkedIn.

**Non-Goals:**

- Do not change n8n orchestration, LinkedIn API enablement, cadence policy, or X/Buffer activation.
- Do not make the browser or an exported JSON file the source of truth.
- Do not expose secrets, arbitrary filesystem paths, raw campaign JSON, or provider payloads.

## Decisions

### 1. Add article-scoped HTTP operations, not browser-owned file access

Add authenticated worker operations for article detail/content, content update, deletion, and combined publication scheduling. Resolve articles by stable campaign/article ID and validate paths against the configured editorial base. This preserves ADR-0001 and makes the same behavior available to the console and future clients.

Alternative rejected: letting the React app read or write mounted Markdown directly. That would bypass authorization, validation, auditability, and concurrency checks.

### 2. Use one normalized article projection for the grid and detail modals

Extend the existing campaign index response (or add a versioned article administration response) with `created_at`, `flow_type`, source content reference, and a `channel_status` object. Derive Blog and LinkedIn states from authoritative lifecycle/calendar/publication evidence; set X to `not_operational` rather than inventing a pending or failed state.

Alternative rejected: asking the UI to join campaign, calendar, and publication endpoints per row. That recreates the current slowness and can display inconsistent status snapshots.

### 3. Treat content edits as versioned source mutations

The edit endpoint receives an expected content/version fingerprint, validates Markdown using the existing article rules, writes atomically, and records an audit event. It does not silently regenerate derivatives or publish. A subsequent explicit schedule/process action remains responsible for downstream work.

Alternative rejected: editing generated LinkedIn derivatives from the article editor; those are separate artifacts and are not the article's canonical content.

### 4. Delete through a guarded lifecycle operation

Deletion requires an explicit confirmation token from the UI and an idempotency key. The worker marks pending calendar/distribution work non-executable or cancels it according to existing lifecycle rules, then removes the article from the administration projection. Published evidence is retained as audit/history rather than being falsely rewritten.

Alternative rejected: direct filesystem deletion from the UI, which could leave runnable schedule metadata behind.

### 5. Schedule Blog and LinkedIn as one validated command

The modal submits both optional channel times together. The worker validates future times, Blog-before-LinkedIn ordering, existing cadence/sequence constraints, and optimistic versions before committing the calendar and campaign schedule. Values are stored in UTC and returned localized by the UI. If either side fails validation, neither side is written.

Alternative rejected: two independent save buttons, which would permit a LinkedIn schedule without a valid Blog prerequisite.

### 6. Keep channel status visual but accessible

Use compact status icons/dots with the four semantic colors, backed by text labels and `aria-label` values. The table removes `Canal`, uses article creation date, and shows `Flujo`. Technical IDs remain available only in detail/diagnostics.

## Risks / Trade-offs

- [Risk] Existing historical campaigns may lack creation or flow metadata → Mitigation: use explicit `unclassified`/`unknown` labels and never infer from channel.
- [Risk] Deleting a live article can conflict with public-blog history → Mitigation: guard published records, retain audit evidence, and only cancel not-yet-executable work.
- [Risk] Calendar and campaign stores can change concurrently → Mitigation: require both expected versions and perform a transactional/compensating atomic command with no partial response.
- [Risk] The current UI bundle may cache the old grid → Mitigation: deploy through the existing GitHub Actions path and verify the live asset plus an operator walkthrough.

## Migration Plan

1. Add worker contracts and tests behind the existing authenticated private hop.
2. Extend the article projection and implement the modal/editor actions without removing existing read paths until the new UI is verified.
3. Deploy via push to `main` / GitHub Actions; do not perform manual production deployment.
4. Verify preview, edit, delete cancellation, schedule ordering, status colors, Flow column, and X gray state against production evidence.
5. Roll back by reverting the release commit if the new endpoints or UI fail; existing read-only calendar/article views remain the fallback.
