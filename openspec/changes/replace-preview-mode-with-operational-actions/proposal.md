# Proposal

## Why

The Authority Manager still exposes a legacy global “Vista previa” mode that makes the new Articles workflow look actionable while preventing real mutations. This creates a dangerous mismatch: the operator cannot tell whether a package was generated, a schedule was persisted, or a publication was actually sent. The console needs an operational model whose normal path is real, explicit, and evidence-backed.

This addresses the open operator-control intent in BL-032 / US-083–US-086 and the administration goals in BL-038, while correcting the current divergence between the accepted dry-run-first console contract and the requested article-management model.

## What Changes

- **BREAKING** Replace the global user-facing preview/commit switch with capability-based operational actions.
- Make the backend authoritative for `can_generate_package`, `can_schedule`, `can_reschedule`, `can_edit`, and `can_publish`.
- Separate the three user actions: `Generar paquete`, `Programar`, and `Publicar ahora`.
- Make package generation persist only package metadata; it MUST NOT publish or schedule by itself.
- Make scheduling persist the requested anchor and calculated LinkedIn variant dates, then return the persisted result.
- Make `Publicar ahora` the only action that can call the LinkedIn publication path, with an explicit confirmation immediately before sending.
- Remove `dry_run` from normal user-facing article and schedule flows. It may remain an internal test/diagnostic parameter, but it MUST NOT disable or replace the operational UI path.
- Prevent disabled or unauthorized controls from opening mutation dialogs, including forced or stale client interactions.
- Return explicit blocked reasons when authentication, capability, package, campaign state, or provider readiness prevents an action.
- Refresh the Articles table, calendar, and status indicators from the authoritative backend response after every successful mutation.
- Verify every package and schedule mutation with a campaign-scoped read-after-write before reporting success; a response for another campaign, a missing package, or a divergent schedule MUST be treated as failure.
- Keep the selected campaign identity attached through the refresh so a virtualized table row cannot apply a mutation to a different article.
- Preserve the existing HTTP-only n8n topology and LinkedIn publication guards.

## Capabilities

### New Capabilities

- `operator-action-capabilities`: exposes authoritative action availability and plain-language blocked reasons for each article/channel action.

### Modified Capabilities

- `linkedin-variant-supervision-console`: replace the global dry-run-first interaction contract with capability-gated operational actions and explicit publication confirmation.
- `linkedin-distribution-scheduling-model`: allow the article scheduling path to persist and report schedules for campaigns with eligible pending/queued variants, including incomplete campaigns, without treating scheduling as publication.

## Impact

- Frontend: `frontend/linkedin-variant-supervision-console` action availability, Article schedule/package modals, header status, toasts, and refresh behavior.
- Worker: article scheduling/package endpoints, capability/status projection, stable error responses, and mutation authorization boundaries.
- Tests: frontend capability and confirmation tests plus worker scheduling/package/auth regression tests.
- Deployment: production UI and worker remain deployed through GitHub Actions; no manual SSH deployment and no n8n Execute Command.
- Existing dry-run tests and machine-facing diagnostic callers remain supported internally, but the normal operator workflow no longer depends on them.

