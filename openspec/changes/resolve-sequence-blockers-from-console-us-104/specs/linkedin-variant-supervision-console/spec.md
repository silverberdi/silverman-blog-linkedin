## MODIFIED Requirements

### Requirement: EventModal sequence-block explanation (US-103)

When an operator opens a LinkedIn calendar/event item in EventModal (or equivalent detail) and `sequence_conflict` is true, the console MUST explain the blocker in **plain language**.

Plain language MUST convey that send / auto-queue would be **blocked for campaign sequence** because an earlier same-campaign variant is still awaiting publication — not that the item is Live on LinkedIn, not cadence-alone, not density-full alone, and not Failed/Cancelled as the blocker class.

When `sequence_blocking_variant_id` is present, the explanation MUST **name that earlier variant**. When it is null, the explanation MUST use the stable `sequence_block_reason` (or equivalent operator-safe wording derived from it) so the operator still understands why send did not / will not proceed.

Copy MUST NOT claim LinkedIn API published and MUST NOT imply `publish_now` on the follower bypasses US-020 sequence.

When `sequence_conflict` is true, the US-104 next-step / navigate-or-act requirements (see ADDED Requirements in this change) MUST apply on the same detail surface — US-103 explanation alone is no longer the terminal product path.

Blocked states MUST be clearly communicated. Sequence-clear opens MUST NOT show the sequence-block explanation as if blocked.

#### Scenario: EventModal explains sequence block and names blocking variant

- **WHEN** an operator opens a LinkedIn item with `sequence_conflict` true and a non-null `sequence_blocking_variant_id` in EventModal
- **THEN** the modal shows plain-language sequence-block copy that names that earlier variant

#### Scenario: EventModal explains sequence block with stable reason when variant unknown

- **WHEN** an operator opens a LinkedIn item with `sequence_conflict` true and null `sequence_blocking_variant_id`
- **THEN** the modal shows plain-language sequence-block copy using the stable reason

#### Scenario: EventModal does not claim Live or cadence-alone for sequence block

- **WHEN** EventModal shows a sequence-block explanation
- **THEN** the copy does not claim Live on LinkedIn / LinkedIn API published and does not describe the condition as cadence-alone or density-full alone

#### Scenario: Sequence-clear item has no false sequence-block explanation

- **WHEN** an operator opens a LinkedIn item with `sequence_conflict` false
- **THEN** the EventModal does not present the sequence-block warning explanation as active for that item

#### Scenario: Sequence explanation coexists with US-104 next steps

- **WHEN** EventModal shows a US-103 sequence-block explanation after US-104 ships
- **THEN** the same surface also presents US-104 next-step guidance (what releases the chain vs what does not) rather than implying diagnosis-only is the final operator path

### Requirement: US-103 Visual DoD and non-duplication

US-103 Story accepted MUST be supported by **desktop + mobile** visual evidence (screenshots or equivalent browser-driven capture) for at least: Week sequence-blocked chip (including a due-looking Scheduled case when practical); Month sequence-blocked item; EventModal sequence explanation naming the blocking earlier variant (or stable reason); sequence-clear item without sequence warning; distinctness from cadence-conflict indicator, Failed, and density-full cues; mobile-readable EventModal sequence copy — unless the operator explicitly waives the formal screenshot pack as with prior console stories. Vitest alone is insufficient for Story accepted.

This requirement MUST NOT duplicate or weaken completed work: US-087 cadence projection retained; US-083 blog vs LinkedIn labels retained; BL-032 control-center actions remain available under existing rules; BL-036 shell chrome (AccountMenu / Tools / mobile metrics) preserved without redesign; no second publish pipeline; `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` untouched; US-020 publish-time sequence/cadence guards remain authoritative at send. US-103 projection fields and Week/Month indicators remain the diagnosis SoT consumed by US-104. This US-103 requirement MUST NOT implement **US-105** periodic refresh. Implementation status for US-103 MUST remain recorded as implemented (not Story accepted) until its Visual DoD / operator acceptance completes; BL-037 MUST NOT be closed by US-103 alone.

#### Scenario: Visual DoD scenes are required for Story accepted

- **WHEN** operators evaluate US-103 for Story accepted
- **THEN** desktop and mobile evidence for the listed sequence-block warning scenes is available unless explicitly waived by the operator

#### Scenario: Non-goals hold — no US-105 or enablement bypass from US-103

- **WHEN** US-103 implementation is complete
- **THEN** US-105 periodic refresh is not shipped by the US-103 change, LinkedIn publication enablement is not bypassed, and US-087 cadence projection remains intact

#### Scenario: US-104 may consume US-103 projection

