## 1. Scope lock

- [x] 1.1 Confirm US-104 acceptance criteria in `docs/product/user-stories.md` match this change; leave US-105 / Story accepted / BL-037 closure out of scope
- [x] 1.2 Confirm US-103 projection fields (`sequence_conflict`, `sequence_conflict_code`, `sequence_blocking_variant_id`, `sequence_block_reason`) and Week/Month indicator remain SoT — do not reimplement a second sequence engine
- [x] 1.3 Confirm BL-032 mutation endpoints (defer / cancel / publish-due) and US-083 dry-run vs real honesty are the only action paths; no new worker routes; no enablement mutation; no n8n Execute Command

## 2. EventModal next-step copy and open-blocker navigation

- [x] 2.1 Extend sequence-conflict EventModal banner with plain next-step copy: what releases the chain (publish / fail / cancel earlier awaiting variant per US-020) vs what does not (`publish_now` on follower alone; dry-run; postpone while still awaiting)
- [x] 2.2 Add “Open blocking earlier variant” (or equivalent) control when `sequenceBlockingVariantId` is resolvable in the shared model for the same `campaignId` via existing `openEventModal` + `linkedinItemId`
- [x] 2.3 When blocking id is null or sibling unresolved: keep stable-reason copy; do not fake a successful open; do not invent a mutation target
- [x] 2.4 Preserve US-103 explanation naming / cadence distinctness; do not claim Live / LinkedIn API published; do not fold into `cadence_conflict` or US-089 replan UX
- [x] 2.5 Preserve BL-036 AccountMenu / Tools / mobile metrics chrome — EventModal/banner additions only

## 3. Act on blocker with existing control-center actions

- [x] 3.1 On the opened earlier variant, ensure US-084 postpone, US-085 cancel, and US-086 publish now remain available under existing eligibility with US-083 preview vs real honesty (no second pipeline)
- [x] 3.2 Ensure follower Publish now while `sequenceConflict` true does not imply sequence bypass — reinforce via next-step copy and existing US-086 sequence refusal messaging
- [x] 3.3 After successful **real** cancel or publish on the earlier variant, reuse existing post-mutation refresh of schedule-visibility / pending-supervision so follower `sequenceConflict` clears when no earlier awaiting sibling remains
- [x] 3.4 Surface residual blocks after sequence release (enablement, OAuth/config, cadence) in plain language with usable next step — do not claim healthy auto-send solely because sequence cleared

## 4. Tests and CURRENT-STATE

- [x] 4.1 Vitest: next-step copy (release vs non-release); open-blocker navigates to earlier variant; null/unresolved blocker honesty; dry-run does not claim release; after mocked real release + refreshed model, follower sequence banner/indicator clears
- [x] 4.2 Vitest: residual cadence/enablement messaging when applicable; US-103 indicator still shows when conflicted; US-087 cadence banner remains distinct; BL-036 shared-shell tests not regressed where touched
- [x] 4.3 Pytest: skip unless worker code is touched; if touched, add/adjust only minimal regression — do not change US-020 publish-time sequence evaluation
- [x] 4.4 Rebuild static console assets as required by repo convention
- [x] 4.5 Update `docs/CURRENT-STATE.md` that US-104 resolve path is implemented (not Story accepted); do not mark US-105 complete; do not claim BL-037 closed
- [x] 4.6 Run `git diff --check` on touched files; secrets audit clean

## 5. Business validation (post-apply / deploy — not propose)

- [x] 5.1 Capture Visual DoD scenes (desktop + mobile) per US-104 spec unless operator waives — operator waived formal pack and Story accepted 2026-08-03
- [x] 5.2 After explicit deploy approval (separate from apply): operator walkthrough that US-104 AC are visible on the live console (open blocker → cancel or publish → follower sequence clears; residual guards honest) — operator-accepted 2026-08-03
- [x] 5.3 Update `docs/product/progress-checklist.md` and US-104 status only for demonstrated criteria; leave US-105 / BL-037 closure untouched — all three Story accepted and BL-037 closed 2026-08-03
