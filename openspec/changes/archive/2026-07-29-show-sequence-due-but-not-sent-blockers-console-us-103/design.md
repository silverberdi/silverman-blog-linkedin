## Context

See proposal.md — Why. BL-037 apply order is **US-103** → US-104 → US-105. Cadence already projects via authenticated `GET /flow-a/schedule-visibility` (`cadence_conflict` / `cadence_conflict_code` / `cadence_earliest_feasible_at_utc`) and Silverman Authority Manager Week/Month + EventModal (US-087). Sequence / due-but-not-sent skips are enforced by US-020 (`linkedin_publish_blocked_sequence` at publish time; `linkedin_publish_auto_queue_skipped_sequence` at auto-queue) but are **not** projected onto the console, so a due later variant can still read as healthy **Scheduled**.

Constraints: ADR-0001 (authenticated worker HTTP only; no browser filesystem SoT); no second publish pipeline; no enablement bypass; US-020 guards remain authoritative at send and MUST NOT be reimplemented as disagreeing sequence rules; US-083 vocabulary (Scheduled ≠ Live on LinkedIn; pending ≠ LinkedIn API published); BL-036 chrome preserve-only; US-104/US-105 out of scope.

## Goals / Non-Goals

**Goals:**

- Additive schedule-visibility sequence projection fields from authenticated worker HTTP; console consumes via typed client / shared model.
- Week/Month warning indicator on `sequence_conflict` true, distinct from cadence.
- EventModal plain-language explanation naming `sequence_blocking_variant_id` when known, else stable `sequence_block_reason`.
- Due sequence-blocked items MUST NOT look like healthy Scheduled auto-send.
- Reuse US-020 awaiting-publication / canonical sequence semantics (shared helper); read-only; pytest + Vitest; CURRENT-STATE note implemented-not-accepted.

**Non-Goals:**

- US-104 repair/navigate product path; US-105 periodic refresh.
- Changing publish-time sequence evaluation, auto-queue skip codes, cron, n8n, OAuth, or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.
- Folding sequence into `cadence_conflict` or weakening US-087.
- Redesigning US-100/US-101/US-102 shell chrome.
- Marking US-103 Story accepted or closing BL-037 by code alone.

## Decisions

### D1 — Worker projects sequence block on schedule-visibility (SoT)

Console MUST NOT invent sequence truth from raw campaign files. Authenticated `GET /flow-a/schedule-visibility` remains the calendar read SoT and MUST expose additive fields on LinkedIn items when sequence would refuse/skip.

**Additive fields (minimal):**

| Field | Type | Meaning |
|-------|------|---------|
| `sequence_conflict` | `bool` | `true` only when an earlier same-campaign variant is awaiting publication under US-020 (`pending` incl. ineligible/deferred, or `queued`) |
| `sequence_conflict_code` | `string \| null` | `linkedin_publish_blocked_sequence` when conflicted; otherwise `null` (normative publish-time code; auto-queue skip is the same sequence meaning, not a second class) |
| `sequence_blocking_variant_id` | `string \| null` | First earlier awaiting variant id in canonical audience sequence order when identifiable; else `null` |
| `sequence_block_reason` | `string \| null` | Stable reason when conflicted (e.g. `earlier_variant_awaiting_publication`); required non-null when `sequence_conflict` is true |

Optional future fields (not required for US-103 AC): server plain-language summary strings. Prefer frontend copy keyed off these fields.

**Alternatives considered:** Browser-only heuristic — rejected (ADR-0001 / false truth). New dedicated HTTP route — rejected (schedule-visibility already aggregates calendar items). Pending-supervision-only — rejected (Week/Month placement is schedule-visibility-driven). Fold into `cadence_conflict` — rejected (US-087 explicitly excludes sequence-alone; AC requires distinct code/label).

### D2 — Evaluation semantics: sequence-only at campaign read state (not slot-time cadence)

