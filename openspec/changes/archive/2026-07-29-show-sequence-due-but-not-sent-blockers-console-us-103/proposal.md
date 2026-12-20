## Why

Operators can see LinkedIn items as **Scheduled** on Silverman Authority Manager even when auto-queue / publish-due would skip or refuse them for **sequence** (`linkedin_publish_auto_queue_skipped_sequence` / `linkedin_publish_blocked_sequence`) because an earlier same-campaign variant is still awaiting publication. Cadence already has proactive console projection (US-087); sequence and due-but-not-sent do not, so a due follower can look like a healthy auto-send while server logs are the only diagnosis. BL-037 / US-103 productizes that gap after the 2026-07-28 live miss.

## What Changes

- Authenticated schedule visibility (or an additive projection consumed by the console) surfaces **sequence / due-but-not-sent send blockers** for not-yet-Live LinkedIn items in operator language — analogous to US-087 `cadence_conflict`, with a **distinct** code/label from cadence.
- When an earlier same-campaign variant is still awaiting publication (`pending` including ineligible/deferred, or `queued`), later items that would be / are sequence-blocked MUST show that blocker — MUST NOT look indistinguishable from a healthy Scheduled item that will auto-send.
- Week and Month views show a clear visual warning indicator on sequence-blocked LinkedIn chips (distinct from cadence-conflict chrome and from Failed / Cancelled / Live).
- EventModal explains the blocker in plain language and **names the blocking earlier variant when known** (or a stable reason when not).
- Projection MUST NOT claim LinkedIn API published; MUST NOT bypass US-020 guards; MUST NOT invent a second publish pipeline; MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.
- Tests + CURRENT-STATE note for **implemented US-103 projection only** (not Story accepted); do not mark US-104/US-105 or close BL-037.

## Goals

- Satisfy **US-103** acceptance criteria in `docs/product/user-stories.md`.
- Mirror the US-087 pattern (worker projection → Week/Month indicator → EventModal plain language) without folding sequence into `cadence_conflict`.
- Keep US-020 sequence/cadence guards authoritative at send; reuse existing awaiting-publication / sequence semantics — no second sequence engine.
- Preserve US-083 honest status vocabulary (Scheduled ≠ Live on LinkedIn; pending ≠ LinkedIn API published; `flow_a_complete` ≠ LinkedIn API published).
- Preserve BL-032 control-center actions for **US-104** (open / postpone / cancel / publish now) — this change is **projection only**.
- Preserve BL-036 shell polish (US-100 AccountMenu, US-101 Tools, US-102 mobile metrics) — do not redesign chrome.

## Non-goals

- **US-104** resolve/repair actions from the console (navigate/act on blocking earlier variant; next-step “what releases the chain” repair UX).
- **US-105** periodic refresh.
- Marking US-103 Story accepted or BL-037 closed by propose / apply alone.
- Changing US-020 publish-time sequence/cadence evaluation, auto-queue skip reasons, or enabling undocumented server cron as product SoT.
- Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`; n8n Execute Command; second publish pipeline; browser filesystem SoT.
- Redesigning US-100/US-101/US-102 shell chrome.
- Weakening or replacing US-087 cadence projection.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `linkedin-variant-supervision-console`: add schedule-visibility (or additive) sequence / due-but-not-sent blocker projection fields; Week/Month visual warning distinct from cadence; EventModal plain-language explanation naming the blocking earlier variant (or stable reason); preserve US-083 vocabulary, US-087 cadence fields, BL-032 actions, and BL-036 chrome.

## Impact

- Worker: `flow_a_schedule_visibility` (+ shared read-only reuse of US-020 `_earlier_variant_awaiting_publication` / sequence semantics from publication guard code); pytest for projection accuracy and non-mutation.
- Frontend: Week/Month chips, EventModal copy, shared model / DTO types, Vitest; static console rebuild.
- Specs: delta under `openspec/specs/linkedin-variant-supervision-console/`.
- Docs after implementation (not proposal-only): `docs/CURRENT-STATE.md` when capability lands; product checklist/story progress only when criteria are demonstrated (not by propose alone).
- **No** LinkedIn API publish from this change; **no** enablement bypass; **no** US-104 repair controls; **no** US-105 auto-refresh.

## Related backlog / stories

- **BL-037** — Make Missed LinkedIn Sends Diagnosable and Current in the Console
- **US-103** — Show Sequence and Due-but-Not-Sent Blockers in the Console (this change only)
- Prerequisites (do not re-open): **US-020** sequence/cadence guards; **US-087** cadence_conflict projection (mirror pattern); **US-083** honest status vocabulary; **BL-032** control-center actions remain for US-104; **BL-036** shell polish preserve-only
- Apply order: **US-103** → US-104 → US-105
- Addresses all US-103 acceptance criteria listed in `docs/product/user-stories.md`
- Intentionally excluded: US-104, US-105, Story accepted / BL-037 closure, enablement mutation, second publish pipeline
