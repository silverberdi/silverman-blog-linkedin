# Design

## Context

The existing X implementation loads `SILVERMAN_X_PUBLICATION_ENABLED` from the worker environment and checks it in the publication flow. The worker already has a Postgres-backed operator-settings pattern for Flow B, authenticated HTTP routes, and an Authority Manager system surface. The change must preserve the HTTP-only orchestration boundary and must not make Buffer the scheduling source of truth.

## Goals / Non-Goals

**Goals:**

- Add a small Postgres-backed singleton control record with optimistic concurrency metadata.
- Centralize effective-state resolution so due-post and publish-now paths cannot bypass the gate.
- Provide secret-safe authenticated GET/PUT routes and a UI control with confirmation.
- Keep the environment flag as the bootstrap fallback for existing deployments and make disabled state explicit in health.

**Non-Goals:**

- No new scheduler, background worker, or Buffer queue management.
- No mutation of LinkedIn enablement or reuse of its configuration flag.
- No public exposure of the worker API; the existing auth and separated-UI proxy boundary remains.

## Decisions

1. **Use a dedicated Postgres singleton, following Flow B operator settings.**
   A row keyed by `x_publication_control` stores `enabled`, `updated_at`, `updated_by`, `reason`, and `row_version`. This survives container restarts and is visible to every worker process. An in-memory flag was rejected because it would diverge across workers; an environment-only switch was rejected because it requires SSH/redeploy during an incident.

2. **Resolve persisted state first, environment second.**
   If a row exists, it is authoritative. If it does not exist, the existing environment flag is used as the bootstrap value, but an absent/invalid value resolves to disabled. This preserves current configured behavior while making the first explicit operator change durable.

3. **Guard immediately before provider invocation.**
   The existing `publish_x_due_posts` flow will resolve the control for each operation and pass it into the final single-post send path. The final send path rechecks the control immediately before Buffer, so a concurrent disable closes the race between target selection and the external request. Dry-run and non-send mutations do not invoke this guard as a provider call.

4. **Expose narrow authenticated routes.**
   Add `GET /x/publication-control` and `PUT /x/publication-control` behind the existing worker API-key dependency. PUT accepts `enabled`, `confirmation` (required only for enabling), `reason`, and an expected `row_version`; stale writes return a structured conflict. Responses never include API keys or channel identifiers.

5. **Treat intentional pause separately from misconfiguration.**
   X Health will include `control_enabled`, `control_source`, and `x_publication_disabled` as an intentional blocker when disabled. The UI will render a pause state and enable confirmation separately from Buffer credential errors, rather than calling the provider “ready.”

6. **Use the existing separated UI HTTP client and System work area.**
   The toggle will be added alongside X Health, with explicit Spanish operator copy, an enable confirmation dialog, disabled-state refresh, and no automatic publish side effect. No new public worker hostname or direct database access is introduced.

## Risks / Trade-offs

- **[Risk] A stale browser could overwrite a newer operator decision.** → Require `row_version` on updates and return a conflict that forces refresh.
- **[Risk] A process may have selected a target before disable.** → Re-read the control immediately before the Buffer request and fail closed.
- **[Risk] Existing deployments lack the new table.** → Make startup/store initialization idempotent and deploy the schema-compatible code through the existing GitHub Actions path before exposing the UI control.
- **[Risk] Operators interpret disabled as provider failure.** → Include explicit `paused_by_operator`/`x_publication_disabled` state in health, UI, and logs.

## Migration Plan

1. Deploy code that creates/uses the singleton settings table idempotently and retains the environment fallback.
2. Verify `GET /x/publication-control` and `/x/health` on production; no existing X drafts are mutated.
3. Keep the persisted control disabled during the Buffer quota incident; later enable only through the confirmed UI action.
4. Roll back by deploying the previous application version. The new table is additive and harmless; the environment flag remains the legacy behavior for that version.