Reuse the **same** US-020 sequence rule as publish-time / auto-queue (`_earlier_variant_awaiting_publication` / `AWAITING_PUBLICATION_STATES` = `{pending, queued}`; canonical `AUDIENCE_SEQUENCE` ordering). For projection:

1. Eligible rows: LinkedIn-channel, not Live, primarily `publish_state` in `{pending, queued}` (same eligibility class as US-087 cadence warning for not-yet-Live schedule-tied items). Live / Cancelled / Failed / blog → `sequence_conflict=false`.
2. Evaluation uses **current campaign metadata** at schedule-visibility read time (earlier sibling still awaiting). Unlike cadence, sequence is not evaluated as “would cadence clear at `scheduled_at_utc`”; an earlier awaiting sibling blocks the later variant regardless of whether the follower’s slot is still in the future.
3. Blocking variant id = first earlier entry in `_campaign_variants_in_sequence` with `publish_state` in awaiting states.
4. **Do not** set `sequence_conflict=true` for cadence-alone, density-full, enablement-off, OAuth, or evidence-invalid alone.
5. Extract or share a read-only helper with the publication guard (prefer calling/shared `_earlier_variant_awaiting_publication` + a thin “first blocking variant” projection). MUST NOT duplicate a disagreeing sequence order or awaiting-state set. Do **not** change publish-due / auto-queue behavior.
6. Cross-campaign independence unchanged.

**Due-but-not-sent:** When `sequence_conflict` is true and the item is due / past ordinary timing, UI MUST still show the sequence indicator (same fields). No separate boolean is required for AC if Week/Month + EventModal treat `sequence_conflict` as the operator signal; optional derived “due” highlighting MAY reuse existing due cues without inventing a second SoT.

**Alternatives considered:** Evaluate sequence only when `scheduled_at_utc <= now` — rejected (operators need to see the blocked chain before due when practical; AC still requires due cases not look healthy). Call full `_publish_guard_block_reason` and treat any non-null as sequence — rejected (would fold cadence/evidence into sequence UX).

### D3 — Which items get the warning

| Operator status | `publish_state` | Sequence warning eligible? |
|-----------------|-----------------|----------------------------|
| Scheduled | `pending` | Yes, when earlier sibling awaits |
| Waiting to send | `queued` (and in-flight `publishing` if shown) | Yes, same rule |
| Live on LinkedIn | `published` / API evidence | **No** |
| Cancelled | `cancelled` | **No** |
| Failed | `failed` | **No** (Failed presentation stays primary) |
| Blog channel | n/a | **No** |

Sequence-clear → `sequence_conflict=false` → no sequence warning affordance. Cadence fields unchanged.

### D4 — Visual affordance (Week / Month) — distinct from cadence and status

- Keep US-083 primary status labels unchanged.
- Add a **sequence-block indicator** on conflicted chips (`data-testid` such as `sequence-conflict-indicator`) that does **not** replace Scheduled / Waiting to send.
- MUST be distinguishable from `cadence-conflict-indicator` (different test id + operator label/tooltip; visual treatment MAY share a warning family but MUST NOT be identical copy/code).
- MUST NOT reuse Failed chip styling as the sole signal.
- MUST NOT look like density-full day cue (US-040K).
- MUST NOT imply Live on LinkedIn / LinkedIn API published.
- When both `sequence_conflict` and `cadence_conflict` are true, both indicators (or a combined chip that still surfaces both classes) MUST remain honest — prefer showing both distinct indicators.
- Month dense cells: indicator still readable.
- Preserve BL-036 AccountMenu / Tools / mobile metrics layout — only calendar chip / EventModal additions.

### D5 — EventModal explanation (projection only; no US-104 repair product)

When `sequence_conflict` is true for the opened LinkedIn item:

