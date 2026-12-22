# Tasks

## 1. Worker capability contract

- [x] 1.1 Define the article action-capability schema and stable blocked reason codes in the worker; verify authenticated campaign/article projections expose capabilities for package, schedule, reschedule, edit, and publish.
- [ ] 1.2 Gate capability calculation on operator authentication, campaign state, package readiness, variant eligibility, publication enablement, and existing publication guards; verify anonymous, forbidden, expired, fully published, and package-missing fixtures are blocked without mutation.
- [ ] 1.3 Extend package-generation, article-schedule, reschedule, edit, and publish-now responses with persisted result state and post-mutation capabilities; verify failed writes return errors without success state.
- [ ] 1.4 Add worker regression coverage for normal real operations versus internal dry-run diagnostics; verify dry-run never mutates and normal scheduling persists anchor plus calculated variant schedules.

## 2. Scheduling and package boundaries

- [x] 2.1 Update incomplete-campaign scheduling to mutate only eligible pending/queued/scheduled variants in `flow_a_complete` or `distribution_scheduled`; verify published evidence remains unchanged and fully published campaigns remain rejected.
- [x] 2.2 Ensure package generation persists package metadata only and never schedules or publishes; verify package-generation tests cover idempotency and no LinkedIn API calls.
- [x] 2.3 Ensure article scheduling persists the real schedule through the existing HTTP route and returns the persisted schedule; verify the calendar projection reads the same times after a fresh request.

## 3. Operational console

- [x] 3.1 Remove the global user-facing preview/commit switch from normal article and schedule flows; verify the UI does not send `dry_run` for package or schedule actions.
- [x] 3.2 Render package, schedule, reschedule, edit, and publish controls from backend capabilities; verify disabled controls cannot open mutation dialogs and stale capability state triggers a refresh.
- [ ] 3.3 Separate `Generar paquete`, `Programar`, and `Publicar ahora` interactions with action-specific confirmation and outcome copy; verify package/schedule never imply publication and publish-now requires explicit confirmation.
- [x] 3.4 Apply mutation responses and refresh authoritative table/calendar projections; verify successful schedule changes remain visible after reload and failed changes leave prior state intact.
- [ ] 3.5 Add focused frontend tests for capability gating, real-result toasts, package/schedule separation, publish confirmation, session expiry, and no user-facing dry-run mode.

## 4. Integration and production validation

- [x] 4.1 Run focused worker and frontend tests plus `openspec validate --strict`; verify no n8n workflow or Execute Command path changes.
- [ ] 4.2 Update `docs/CURRENT-STATE.md` and `docs/product/progress-checklist.md` only for demonstrated behavior; verify the docs distinguish implemented, deployed, and operationally validated outcomes.
- [ ] 4.3 Deploy worker and separated UI through GitHub Actions; verify the production health endpoint, environment pairing, authenticated capability projection, and absence of secret leakage.
- [ ] 4.4 Perform business validation with one package generation and one schedule save in production without confirming a LinkedIn publication; verify persisted metadata, table, and calendar agree after refresh.

## Workflow follow-up

- Apply this change only after the proposal is approved.
- Verify the deployed behavior before archiving the change.
- Do not mark LinkedIn publication acceptance complete from scheduling evidence alone.

