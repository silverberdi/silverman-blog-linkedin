# Change: Redesign Authority Manager for Clear Responsive Operations (US-114)

## Why

The Authority Manager console is functionally capable, but the operator still has to work too hard to understand what happened, why it matters, and what to do next. US-114 applies a frontend-only operational UX redesign so the console behaves like a modern dark operational product across laptop and mobile.

## What Changes

- Add shared operational UX primitives for structured messages and status badges.
- Improve Inicio as a command center with top priority, quick actions, freshness, and operational counts.
- Improve Artículos with summary metrics, badges, decision-oriented detail copy, and clearer diagnostics separation.
- Redesign the US-113 Markdown upload/process-now flow with a clear stepper, structured guidance, result timeline, and actionable error messages.
- Add failed LinkedIn publication recovery assistance in Calendar/Event details: show the exact attempted draft, public blog URL, failure evidence, manual absence/remediation confirmation, a proposed recovery schedule, and a safe re-queue action using the existing `/queue-linkedin-publication` recovery contract. The operator can accept the proposed schedule or choose a different date/time. This explicitly rejects scraping and does not depend on unavailable `r_member_social`.
- Add Vitest coverage for the US-114 UX contract.

## Out of Scope

- No new publication pipeline, browser-owned scheduler, scraping, or LinkedIn read-permission dependency.
- No Flow A / Flow B rule changes.
- No direct LinkedIn API publish path.
- No n8n Execute Command.
- No public worker API exposure.
- No new ingest pipeline.

## Evidence

- `npm run build`
- `npm test`
- `openspec validate --specs --strict`