1. Plain-language statement that send would be / is **blocked for campaign sequence** because an earlier variant still awaits publication — not cadence-alone, not density, not OAuth, not enablement.
2. Name `sequence_blocking_variant_id` when present; otherwise use stable `sequence_block_reason`.
3. Do not claim the item is Live / LinkedIn API published.
4. Do not claim `publish_now` on this follower bypasses sequence (US-020).
5. Do not ship US-104 “open the blocker / what releases the chain” as a new dedicated product path; existing BL-032 buttons may remain under current eligibility without being marketed as the US-104 outcome.
6. If cadence is also true, keep existing US-087 cadence explanation; do not merge classes into one ambiguous sentence.

### D6 — Testing, Visual DoD, docs

**Pytest:** schedule-visibility sets `sequence_conflict` true/false correctly when earlier sibling is pending/queued vs published/failed/cancelled; blocking variant id populated when known; Live/cancelled/failed/blog do not get true; cadence-alone stays sequence false; read remains non-mutating; enablement flag unchanged; US-087 cadence fixtures still pass.

**Vitest:** Week + Month show sequence indicator only when `sequence_conflict` true; EventModal names blocking variant / stable reason; sequence-clear has no indicator; distinct from cadence indicator / Failed / density; due Scheduled + sequence_conflict still shows warning; BL-036 chrome tests not regressed where they touch shared shell.

**Visual DoD scenes (desktop + mobile)** — required for Story accepted (Vitest alone insufficient unless operator waives):

1. Week: sequence-blocked Scheduled chip (prefer a due-looking case) + primary Scheduled label still visible.
2. Month: same for a sequence-blocked item.
3. EventModal: open blocked item — plain explanation naming earlier variant (or stable reason).
4. Negative: sequence-clear Scheduled — **no** sequence indicator.
5. Distinctness: cadence indicator vs sequence indicator; Failed; density-full day cue.
6. Mobile: EventModal sheet readable for sequence explanation.

**Docs after apply:** update CURRENT-STATE that US-103 projection is **implemented** (not Story accepted); do not close BL-037; do not mark US-104/US-105 complete.

## Risks / Trade-offs

- **[Risk] Operators confuse sequence warning with cadence or Failed** → Mitigation: distinct code/label/testid; EventModal vocabulary per US-020 sequence vs US-087 cadence; keep primary status label.
- **[Risk] Duplicate sequence rule drifts from US-020** → Mitigation: share awaiting-publication helper / sequence order; pytest anchors to same states.
- **[Risk] Future-scheduled blocked items create “noise” before due** → Mitigation: accepted; AC requires proactive visibility like cadence; still better than silent due miss.
- **[Risk] Race: earlier sibling publishes after schedule-visibility read** → Mitigation: projection at read time; publish-time guard remains authoritative; refresh after mutations (US-105 owns periodic refresh later).
- **[Risk] Scope creep into US-104/US-105** → Mitigation: tasks explicitly exclude repair product path and auto-refresh; EventModal copy must not claim them shipped.
- **[Trade-off] Normative code is `linkedin_publish_blocked_sequence` not the auto-queue skip string** → Acceptable; same sequence meaning; UI can mention “will not auto-send / skipped while earlier awaits” in plain language.
- **[Trade-off] No dedicated `due_but_not_sent` boolean** → Acceptable if `sequence_conflict` + existing due presentation satisfy AC; revisit only if apply proves Week chips still look healthy without it.

## Migration Plan

1. Approve this OpenSpec change → `/opsx-apply`.
2. Worker schedule-visibility sequence projection + pytest.
3. Console Week/Month/EventModal + Vitest; rebuild static assets.
4. CURRENT-STATE note: implemented, not Story accepted; BL-037 remains open.
5. Deploy only with explicit approval; operator walkthrough + Visual DoD for Story accepted.
6. Rollback: revert deploy/assets; no campaign metadata mutation from this read-only projection.

## Open Questions

- None blocking. Exact microcopy and iconography may be refined at apply if AC intent holds. If apply discovers pending-supervision rows also need the same fields for EventModal join, mirror the additive fields there without inventing a second sequence engine.
