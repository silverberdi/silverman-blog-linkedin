# Proposal

## Why

X/Buffer publication currently depends on the process-level `SILVERMAN_X_PUBLICATION_ENABLED` setting, which is cumbersome to change during an operational incident and does not give the operator a visible, auditable control. After the Buffer quota was exhausted, we need a deliberate way to stop all external X sends without deleting drafts, schedules, or campaign metadata, and to re-enable them only after the provider is safe to use again.

## What Changes

- Add an operator-controlled X publication switch with explicit `enabled` / `disabled` state.
- Persist the switch in the worker's existing operational database, with the current environment setting used only as the initial/default configuration.
- Make every real X/Buffer publish path check the switch immediately before any provider request; disabled publication fails closed with a structured reason and makes zero Buffer calls.
- Expose authenticated read/update HTTP endpoints for the switch, including who/when changed it and the reason when supplied.
- Show the switch state and blocked reason in X Health and the Authority Manager system surface, with an explicit confirmation for enabling sends.
- Keep draft generation, editing, rescheduling, cancellation, dry-runs, and metadata inspection available while sending is disabled.
- Preserve existing provider, schedule, idempotency, retry, and publication-state rules; this is a send gate, not a replacement scheduler.

## Goals and Non-goals

### Goals

- Give the operator a reversible kill switch that can be used without SSH or a redeploy.
- Prevent accidental Buffer requests while disabled, including manual “publish now” and due-post processing.
- Make the disabled state honest and visible in health and operator UI.
- Address the operational safety gap discovered while validating US-117 (BL-040 / US-117 follow-up).

### Non-goals

- This does not change Buffer quotas, retry policy, post copy, scheduling cadence, or the X provider.
- This does not delete or unschedule existing X drafts.
- This does not add independent/non-blog X micro-posts or analytics.
- This does not change LinkedIn publication enablement or introduce n8n Execute Command.

## Capabilities

### New Capabilities

- `x-publication-control`: Operator-visible, persisted enable/disable control that gates all real X provider sends while preserving non-send management operations.

### Modified Capabilities

- None. The existing US-117 implementation remains the publication channel; this change adds an operational control boundary around its send paths.

## Impact

- Worker: new persisted control state, authenticated read/update endpoints, publish-path guard, structured health output, and tests.
- Authority Manager: X Health/system control with confirmation, disabled-state messaging, and refresh behavior.
- Database/migrations: one small operational setting record with audit metadata.
- Deployment: schema migration and configuration documentation; no manual production toggle is required for normal operation.
- Related planning: US-117 / BL-040 operational follow-up. No existing story is marked complete by this proposal alone.
