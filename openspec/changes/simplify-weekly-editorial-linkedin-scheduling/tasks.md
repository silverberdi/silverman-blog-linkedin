# Tasks

## 1. Contract and schedule engine

- [x] 1.1 Define the policy-versioned three-publication plan schema and update worker request/response models; verify OpenAPI exposes one anchor, ordered plan, local/UTC timestamps, and preview/commit status.
- [x] 1.2 Implement deterministic time selection from campaign/policy/index/date/timezone, excluding minutes `00`, `30`, and `45`; verify unit tests prove stable retries and valid window bounds.
- [x] 1.3 Replace the generated four-variant schedule calculation with anchor/next-day/next-day-plus-one dates while preserving lifecycle, artifact hash, CAS, and pending-state guards; verify focused scheduling tests cover Flow A and approved Flow B.
- [x] 1.4 Persist source blog URL, generated image reference, policy version, timezone, and ordered three-publication metadata; verify metadata tests reject body leakage and preserve idempotency.

## 2. Weekly editorial and Flow B alignment

- [x] 2.1 Encode Monday/Wednesday Flow A and Friday Flow B planning constraints in the existing calendar/gap contracts; verify no unapproved Flow B draft can enter publish/package/schedule.
- [x] 2.2 Update Flow B prompt/policy assembly for approved topic pillars, clear professional English, concise style, and source citation; verify generated fixtures cover each rule.
- [x] 2.3 Align Flow B promotion and n8n payloads with the common three-publication scheduler; verify HTTP-only workflow tests and inactive export checks remain green.
- [x] 2.4 Update canonical editorial and scheduling documentation, including explicit supersession of the former four-variant/72-hour rule; verify OpenSpec delta and docs lint/validation pass.

## 3. Console and API integration

- [x] 3.1 Update API client types and `ArticleScheduleModal` to request one LinkedIn anchor, run dry-run, and render all three derived local/UTC timestamps with blocked reasons; verify Vitest covers preview and validation failures.
- [x] 3.2 Commit the plan atomically from the modal and refresh article/calendar projections after success; verify UI tests show no duplicate save and preserve blog-before-LinkedIn validation.
- [x] 3.3 Remove legacy UI assumptions that display one LinkedIn date as the full schedule; verify the calendar shows three separate planned events for a committed campaign.

## 4. Verification and rollout

- [x] 4.1 Run focused worker tests for scheduling, lifecycle, Flow B, API contracts, and idempotency; verify all pass without mutating publication enablement.
- [ ] 4.2 Run frontend Vitest/build and full pytest; verify no regressions in existing console, publication, and recovery behavior.
- [x] 4.3 Run `openspec validate --strict` and update `docs/CURRENT-STATE.md` / `docs/product/progress-checklist.md` only for demonstrated outcomes; verify the change remains marked partial until operator acceptance.
- [ ] 4.4 Deploy through the existing GitHub Actions workflow and perform business validation with a non-published campaign: preview, commit, calendar refresh, and idempotent retry; verify production evidence records all three dates and does not claim LinkedIn publication.

## Workflow follow-up

- Apply this change only after the plan is reviewed and approved.
- Verify the applied change, commit it, sync canonical specs, and archive the OpenSpec change after operator acceptance.

