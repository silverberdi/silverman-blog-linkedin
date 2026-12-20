## 1. Inspect and lock scope

- [x] 1.1 Confirm US-103 acceptance criteria in `docs/product/user-stories.md` match this change; leave US-104 / US-105 / Story accepted / BL-037 closure out of scope
- [x] 1.2 Inventory Week/Month chip rendering, EventModal status surfaces, schedule-visibility DTO/`ScheduleVisibilityItem`, US-087 cadence projection fields, and US-020 sequence helpers (`_earlier_variant_awaiting_publication` / `AWAITING_PUBLICATION_STATES` / canonical sequence) for reuse
- [x] 1.3 Confirm US-083 vocabulary (Scheduled ≠ Live on LinkedIn; pending ≠ LinkedIn API published) and BL-036 chrome preserve-only (AccountMenu / Tools / mobile metrics — no redesign)

## 2. Worker sequence-block projection

- [x] 2.1 Add shared read-only sequence projection helper that reuses US-020 awaiting-publication / canonical sequence semantics (no second sequence engine; no publish-due / auto-queue behavior change)
- [x] 2.2 Extend `ScheduleVisibilityItem` (+ `to_dict`) with `sequence_conflict`, `sequence_conflict_code`, `sequence_blocking_variant_id`, `sequence_block_reason` per design D1–D3
- [x] 2.3 Populate fields for eligible not-yet-Live LinkedIn items; force false/null for Live, Cancelled, Failed, blog, cadence-alone, density-only, OAuth/enablement/evidence-invalid-alone; keep `cadence_conflict` fields independently intact
- [x] 2.4 Ensure schedule-visibility remains read-only (no metadata mutation, no LinkedIn API, enablement untouched)

## 3. Console warning UX

- [x] 3.1 Extend typed client / shared model with sequence-conflict fields from schedule-visibility
- [x] 3.2 Week view: sequence-block indicator on conflicted LinkedIn chips without replacing US-083 primary status; distinct test id/label from cadence-conflict indicator
- [x] 3.3 Month view: same indicator for sequence-blocked LinkedIn items (readable under density)
- [x] 3.4 EventModal: plain-language sequence-block explanation naming `sequence_blocking_variant_id` when known, else stable `sequence_block_reason`; MUST NOT claim Live / LinkedIn API published; MUST NOT invent US-104 repair path; MUST NOT imply follower `publish_now` bypasses sequence
- [x] 3.5 Ensure sequence-clear items show no sequence warning; due sequence-blocked Scheduled items remain distinguishable from healthy auto-send; distinctness from cadence / Failed / Cancelled / Waiting to send / density-full; preserve BL-036 chrome

## 4. Tests, assets, and docs

- [x] 4.1 Pytest: sequence_conflict true/false fixtures (earlier pending/queued vs published/failed/cancelled); blocking variant id when known; due later item still projected; Live/cancelled/failed/blog/cadence-alone negatives; cadence fields unchanged; non-mutation
- [x] 4.2 Vitest: Week + Month sequence indicator; EventModal copy naming blocker / stable reason; sequence-clear negative; distinctness vs cadence indicator / Failed / density; no US-104 repair claim
- [x] 4.3 Rebuild static console assets into worker static path
- [x] 4.4 Update `docs/CURRENT-STATE.md` that US-103 projection is implemented (not Story accepted); do not mark US-104/US-105 complete; do not claim BL-037 closed
- [x] 4.5 Run targeted pytest + Vitest; `git diff --check`; secrets audit on touched files

## 5. Visual DoD and business validation

- [x] 5.1 Capture or schedule Visual DoD evidence (desktop + mobile): Week sequence-blocked chip (prefer due-looking Scheduled); Month sequence-blocked item; EventModal explanation naming earlier variant or stable reason; sequence-clear without warning; distinct from cadence/Failed/density; mobile EventModal — unless operator waives formal pack — operator waived formal pack and Story accepted 2026-08-03
- [x] 5.2 After explicit deploy approval (separate from apply): operator walkthrough that US-103 AC are visible on the live console — operator-accepted 2026-08-03
- [x] 5.3 Update `docs/product/progress-checklist.md` and US-103 status only for demonstrated criteria; leave US-104 / US-105 / BL-037 closure untouched — all three Story accepted and BL-037 closed 2026-08-03
- [x] 5.4 Confirm non-goals held: no US-104 resolve/repair product path, no US-105 periodic refresh, no second publish pipeline, no ADR-0001 / enablement / US-020 sequence-guard changes, US-087 cadence projection retained, BL-036 chrome preserved
