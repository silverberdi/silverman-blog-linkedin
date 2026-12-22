# Design

## Context

The separated React console already authenticates through the worker and exposes article, package, scheduling, and LinkedIn supervision routes. Its current UI still carries the older dry-run-first control model: the header reports “Vista previa”, mutation controls can be disabled while the user can still reach stale dialogs, and article scheduling is not represented as a single capability-backed operation. The worker remains the system of record and n8n must continue to use HTTP only.

## Goals / Non-Goals

**Goals:**

- Make worker-reported capabilities the sole source for enabling article actions.
- Make normal package generation and scheduling real, durable operations.
- Keep publication as a separate, explicitly confirmed action with existing LinkedIn guards.
- Return enough persisted state for one refresh to reconcile table, calendar, and badges.
- Preserve machine-facing dry-run diagnostics without exposing them as the normal operator mode.

**Non-Goals:**

- Changing LinkedIn cadence, audience strategy, or publication guard rules.
- Publishing through the browser, n8n Execute Command, or SSH.
- Adding X publication behavior or analytics.
- Replacing Google authentication, environment pairing, or the existing worker API-key path for n8n.
- Migrating calendar storage or introducing a second schedule source of truth.

## Decisions

### 1. Capabilities are projected by the worker

Add an `capabilities` object to the existing authenticated article/campaign projections and mutation responses rather than creating a parallel UI-only permission model. The object contains booleans and stable reason codes for package generation, scheduling, rescheduling, editing, and publish-now. This keeps the backend authoritative and lets the UI render disabled controls without guessing from lifecycle strings.

Alternative considered: infer availability in React from `state` and status badges. Rejected because it already produced the current mismatch between visible actions and real mutation permissions.

### 2. Keep existing HTTP mutation boundaries

Reuse the existing package-generation, article-schedule, defer/reschedule, edit, cancel, and publish-now routes. Extend their response contracts and eligibility checks only where required by the new capability model. Do not add an n8n orchestration endpoint or a browser-side publication path.

Alternative considered: create a single “article action” endpoint. Rejected because it would hide distinct safety boundaries and make publication too easy to confuse with scheduling.

### 3. Remove the global user-facing mode, retain internal diagnostics

The UI will not expose a global preview/commit switch. A normal schedule or package confirmation calls the real mutation route. Existing `dry_run` fields remain accepted only for automated tests, internal diagnostics, and legacy machine callers; the UI client will not send them for normal article actions. Publication confirmation remains explicit because it has an external LinkedIn side effect.

Alternative considered: keep the switch but default it to real. Rejected because it preserves the conceptual ambiguity that caused the operator to believe a change might have been saved when it was not.

### 4. Separate package, schedule, and publish state machines

`Generar paquete` persists package metadata and never schedules or publishes. `Programar` requires a package and eligible pending/queued/scheduled variants, writes the anchor and calculated schedules, and never publishes. `Publicar ahora` is the only UI action allowed to invoke the LinkedIn publication path and must require explicit confirmation. Each response returns the resulting article/channel state and capabilities.

### 5. Reconcile from the mutation response, then refresh

After a successful mutation, the UI applies the returned persisted result immediately and performs one authoritative refresh of article/calendar projections. On failure, it retains the prior displayed state and shows the stable reason. This avoids optimistic green badges and prevents the calendar from becoming a second, stale source of truth.

The response and refreshed projection MUST be checked against the requested `campaign_id`. Package generation MUST prove `linkedin_package_ready` after refresh. Scheduling MUST prove the requested anchor and campaign identity through the article projection and calendar projection before showing success. If any read-after-write check diverges, the UI reports a persistence mismatch and does not close the action as successful.

### 7. Campaign identity is explicit across virtualized rows

Every mutation callback captures the campaign ID in a stable row action closure and validates the same ID in the returned payload. The UI MUST NOT derive the target from row position, current selection, or a later virtualized-grid render. A schedule response whose `campaign_id` differs from the requested ID is rejected as `campaign_identity_mismatch`.

### 6. Handle incomplete campaigns additively

The scheduling service may reschedule only eligible pending/queued/scheduled variants in `flow_a_complete` or `distribution_scheduled` campaigns. Published variants and evidence remain untouched. Fully published campaigns remain blocked. No lifecycle transition beyond the existing valid state machine is introduced.

## Risks / Trade-offs

- [Risk] Removing the global preview switch can surprise users accustomed to validation-first mutations → [Mitigation] show an action-specific confirmation and an explicit “se guardará”/“se enviará a LinkedIn” message immediately before each mutation.
- [Risk] Existing tests and legacy callers depend on `dry_run` → [Mitigation] retain the parameter at the worker boundary and cover it as an internal non-mutating path; remove it only from normal UI calls.
- [Risk] Capability projection can become stale during a session → [Mitigation] refresh after every mutation and on auth/capability changes; never enable actions from stale local status alone.
- [Risk] A partial campaign may have published and pending variants mixed together → [Mitigation] schedule only eligible variants and preserve published evidence; add regression fixtures for 0/1/2/3 published variants.
- [Risk] UI and worker deploys can be out of sync → [Mitigation] deploy both through the existing GitHub Actions workflow, verify health and API contracts, and roll back the commit if the capability contract fails smoke tests.
- [Risk] A successful HTTP response can still be followed by stale or cross-campaign projections → [Mitigation] enforce campaign-scoped read-after-write checks and fail closed on identity or persisted-state divergence.

## Migration Plan

1. Add worker capability projection and response contracts behind tests.
2. Update the separated UI to consume capabilities and remove the global preview control from normal article actions.
3. Add worker/frontend regression tests for real package, schedule, reschedule, and publish boundaries.
4. Deploy `main` through GitHub Actions and verify the production health endpoint plus authenticated capability reads.
5. Validate one package generation and one schedule save in production without confirming a LinkedIn publication.
6. If smoke validation fails, revert the deployment commit through GitHub and leave existing dry-run-compatible behavior intact.

