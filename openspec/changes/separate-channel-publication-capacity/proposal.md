# Proposal

## Why

The shared local-day density evaluator currently counts Blog and LinkedIn items together, so a Blog publication can consume LinkedIn capacity and vice versa. This contradicts the existing product intent in US-040K/BL-021 and makes valid editorial schedules fail with an ambiguous “day full” result; X is separately controlled and must not be folded into this calculation.

## What Changes

- Make capacity evaluation channel-aware instead of using one shared Blog+LinkedIn bucket.
- Keep the existing Blog rule in the Blog scheduler (interim maximum one Flow A Blog item per UTC day).
- Keep the existing LinkedIn rule in LinkedIn scheduling and supervision (maximum two LinkedIn density members per operator-local day, counting only LinkedIn `pending`, `queued`, and `published` items).
- Ensure Flow B gap/spill and LinkedIn reschedule paths use LinkedIn-only occupancy.
- Ensure Blog schedule-update paths use Blog-only occupancy.
- Keep X outside both calculations; its persisted enablement and Buffer/provider controls remain authoritative.
- Return channel-specific capacity errors and render channel-specific explanations in the operator console.
- Add regression tests proving that activity in one channel never blocks another channel.

## Capabilities

### New Capabilities

None. The repository already has the required channel-specific behavior in its canonical specs; this change brings the implementation back into conformance.

### Modified Capabilities

None at the spec level. `linkedin-distribution-scheduling-model`, `editorial-calendar-orchestration`, and `x-publication-control` already define separate channel responsibilities. This is therefore declared `skip_specs: true` and is an implementation/test correction, not a policy rewrite.

## Impact

- Worker: `local_day_density.py` and all callers that currently use the shared evaluator, including LinkedIn supervision/scheduling, Flow B spill, and editorial-calendar Blog schedule updates.
- Authority Manager: capacity/error mapping where a generic density error is currently shown.
- Tests: density, LinkedIn scheduling/supervision, Flow B spill, and Blog schedule-update coverage.
- Deployment: normal Docker production deployment through GitHub Actions; no n8n activation, cron change, data migration, or X enablement.
- Related planning: BL-021 / US-040K density behavior and existing Blog scheduling rules. The separate 72-hour same-campaign LinkedIn cadence remains unchanged and is explicitly outside this fix.
