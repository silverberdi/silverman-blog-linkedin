## ADDED Requirements

### Requirement: Periodic authenticated refresh of schedule and pending-supervision (US-105)

While the operator session is **authenticated** and the supervision console is **open** (operator UI loaded with a visible document/tab), the console MUST refresh **schedule-visibility** and **pending-supervision** (or equivalent shared store sources already used by Manual Refresh) on a **documented periodic interval** without requiring the operator to press Refresh.

Periodic refresh MUST use the same authenticated worker HTTP read path and shared normalized store as Manual Refresh — typed client + injectable auth only. It MUST NOT invent a second in-memory data source of truth, MUST NOT read editorial mounts from the browser, MUST NOT bypass worker auth, and MUST NOT invoke publish-due, cancel, defer, or any mutation as part of the periodic tick (refresh is **reads only** — not a browser-owned publish-due or auto-queue cron).

Periodic refresh MUST run only while the session remains authenticated. It MUST pause or no-op when the document/tab is not visible. Overlapping in-flight refreshes MUST NOT stampede duplicate concurrent coordinated reads for the same tick policy.

The interval MUST be documented for operators/maintainers (constant and/or CURRENT-STATE note). Manual Refresh MUST remain available as a primary header affordance and MUST continue to refresh the same store sources.

#### Scenario: Authenticated open console refreshes without Manual Refresh

- **WHEN** an authenticated operator keeps the supervision console open and visible and the documented periodic interval elapses without pressing Refresh
- **THEN** the shared store updates from authenticated pending-supervision and schedule-visibility reads

#### Scenario: Periodic refresh uses the same store SoT as Manual Refresh

- **WHEN** a periodic refresh tick succeeds
- **THEN** Week/Month and pending join reflect the same shared model path Manual Refresh uses, without a second browser-owned schedule SoT

#### Scenario: Periodic tick does not publish or mutate

- **WHEN** a periodic refresh tick runs
- **THEN** the console does not call publish-due, cancel, defer, or other mutation endpoints as part of that tick

#### Scenario: Hidden or unauthenticated console does not keep refreshing as authenticated

- **WHEN** the session is not authenticated, or the console document/tab is not visible
- **THEN** periodic authenticated coordinated refresh ticks do not continue as if the operator had an active visible authenticated session

#### Scenario: Manual Refresh remains available

- **WHEN** an authenticated operator uses the header Refresh control
- **THEN** pending-supervision and schedule-visibility refresh through the existing store path regardless of the periodic timer

### Requirement: Periodic refresh preserves unsaved editor and modal drafts (US-105)

Periodic refresh MUST **pause, skip, or otherwise avoid clobbering** an open editor/modal that has **unsaved operator edits**. The console MUST fail closed toward preserving drafts: local unsaved edit content and unsaved schedule drafts MUST NOT be silently discarded or overwritten by a background snapshot replace.

When a tick is skipped because unsaved drafts exist, the console MUST NOT present that skip as a successful mutation or as LinkedIn API published.

#### Scenario: Unsaved schedule or edit draft blocks clobbering refresh

- **WHEN** an authenticated operator has an unsaved edit draft or unsaved schedule draft open and a periodic refresh interval elapses
- **THEN** the console skips applying a background refresh that would clobber those drafts (or otherwise preserves the drafts) and does not silently discard them

#### Scenario: Clean authenticated session still refreshes periodically

- **WHEN** an authenticated operator has no unsaved edit or schedule drafts and the console is open and visible
- **THEN** periodic refresh continues on the documented interval

### Requirement: Auth failure during background refresh uses existing session vocabulary (US-105)

When a periodic/background refresh receives unauthorized or forbidden (or equivalent session-invalidating) worker responses, the console MUST surface the **existing** session failure vocabulary (`expired`, `forbidden`, and related operator banners) and MUST NOT silently keep a mutable-looking authenticated UI (`canMutate` MUST NOT remain true for an expired/forbidden session).

Unsaved schedule drafts kept in memory by existing expiry rules MUST NOT be discarded solely because a background refresh failed authentication. Service-unavailable failures MUST remain distinct from anonymous/expired/forbidden messaging per existing session semantics.

#### Scenario: Expired session during periodic refresh is unmistakable

- **WHEN** a periodic refresh fails because the operator credential is no longer accepted (unauthorized / expired-session)
- **THEN** the console presents the existing expired-session vocabulary and does not leave the UI looking like an idle authenticated mutable session

#### Scenario: Forbidden during periodic refresh is unmistakable

