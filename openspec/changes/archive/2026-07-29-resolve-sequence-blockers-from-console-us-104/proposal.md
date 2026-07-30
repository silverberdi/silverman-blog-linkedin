## Why

US-103 already projects `sequence_conflict` onto schedule-visibility and EventModal, but operators still cannot free a blocked follower from the console: they see the earlier awaiting variant and must SSH or edit campaign metadata to publish, fail, or cancel it. BL-037 / US-104 closes that gap by wiring existing control-center actions to the named blocker with honest next-step copy — without a second sequence engine or publish pipeline.

## What Changes

- From a sequence-blocked LinkedIn item (`sequence_conflict` true), the operator can **navigate to** the blocking earlier variant (when `sequence_blocking_variant_id` is known) and/or **act on it** using existing BL-032 controls where eligible: open item, postpone/reschedule (US-084), cancel not-yet-Live (US-085), publish now (US-086) — with US-083 preview vs real honesty.
- EventModal (and equivalent detail) shows **plain next-step copy** stating what releases the chain (publish, fail, or cancel the earlier awaiting variant per US-020) and what does **not** (`publish_now` on the follower alone while the earlier variant still awaits).
- After a **successful real** correction that releases sequence (earlier variant becomes `published` with valid evidence, `failed`, or `cancelled`), the follower becomes eligible again under existing publish-due / auto-queue rules once console reads refresh — **without** remote file edit as the happy path.
- Failures and blocked states after attempted correction remain clearly communicated (including when enablement, OAuth, or cadence still blocks after sequence release).
- Tests + CURRENT-STATE note for **implemented US-104 only** (not Story accepted); do not mark US-105; do not close BL-037.

## Goals

- Satisfy **US-104** acceptance criteria in `docs/product/user-stories.md`.
- Consume US-103 projection fields (`sequence_conflict`, `sequence_conflict_code`, `sequence_blocking_variant_id`, `sequence_block_reason`) — do not reimplement a second sequence engine.
- Keep US-020 sequence/cadence guards authoritative at send; `publish_now` on the follower MUST NOT bypass sequence.
- Reuse authenticated worker endpoints already owned by BL-032 (`POST /defer-linkedin-variant`, `POST /cancel-linkedin-publication`, `POST /publish-linkedin-due-variants`) — no second publish/cancel/defer pipeline; ADR-0001 (HTTP worker only).
- Preserve US-083 honest status vocabulary (Scheduled ≠ Live on LinkedIn; pending ≠ LinkedIn API published; `flow_a_complete` ≠ LinkedIn API published).
- Preserve US-087/US-088/US-089 cadence projection + repair as distinct from sequence.
- Preserve BL-036 shell polish (US-100 AccountMenu, US-101 Tools, US-102 mobile metrics) — do not redesign chrome.

## Non-goals

- **US-105** periodic refresh.
- Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.
- n8n Execute Command.
- Second publish pipeline / browser filesystem SoT.
- Redesigning US-100/US-101/US-102 shell chrome.
- Changing US-020 publish-time sequence/cadence evaluation or auto-queue skip behavior.
- Replacing or folding sequence into `cadence_conflict`.
- Re-opening or reimplementing US-103 projection fields / Week-Month indicator engine.
- Marking US-104 Story accepted or BL-037 closed by propose / apply alone.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `linkedin-variant-supervision-console`: from `sequence_conflict` true items, add operator next-step copy and navigation/action path to the blocking earlier variant using existing BL-032 controls; after successful real sequence-releasing correction, refreshed projection clears follower sequence block under existing publish-due/auto-queue rules; preserve US-083 honesty, US-020 guards, US-087–US-089 cadence paths, US-103 projection fields, and BL-036 chrome.

## Impact

- Frontend: EventModal sequence banner + next-step / “open blocker” navigation via existing store `openEventModal` + `linkedinItemId(campaign, variant)`; reuse existing postpone / cancel / publish-now controls on the earlier variant; Vitest for copy, navigation, honesty, and non-regression of US-103/US-087/BL-036.
- Worker: **no new endpoints expected**; optional regression pytest only if shared helpers are touched — publish-due / cancel / defer contracts unchanged.
- Specs: delta under `openspec/specs/linkedin-variant-supervision-console/`.
- Docs after implementation (not proposal-only): `docs/CURRENT-STATE.md` when US-104 lands as implemented (not Story accepted); product checklist/story progress only when criteria are demonstrated (not by propose alone).
- **No** enablement bypass; **no** US-105 auto-refresh; **no** change to US-020 evaluation.

## Related backlog / stories

- **BL-037** — Make Missed LinkedIn Sends Diagnosable and Current in the Console
- **US-104** — Resolve Sequence Blockers From the Console (this change only)
- Prerequisites (do not re-open): **US-103** sequence_conflict projection; **US-020** sequence/cadence guards; **US-083** honesty; **BL-032** US-084/US-085/US-086 actions; **US-087/US-088/US-089** cadence (distinct); **BL-036** shell polish preserve-only
- Apply order: US-103 → **US-104** → US-105
- Addresses all US-104 acceptance criteria listed in `docs/product/user-stories.md`
- Intentionally excluded: US-105, Story accepted / BL-037 closure, enablement mutation, second publish pipeline, US-020 guard changes
