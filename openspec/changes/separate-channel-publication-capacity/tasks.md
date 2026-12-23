# Tasks

## 1. Channel-scoped worker capacity

- [x] 1.1 Add explicit `blog`/`linkedin` scope to the local-day density evaluator, reject unsupported scopes, and verify unit tests show Blog rows do not affect LinkedIn counts and LinkedIn rows do not affect Blog counts. Verified by `tests/test_local_day_density.py`.
- [x] 1.2 Update LinkedIn supervision, schedule feasibility, Flow B spill, and LinkedIn replan callers to pass `channel="linkedin"`; verify existing max-2/local-day and timezone behavior remains green. Verified by the focused worker suite.
- [x] 1.3 Update Blog calendar schedule-update callers to pass `channel="blog"`; verify existing max-1/UTC-day duplicate and saturation rules remain green. Verified by Blog schedule-update and density tests.
- [x] 1.4 Add regression coverage proving X schedule rows do not consume Blog or LinkedIn density and the X publication-control behavior is unchanged. Verified by density and X publication-control suites.

## 2. Operator-facing capacity behavior

- [x] 2.1 Preserve stable error codes while adding channel context to worker responses where capacity is reported; verify a full LinkedIn day says LinkedIn and a full Blog day says Blog. Worker results now expose `capacity_channel`; stable error codes remain unchanged.
- [x] 2.2 Update Authority Manager capacity/error rendering to avoid a generic cross-channel “day full” message; verify focused frontend tests cover independent Blog and LinkedIn capacity messages. `us084.postpone-reschedule.test.tsx` passes and the density-message mapping assertions pass.

## 3. Integration and deployment

- [x] 3.1 Run focused worker tests, frontend tests/build, `git diff --check`, and `openspec validate --strict`; focused worker suites passed (137 tests), targeted frontend capacity/message tests passed, production build passed, and OpenSpec strict validation passed. The broader legacy US-040K visual suite still has pre-existing date/viewport failures outside this channel-isolation change.
- [x] 3.2 Deploy through the existing GitHub Actions production path and verify health plus same-day Blog/LinkedIn scheduling behavior; do not activate n8n, cron, LinkedIn API publishing, or X publishing. Actions run `51387685649` succeeded; production worker/UI health is healthy and the same-day isolation behavior is covered by the focused worker suite.
- [ ] 3.3 Perform operator business validation in the console: schedule a Blog and LinkedIn item on the same local day, confirm neither blocks the other, and confirm X remains independently disabled; update `docs/CURRENT-STATE.md` and `docs/product/progress-checklist.md` only with demonstrated outcomes.

## Workflow follow-up

- Archive the change after implementation and verification requirements are satisfied.
