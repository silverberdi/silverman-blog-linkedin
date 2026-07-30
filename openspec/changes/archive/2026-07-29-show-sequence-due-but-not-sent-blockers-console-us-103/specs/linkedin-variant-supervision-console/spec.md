## ADDED Requirements

### Requirement: Schedule-visibility sequence / due-but-not-sent blocker projection fields (US-103)

Authenticated `GET /flow-a/schedule-visibility` LinkedIn-channel items that are **not Live on LinkedIn** MUST include additive **sequence / due-but-not-sent** blocker projection fields so the console can warn without browser filesystem SoT and without inventing a second sequence engine.

For each such LinkedIn item the worker MUST evaluate whether a real publish-due / auto-queue path would refuse or skip **for sequence** under the US-020 meaning (same gate as live `linkedin_publish_blocked_sequence` / related auto-queue `linkedin_publish_auto_queue_skipped_sequence`): an earlier same-campaign variant in the canonical audience sequence is still **awaiting publication** (`publish_state` `pending` — including ineligible/deferred — or `queued` and unpublished).

Additive fields MUST include at least:

- `sequence_conflict` (boolean) — `true` only for the sequence refuse/skip condition (distinct from cadence)
- `sequence_conflict_code` (`string` or null) — `linkedin_publish_blocked_sequence` when `sequence_conflict` is true; otherwise null
- `sequence_blocking_variant_id` (`string` or null) — the earlier same-campaign variant id that is awaiting publication when known; otherwise null
- `sequence_block_reason` (`string` or null) — stable reason when `sequence_conflict` is true (e.g. `earlier_variant_awaiting_publication`); otherwise null. When the blocking variant id is unknown, this reason MUST still be present so EventModal can explain without inventing copy.

`sequence_conflict` MUST be **false** (and the sequence warning fields MUST NOT claim conflict) when no earlier same-campaign variant is awaiting publication, when the item is Live on LinkedIn, when the item is Cancelled, when the item is Failed (Failed remains a distinct status story), when the channel is blog, or when the condition is cadence-alone, density-full alone, OAuth missing, publication enablement off, or evidence-invalid alone.

`sequence_conflict` MUST remain **distinct** from `cadence_conflict`: an item MAY have either, both, or neither; sequence projection MUST NOT set or clear cadence fields, and cadence projection MUST NOT fold sequence-alone into `cadence_conflict`.

When `sequence_conflict` is true for a later variant whose `scheduled_at_utc` is already due (or otherwise past the ordinary timing gate), the projection MUST still mark the sequence blocker — the item MUST NOT be indistinguishable from a healthy Scheduled item that will auto-send.

The schedule-visibility read MUST remain **read-only** (no campaign metadata mutation, no LinkedIn API call, no change to `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`). The browser MUST obtain these fields through authenticated worker HTTP (typed client); MUST NOT read raw mounts. Projection MUST NOT bypass US-020 guards and MUST NOT invent a second publish pipeline.

#### Scenario: Sequence-blocked later Scheduled LinkedIn item is projected

- **WHEN** an authenticated client requests schedule-visibility for a range containing a not-yet-Live LinkedIn variant whose earlier same-campaign sibling is still awaiting publication (`pending` or `queued`)
- **THEN** that later item’s `sequence_conflict` is true and `sequence_conflict_code` is `linkedin_publish_blocked_sequence`

#### Scenario: Blocking earlier variant id is named when known

- **WHEN** `sequence_conflict` is true and the worker can identify the first earlier awaiting variant in canonical sequence order
- **THEN** `sequence_blocking_variant_id` is that variant id and `sequence_block_reason` is a stable non-null reason

#### Scenario: Stable reason when blocking variant is not named

- **WHEN** `sequence_conflict` is true but the blocking earlier variant id cannot be named
- **THEN** `sequence_blocking_variant_id` is null and `sequence_block_reason` remains a stable non-null reason

#### Scenario: Sequence-clear LinkedIn item is not projected as sequence-conflicted

- **WHEN** an authenticated client requests schedule-visibility for a not-yet-Live LinkedIn variant with no earlier same-campaign variant awaiting publication
- **THEN** that item’s `sequence_conflict` is false and `sequence_conflict_code` is null

#### Scenario: Due later item blocked by sequence is not healthy Scheduled

- **WHEN** schedule-visibility returns a not-yet-Live LinkedIn variant that is due (or past ordinary timing) while an earlier same-campaign variant still awaits publication
- **THEN** that item’s `sequence_conflict` is true so the console can distinguish it from a healthy Scheduled item that will auto-send

#### Scenario: Live on LinkedIn is not sequence-conflict warned

- **WHEN** schedule-visibility returns a LinkedIn variant that is Live on LinkedIn
- **THEN** `sequence_conflict` is false for that item

#### Scenario: Cadence-alone is not sequence conflict

- **WHEN** a LinkedIn item is cadence-infeasible under US-020/US-087 but no earlier same-campaign variant is awaiting publication
- **THEN** `sequence_conflict` is false for that item and existing `cadence_conflict` projection remains independently applicable

#### Scenario: Sequence and cadence may both be true

- **WHEN** a not-yet-Live LinkedIn item is blocked by an earlier awaiting sibling and is also cadence-infeasible at its slot
- **THEN** `sequence_conflict` is true and `cadence_conflict` may independently be true; neither field replaces the other

#### Scenario: Schedule-visibility sequence projection does not mutate or publish

- **WHEN** schedule-visibility evaluates sequence-conflict fields
- **THEN** no campaign metadata write, no LinkedIn API call, and no enablement bypass occurs

