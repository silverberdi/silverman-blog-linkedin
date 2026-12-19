# Change: Repair Blocked LinkedIn Campaign Schedule From Authority Manager (US-115)

## Why

Authority Manager can now explain sequence/cadence blockers, but the operator still has to manually open individual variants and guess a safe sequence of reschedules. A campaign with old deferred or cadence-replanned pending variants can remain practically unusable even though the correct operational intent is clear: keep already-published LinkedIn posts, reorganize the remaining pending publications according to the approved strategy, and make the campaign sendable again.

US-115 adds an operator-controlled **Reparar programación** action for a single article/campaign. It turns blocker diagnosis into a safe campaign-level repair workflow.

## What Changes

- Add a worker endpoint for campaign-level LinkedIn schedule repair with preview (`dry_run=true`) and apply (`dry_run=false`).
- The repair plan analyzes one Flow A campaign, keeps `published` variants unchanged, refuses to mutate `failed` variants, skips/carries cancelled variants, and replans eligible `pending` / `queued` variants in canonical audience sequence.
- Repair scheduling uses the existing cadence/density/window feasibility engine instead of inventing a second strategy.
- A real repair updates `scheduled_at_utc` and, for queued variants, `publish_after_utc`; it resets pending operator-supervision exclusions that were only caused by old defer/replan actions so automatic publish can proceed when due.
- Add Authority Manager UX from Event details: preview the repair plan, explain blockers and proposed moves in Spanish, then apply with explicit confirmation.
- Add tests for backend contract and frontend usability/action flow.

## Out of Scope

- No LinkedIn API publish call.
- No bypass of publish-time sequence/cadence guards.
- No mutation of already-published evidence or LinkedIn URNs.
- No automatic recovery of `failed` publications; failed variants keep using the existing failed-publication recovery path.
- No scraping, no LinkedIn read-permission dependency, no public worker exposure, no n8n Execute Command.
- No rename of `campaign_id` or stored variant IDs.

## Evidence

- `openspec validate repair-blocked-linkedin-campaign-schedule-us-115 --strict`
- Focused backend pytest for campaign repair.
- Focused frontend Vitest for repair preview/apply UX.
- Production build and deploy verification when implemented.
