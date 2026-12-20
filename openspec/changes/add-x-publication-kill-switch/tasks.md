# Tasks

## 1. Persisted control and worker contract

- [x] 1.1 Add the Postgres-backed singleton X publication control store, idempotent table initialization, environment fallback, row-version concurrency, and secret-safe serialization; verify store unit tests cover missing-row, disabled, enabled, and stale-write cases.
- [x] 1.2 Add authenticated `GET /x/publication-control` and `PUT /x/publication-control` routes with explicit enable confirmation, reason, actor metadata, and structured 4xx/conflict responses; verify route tests cover authorized, unauthorized, confirmation, and concurrent-update paths.
- [x] 1.3 Add the final fail-closed guard to every real X/Buffer send path, including due-post and publish-now, and preserve dry-run/non-send operations; verify existing X publication tests plus new tests assert zero provider calls and `x_publication_disabled` when off.
- [x] 1.4 Extend `/x/health` and related schedule/read models with intentional paused-state fields without exposing credentials; verify health tests distinguish disabled control from missing provider configuration.

## 2. Authority Manager control surface

- [x] 2.1 Add typed API client models/hooks for X publication control and refresh them alongside X Health; verify frontend type checks and API mock coverage.
- [x] 2.2 Add an explicit Spanish enable/disable control in the Sistema X Health surface, including enable confirmation, reason input, disabled messaging, conflict handling, and no-send success state; verify focused Vitest coverage for disabled, enable-confirmation, unauthorized/error, and refresh behavior.
- [x] 2.3 Keep all non-send X actions usable while paused and ensure the UI never implies that enabling sent queued posts; verify an operator walkthrough in the component tests.

## 3. Deployment and documentation

- [ ] 3.1 Wire the additive store initialization and configuration documentation into the Docker/production deployment path; verify the worker boots against an existing database and the new endpoints respond through the existing authenticated route/proxy.
- [x] 3.2 Update `docs/CURRENT-STATE.md`, `docs/RUNTIME-STATE.md` when live state is changed, and `docs/product/progress-checklist.md` to record the implemented control without marking US-117 accepted; verify links and status wording are accurate.
- [ ] 3.3 Run focused worker/frontend tests, OpenSpec validation, and a production-safe walkthrough with the control disabled that proves no Buffer request is attempted; record evidence and keep the control disabled until quota recovery.

## Workflow follow-up

- After implementation and verification, run the project's OpenSpec verify, sync, review/commit, and archive workflow.
- Do not enable X publication in production as part of deployment; enabling requires a separate operator confirmation after Buffer quota recovery.