- **WHEN** a periodic refresh fails with forbidden / not-authorized session semantics
- **THEN** the console presents the existing forbidden vocabulary distinct from authenticated success

#### Scenario: Background auth failure does not discard drafts solely by expiry

- **WHEN** a periodic refresh transitions the session to expired-session while unsaved schedule drafts exist in memory
- **THEN** those drafts are not discarded solely because of that auth failure (existing preserve-on-expiry semantics)

### Requirement: Freshness is visible and failures are clear (US-105)

The operator MUST be able to understand whether schedule/pending data is stale or freshly read. The console MUST expose an understandable freshness signal such as a **last-updated** time and/or a **quiet refresh indicator** during background reads.

Quiet periodic success MUST NOT spam the operator with the same full success celebration as every Manual Refresh if that would make freshness mysterious or noisy — but failures, partial reads, and blocked states MUST remain clearly communicated in plain language without claiming LinkedIn API published.

Scheduled ≠ Live on LinkedIn; pending ≠ LinkedIn API published; `flow_a_complete` ≠ LinkedIn API published. Refreshing data MUST NOT be described as publishing.

#### Scenario: Last-updated or quiet indicator shows freshness

- **WHEN** an authenticated console has completed at least one successful coordinated refresh (manual or periodic)
- **THEN** the operator can see a last-updated and/or quiet refresh indicator that makes freshness understandable

#### Scenario: Periodic refresh failure is communicated

- **WHEN** a periodic refresh fails for a non-auth reason (for example network or partial/error banner conditions already modeled)
- **THEN** the console communicates the failure or blocked/partial state in plain language without claiming LinkedIn API published

#### Scenario: Refresh does not claim Live on LinkedIn

- **WHEN** periodic or manual refresh completes successfully
- **THEN** the console does not claim that refreshing made items Live on LinkedIn or LinkedIn API published

### Requirement: US-105 Visual DoD and non-duplication

US-105 Story accepted MUST be supported by **desktop + mobile** visual evidence (screenshots or equivalent browser-driven capture) for at least: authenticated console showing freshness advancing without pressing Refresh; pause/skip while an unsaved schedule or edit draft is open; auth expiry/forbidden during or after background refresh showing existing session vocabulary (not silent mutable UI); Manual Refresh still present; sequence and/or cadence indicators still sensible after auto-refresh when fixtures allow — unless the operator explicitly waives the formal screenshot pack as with prior console stories. Vitest alone is insufficient for Story accepted.

This requirement MUST NOT duplicate or unintentionally change completed work: ADR-0001 (HTTP worker only; no n8n Execute Command); no browser-owned publish-due cron; `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` untouched; US-020 publish-time sequence/cadence evaluation unchanged; US-103 sequence projection and US-104 resolve/next-step path remain consumers that keep working under periodic refresh (no second sequence engine or second publish pipeline); US-083 honesty retained; US-087/US-088/US-089 cadence projection + repair remain intact and distinct from sequence; BL-032 control-center actions unchanged; BL-036 shell chrome (US-100 AccountMenu, US-101 Tools, US-102 mobile metrics) preserved without redesign. Implementation status for US-105 MUST be recorded as implemented (not Story accepted) until Visual DoD / operator acceptance completes; US-103 and US-104 MUST NOT be marked Story accepted by the US-105 change alone; BL-037 MUST NOT be closed by propose or apply alone.

#### Scenario: Visual DoD scenes are required for Story accepted

- **WHEN** operators evaluate US-105 for Story accepted
- **THEN** desktop and mobile evidence for the listed freshness, draft-pause, and session-failure scenes is available unless explicitly waived by the operator

#### Scenario: Non-goals hold — no publish cron or enablement bypass

- **WHEN** US-105 implementation is complete
- **THEN** the browser does not own a publish-due or auto-queue cron, LinkedIn publication enablement is not mutated, and Manual Refresh still uses the same store SoT

#### Scenario: US-103 and US-104 keep working under periodic refresh

- **WHEN** periodic refresh updates the shared schedule model for an authenticated console
- **THEN** US-103 sequence_conflict projection/indicators and US-104 next-step / open-blocker paths remain available from that model without a second sequence engine

#### Scenario: BL-037 not closed and prior stories not Story-accepted by US-105 alone

- **WHEN** US-105 is implemented under this change
- **THEN** product progress does not mark US-103 or US-104 Story accepted solely because US-105 landed, and BL-037 is not closed by propose or apply alone