### Requirement: Week and Month sequence-block visual warning (US-103)

Silverman Authority Manager Week and Month views MUST show a **warning indicator** on LinkedIn-channel calendar items whose schedule-visibility (or shared model) `sequence_conflict` is true.

The indicator MUST:

- remain visible alongside the US-083 primary operator status (Scheduled / Waiting to send remain Scheduled / Waiting to send)
- use a **distinct code/label** from the US-087 cadence-conflict indicator (operators MUST be able to tell sequence from cadence)
- MUST NOT imply Live on LinkedIn
- MUST NOT imply LinkedIn API published
- MUST NOT imply density-full alone
- MUST remain visually distinct from Failed, Cancelled, and Waiting to send primary status presentation
- MUST NOT appear on items with `sequence_conflict` false
- MUST NOT replace or remove the US-087 cadence-conflict indicator when `cadence_conflict` is also true

Outcome MUST be readable on desktop and mobile calendar chips (or equivalent dense-month affordances). Due sequence-blocked items MUST NOT look indistinguishable from a healthy Scheduled chip that will auto-send.

#### Scenario: Week shows warning on sequence-blocked Scheduled item

- **WHEN** Week view renders a LinkedIn item with `sequence_conflict` true and primary status Scheduled
- **THEN** a sequence-block warning indicator is visible on that chip and the primary status is not replaced by Live / Failed / Cancelled

#### Scenario: Month shows warning on sequence-blocked item

- **WHEN** Month view renders a LinkedIn item with `sequence_conflict` true
- **THEN** a sequence-block warning indicator is visible for that item

#### Scenario: Sequence-clear item has no sequence-block warning

- **WHEN** Week or Month renders a LinkedIn item with `sequence_conflict` false
- **THEN** the sequence-block warning indicator is not shown for that item

#### Scenario: Sequence warning is distinct from cadence warning

- **WHEN** the console shows a cadence-conflicted item and a sequence-blocked item (or an item with both) in Week or Month
- **THEN** sequence and cadence indicators remain distinguishable by code/label (and test affordance)

#### Scenario: Warning is distinct from Failed and density cues

- **WHEN** the console shows a Failed LinkedIn chip or a US-040K density-full day cue in the same view as a sequence-blocked Scheduled item
- **THEN** the sequence-block indicator remains distinguishable from Failed status styling and from the density-full day cue

### Requirement: EventModal sequence-block explanation (US-103)

When an operator opens a LinkedIn calendar/event item in EventModal (or equivalent detail) and `sequence_conflict` is true, the console MUST explain the blocker in **plain language**.

Plain language MUST convey that send / auto-queue would be **blocked for campaign sequence** because an earlier same-campaign variant is still awaiting publication — not that the item is Live on LinkedIn, not cadence-alone, not density-full alone, and not Failed/Cancelled as the blocker class.

When `sequence_blocking_variant_id` is present, the explanation MUST **name that earlier variant**. When it is null, the explanation MUST use the stable `sequence_block_reason` (or equivalent operator-safe wording derived from it) so the operator still understands why send did not / will not proceed.

This requirement is **projection / explanation only**: it MUST NOT claim that US-104 resolve/repair navigation or dedicated repair actions are shipped by this change. Existing BL-032 controls (open / postpone / cancel / publish now) MAY remain visible under their existing eligibility rules but MUST NOT be presented as a new sequence-repair product path here. Copy MUST NOT claim LinkedIn API published and MUST NOT imply `publish_now` on the follower bypasses US-020 sequence.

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

#### Scenario: EventModal does not invent US-104 repair path

- **WHEN** EventModal shows a US-103 sequence-block explanation
- **THEN** the copy does not claim a dedicated sequence-resolve/repair console path from US-104 as already shipped by this change

### Requirement: US-103 Visual DoD and non-duplication

US-103 Story accepted MUST be supported by **desktop + mobile** visual evidence (screenshots or equivalent browser-driven capture) for at least: Week sequence-blocked chip (including a due-looking Scheduled case when practical); Month sequence-blocked item; EventModal sequence explanation naming the blocking earlier variant (or stable reason); sequence-clear item without sequence warning; distinctness from cadence-conflict indicator, Failed, and density-full cues; mobile-readable EventModal sequence copy — unless the operator explicitly waives the formal screenshot pack as with prior console stories. Vitest alone is insufficient for Story accepted.

This change MUST NOT duplicate or weaken completed work: US-087 cadence projection retained; US-083 blog vs LinkedIn labels retained; BL-032 control-center actions remain available under existing rules for later US-104; BL-036 shell chrome (AccountMenu / Tools / mobile metrics) preserved without redesign; no second publish pipeline; `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` untouched; US-020 publish-time sequence/cadence guards remain authoritative at send. This change MUST NOT implement US-104 resolve/repair product paths or US-105 periodic refresh. Implementation status MUST be recorded as implemented (not Story accepted); US-104/US-105 MUST remain open; BL-037 MUST NOT be closed by this change alone.

#### Scenario: Visual DoD scenes are required for Story accepted

- **WHEN** operators evaluate US-103 for Story accepted
- **THEN** desktop and mobile evidence for the listed sequence-block warning scenes is available unless explicitly waived by the operator

#### Scenario: Non-goals hold — no US-104/US-105 or enablement bypass

- **WHEN** US-103 implementation is complete
- **THEN** US-104 resolve/repair and US-105 periodic refresh are not shipped by this change, LinkedIn publication enablement is not bypassed, and US-087 cadence projection remains intact
