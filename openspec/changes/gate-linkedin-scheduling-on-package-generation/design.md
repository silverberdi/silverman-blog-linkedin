# Design

## Context

The existing worker already exposes `POST /generate-linkedin-package`, while `schedule_article` currently accepts a LinkedIn timestamp before proving that variants exist. The console's article calendar action can therefore expose a date control that cannot create a real LinkedIn schedule.

## Goals / Non-Goals

**Goals:**

- Make package generation the explicit prerequisite for LinkedIn scheduling.
- Reuse the existing package endpoint and typed client boundary.
- Keep the operator in the same article/calendar flow and refresh data after generation.

**Non-Goals:**

- No automatic LinkedIn publication.
- No changes to Blog publication ordering or X behavior.
- No new persistence model or second package-generation pipeline.

## Decisions

- The worker is the final guard: `schedule_article` returns `linkedin_package_required` when no pending/queued/scheduled variants exist, before mutating Blog or LinkedIn schedule metadata.
- The UI derives action availability from the campaign projection and opens the existing package-generation request when variants are absent.
- Generation uses the existing `POST /generate-linkedin-package` contract and refreshes `GET /flow-a/campaign-index` plus schedule visibility after success.
- The modal presents one primary action at a time: generate first, then choose LinkedIn date/time.

## Risks / Trade-offs

- [Risk] Generation may be slow or provider-dependent. → Show a busy state, preserve the article context, and surface the worker's actionable error without enabling scheduling.
- [Risk] A concurrent operator may generate variants while the modal is open. → Refresh before scheduling and rely on the worker guard/idempotency semantics.

## Migration Plan

1. Add worker guard and focused tests.
2. Add typed client/UI action and modal state transitions.
3. Run backend/frontend tests and deploy through GitHub Actions.
4. Verify a no-package article offers generation and a generated article offers scheduling.
