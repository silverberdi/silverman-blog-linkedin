## Why

US-103 and US-104 make sequence blockers diagnosable and actionable in Silverman Authority Manager, but schedule and pending-supervision truth still updates only on manual Refresh or after mutations. While the console stays open, due / blocked / deferred / Live labels drift until the operator remembers to reload — the same class of miss that productized BL-037. US-105 closes that freshness gap with authenticated periodic reads only (not a browser-owned publish-due cron).

## What Changes

- While the operator is **authenticated** and the console is **open**, the shared store periodically refreshes **schedule-visibility** and **pending-supervision** (via existing `refreshAll` / equivalent store reads) on a **documented interval** — without requiring the operator to press Refresh.
- Periodic refresh **MUST pause, skip, or otherwise avoid clobbering** an open editor/modal with **unsaved operator edits** (fail closed toward preserving drafts — reuse existing `unsavedEditDraft` / `unsavedScheduleDraft` signals).
- Auth **expiry / forbidden** during background refresh surfaces the **existing session failure vocabulary** (`expired` / `forbidden` / related banners); MUST NOT silently keep a mutable-looking UI (`canMutate` false as today).
- **Manual Refresh remains available**; periodic refresh MUST NOT invent a second data SoT or bypass worker auth (typed client + injectable auth only).
- Freshness is **operator-visible** (e.g. last-updated timestamp and/or quiet refresh indicator) so stale vs fresh is not mysterious.
- Refresh **failures or blocked states** are clearly communicated (existing error/status banners + session states).
- Tests + CURRENT-STATE note for **implemented US-105 only** (not Story accepted); do **not** mark US-103/US-104 Story accepted; do **not** close BL-037 by propose/apply alone.

## Goals

- Satisfy **US-105** acceptance criteria in `docs/product/user-stories.md` only.
- Reuse existing store SoT: `refreshAll` / `loadScheduleForMonths` / pending-supervision reads — no browser-owned publish-due / auto-queue cron.
- Preserve US-103 sequence_conflict projection + Week/Month indicator + EventModal explanation under refresh.
- Preserve US-104 sequence resolve next-step / open-blocker / BL-032 act path under refresh — no second sequence engine or second publish pipeline.
- Preserve US-020 sequence/cadence guards at send; US-083 honesty; US-087/US-088/US-089 cadence projection + repair (distinct from sequence); BL-032 actions unchanged; BL-036 shell polish (US-100/US-101/US-102) preserve-only.
- ADR-0001: n8n → worker HTTP only; LinkedIn enablement unchanged.

## Non-goals

- Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.
- n8n Execute Command.
- Second publish pipeline / browser filesystem SoT.
- Redesigning US-100/US-101/US-102 shell chrome.
- Changing US-020 publish-time sequence/cadence evaluation.
- Replacing or folding sequence into `cadence_conflict`.
- Re-opening US-103/US-104 projection or resolve UX except as consumers that MUST keep working under periodic refresh.
- Inventing a browser-owned publish-due / auto-queue cron (refresh **reads only**).
- Closing BL-037 or marking any BL-037 story Story accepted by propose alone.
- Marking US-103/US-104 Story accepted.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `linkedin-variant-supervision-console`: while authenticated and the console is open, periodically refresh schedule-visibility and pending-supervision through the existing store SoT on a documented interval; pause/skip when unsaved editor/modal drafts exist; surface existing session failure vocabulary on auth expiry/forbidden; keep Manual Refresh; show understandable freshness (last-updated or quiet indicator); communicate failures clearly; do not invent a second SoT, publish-due cron, or bypass worker auth; preserve US-103/US-104/US-020/US-083/US-087–US-089/BL-032/BL-036 behavior.

## Impact

- Frontend: store timer / visibility gating around existing `refreshAll` (quiet mode so periodic ticks do not spam full-page loading or overwrite action banners); draft-guard using `unsavedEditDraft` / `unsavedScheduleDraft` (and any equivalent open-editor dirty flags); last-updated / quiet refresh chrome near existing header Refresh (no BL-036 redesign); Vitest for interval, pause-on-draft, auth-failure vocabulary, manual Refresh coexistence, and non-regression of US-103/US-104/US-087/BL-036 consumers.
- Worker: **no new endpoints**; no publish-due/auto-queue behavior change — reads remain authenticated `GET` schedule-visibility + pending-supervision.
- Specs: delta under `openspec/specs/linkedin-variant-supervision-console/`.
- Docs after implementation (not proposal-only): `docs/CURRENT-STATE.md` when US-105 lands as implemented (not Story accepted); product checklist/story progress only when criteria are demonstrated (not by propose alone). BL-037 stays open until operator Story acceptance across the item.
- **No** enablement bypass; **no** browser publish cron; **no** US-020 evaluation change.

## Related backlog / stories

- **BL-037** — Make Missed LinkedIn Sends Diagnosable and Current in the Console
- **US-105** — Periodically Refresh Console Schedule Data (this change only)
- Prerequisites (do not re-open): **US-103** sequence projection; **US-104** resolve path; **US-020** guards; **US-083** honesty; **BL-032** actions; **US-087/US-088/US-089** cadence; **BL-036** shell polish preserve-only
- Apply order: US-103 → US-104 → **US-105**
- Addresses all US-105 acceptance criteria listed in `docs/product/user-stories.md`
- Intentionally excluded: Story accepted / BL-037 closure, US-103/US-104 Story accepted, enablement mutation, second publish pipeline, browser publish-due cron, US-020 guard changes, BL-036 chrome redesign