- **WHEN** US-104 resolve/repair console paths are implemented in a later approved change
- **THEN** they MUST consume existing US-103 `sequence_conflict` fields rather than inventing a second sequence projection engine

## ADDED Requirements

### Requirement: Sequence-block next-step copy and navigate or act on blocker (US-104)

When an operator opens a LinkedIn calendar/event item in EventModal (or equivalent detail) and `sequence_conflict` is true, the console MUST provide **plain next-step copy** and a path to **navigate to or act on** the blocking earlier variant using **existing** control-center capabilities where eligible.

Next-step copy MUST state:

- what **releases** the chain per US-020: publish the earlier awaiting variant (successful Live / `published` with valid evidence), leave it **failed**, or **cancel** it (not-yet-Live withdraw)
- what does **not** release the chain: `publish_now` / Publish now on the **follower** alone while the earlier variant still awaits publication; preview/dry-run outcomes; postpone/reschedule of the earlier variant while it remains awaiting (`pending` including deferred, or `queued`)

When `sequence_blocking_variant_id` is present and that sibling exists in the shared console model for the same campaign, the operator MUST be able to **open** that earlier variant’s EventModal (or equivalent) from the sequence-blocked item without SSH or remote metadata edit.

On the earlier variant, the operator MUST be able to use existing eligible BL-032 controls with US-083 preview vs real honesty:

- open / inspect
- postpone/reschedule (US-084) where schedule-editable — without claiming postpone releases sequence while still awaiting
- cancel not-yet-Live (US-085)
- publish now (US-086)

Mutations MUST use only existing authenticated worker endpoints (`POST /defer-linkedin-variant`, `POST /cancel-linkedin-publication`, `POST /publish-linkedin-due-variants`) via the typed client — no second publish/cancel/defer pipeline, no browser filesystem SoT, no n8n Execute Command (ADR-0001).

When `sequence_blocking_variant_id` is null or the sibling cannot be resolved in the model, the console MUST still show next-step copy using the stable `sequence_block_reason` and MUST NOT invent a fake successful open of a non-existent target.

Copy MUST NOT claim LinkedIn API published unless a real mutation result establishes Live evidence. Sequence MUST remain distinct from `cadence_conflict` / US-089 replan.

#### Scenario: Operator opens blocking earlier variant from sequence-blocked follower

- **WHEN** an authenticated operator opens a LinkedIn item with `sequence_conflict` true and a resolvable `sequence_blocking_variant_id` in EventModal and activates the open-blocker control
- **THEN** the console opens that earlier same-campaign variant’s EventModal (or equivalent) without remote file edit

#### Scenario: Next-step copy states what releases vs what does not

- **WHEN** EventModal shows a sequence-blocked LinkedIn item
- **THEN** plain next-step copy states that publishing, failing, or cancelling the earlier awaiting variant releases the chain and that Publish now on the follower alone while the earlier variant still awaits does not

#### Scenario: Act on blocker with existing publish now or cancel

- **WHEN** an authenticated mutating operator opens the blocking earlier not-yet-Live variant from the US-104 path and uses eligible Publish now or Cancel with preview vs real honesty
- **THEN** the console invokes only the existing US-086 or US-085 worker HTTP path for that earlier variant identity

#### Scenario: Unknown or unresolved blocker still has honest next steps

- **WHEN** `sequence_conflict` is true but `sequence_blocking_variant_id` is null or the sibling is not resolvable in the shared model
- **THEN** the console shows stable-reason next-step copy and does not claim a successful open of a non-existent blocking item

#### Scenario: Postpone on earlier variant is not claimed as sequence release

- **WHEN** EventModal next-step copy discusses postpone/reschedule of the earlier awaiting variant
- **THEN** the copy does not claim that postpone alone releases sequence while the variant remains awaiting publication

### Requirement: Successful real sequence release restores follower eligibility under existing rules (US-104)

After a **successful real** correction on the blocking earlier variant that releases sequence under US-020 (`published` with valid evidence, `failed`, or `cancelled`), the console MUST refresh worker schedule-visibility (and pending-supervision as applicable) so the follower’s `sequence_conflict` clears when no earlier awaiting sibling remains.

The follower MUST then be eligible again under **existing** publish-due / auto-queue rules without requiring remote file edit as the happy path. US-104 MUST NOT invent a browser-owned publish-due cron or bypass remaining guards (cadence, enablement, OAuth, density, timing).

Preview/dry-run success on the earlier variant MUST NOT claim sequence released or flip the follower to a healthy auto-send presentation.

Scheduled ≠ Live on LinkedIn; pending ≠ LinkedIn API published; `flow_a_complete` ≠ LinkedIn API published.

#### Scenario: Real cancel of earlier awaiting variant clears follower sequence conflict

- **WHEN** a real cancel succeeds for the blocking earlier not-yet-Live variant and the console refreshes schedule-visibility
- **THEN** the later follower’s `sequence_conflict` is false when no earlier awaiting sibling remains

#### Scenario: Real publish of earlier awaiting variant clears follower sequence conflict

- **WHEN** a real publish now succeeds for the blocking earlier variant (Live on LinkedIn with valid evidence) and the console refreshes schedule-visibility
- **THEN** the later follower’s `sequence_conflict` is false when no earlier awaiting sibling remains

#### Scenario: Preview correction does not claim sequence released

- **WHEN** the operator runs preview/dry-run publish now or cancel on the earlier awaiting variant
- **THEN** the console does not claim the follower sequence block is cleared and does not claim LinkedIn API published for a dry-run publish

#### Scenario: Happy path needs no remote metadata edit

- **WHEN** the operator completes a successful real sequence-releasing correction from the console
- **THEN** the path does not require SSH or ad-hoc remote edit of `metadata/campaigns/<campaign-id>.json` as the routine happy path

### Requirement: Sequence-resolve failures and residual blocks are clearly communicated (US-104)

When a sequence-resolve attempt fails, is refused, or sequence releases but another guard still blocks the follower, the console MUST explain the outcome in **plain language** with a **usable next step**.

This includes at least:

- publication enablement off (`SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` fail-closed) for real publish
- OAuth / credentials / configuration blocks surfaced by existing worker vocabulary
- cadence still blocking after sequence release (`cadence_conflict` / US-020 cadence)
- ineligible state, session cannot mutate, or existing US-084/US-085/US-086 refusal reasons

The console MUST NOT claim Live on LinkedIn / LinkedIn API published for failed or blocked outcomes, and MUST NOT claim the follower will auto-send while residual guards remain.

#### Scenario: Enablement still blocks real publish after sequence guidance

- **WHEN** the operator attempts real publish now on the earlier variant while LinkedIn publication is not enabled
- **THEN** the console communicates the enablement block in plain language and does not claim Live on LinkedIn

#### Scenario: Cadence remains after sequence release

- **WHEN** sequence clears for a follower but `cadence_conflict` remains true (or publish-due would still refuse for cadence)
- **THEN** the console communicates the residual cadence block (or existing cadence UX) and does not claim healthy auto-send solely because sequence cleared

#### Scenario: OAuth or config block after sequence path

- **WHEN** publish now on the earlier variant is refused for OAuth or configuration reasons
- **THEN** the console shows plain-language refusal with a usable next step and does not claim sequence repair completed as Live publication

### Requirement: US-104 Visual DoD and non-duplication

US-104 Story accepted MUST be supported by **desktop + mobile** visual evidence (screenshots or equivalent browser-driven capture) for at least: sequence-blocked follower EventModal with next-step copy and open-blocker control; earlier variant EventModal reachable from that path with eligible cancel and/or publish now; after successful real sequence-releasing correction, follower sequence warning cleared; residual cadence or enablement messaging when practical; distinctness from US-087/US-089 cadence repair UX; mobile-readable next-step copy — unless the operator explicitly waives the formal screenshot pack. Vitest alone is insufficient for Story accepted.

This change MUST NOT duplicate or weaken completed work: US-103 projection fields and indicators retained as SoT; US-087/US-088/US-089 cadence projection and repair remain intact and distinct; US-083 honesty and BL-032 endpoints reused (no second pipeline); BL-036 shell chrome preserved without redesign; no second sequence engine; `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` untouched; US-020 publish-time sequence/cadence guards remain authoritative at send (`publish_now` on follower MUST NOT bypass sequence). This change MUST NOT implement US-105 periodic refresh. Implementation status MUST be recorded as implemented (not Story accepted); US-105 MUST remain open; BL-037 MUST NOT be closed by this change alone.

#### Scenario: Visual DoD scenes are required for Story accepted

- **WHEN** operators evaluate US-104 for Story accepted
- **THEN** desktop and mobile evidence for the listed sequence-resolve scenes is available unless explicitly waived by the operator

#### Scenario: Non-goals hold — no US-105, no enablement bypass, no second pipeline

- **WHEN** US-104 implementation is complete
- **THEN** US-105 periodic refresh is not shipped by this change, LinkedIn publication enablement is not bypassed, US-020 sequence evaluation is unchanged, cadence repair paths remain distinct, and no second publish pipeline is introduced
