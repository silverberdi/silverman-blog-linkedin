## Context

See proposal.md — Why. BL-037 apply order is US-103 → **US-104** → US-105. US-103 is **implemented** (not Story accepted): authenticated `GET /flow-a/schedule-visibility` projects `sequence_conflict` / `sequence_conflict_code` / `sequence_blocking_variant_id` / `sequence_block_reason`; Week/Month show `sequence-conflict-indicator`; EventModal explains the block and names the earlier variant — but does **not** yet offer a dedicated navigate/act / “what releases the chain” path.

BL-032 already owns open / postpone (US-084 via `POST /defer-linkedin-variant`) / cancel (US-085 via `POST /cancel-linkedin-publication`) / publish now (US-086 via `POST /publish-linkedin-due-variants`) with US-083 preview vs real honesty. US-020 remains authoritative at send: earlier awaiting (`pending` incl. deferred, or `queued`) blocks later variants; `published` (valid evidence), `failed`, or `cancelled` releases; `publish_now` never bypasses sequence.

Constraints: ADR-0001; no second publish pipeline; no enablement bypass; no second sequence engine; cadence (US-087–US-089) remains distinct; BL-036 chrome preserve-only; US-105 out of scope.

## Goals / Non-Goals

**Goals:**

- From `sequence_conflict` true follower detail, operator can navigate to the named blocking earlier variant (when id known) and act with existing BL-032 controls where eligible.
- Plain next-step copy: what releases the chain vs what does not (`publish_now` on follower alone).
- After successful **real** sequence-releasing correction on the earlier variant, refreshed schedule-visibility clears follower `sequence_conflict` so existing publish-due / auto-queue eligibility applies — no remote file edit as happy path.
- Clear failure/block communication when enablement, OAuth, cadence, or other guards still block after sequence release.
- Vitest (+ optional pytest only if worker touched) + CURRENT-STATE implemented-not-accepted for US-104 only.

**Non-Goals:**

- US-105 periodic refresh; new worker endpoints; changing US-020 evaluation; folding into `cadence_conflict`; redesigning BL-036 chrome; Story accepted / BL-037 closure by apply alone.

## Decisions

### D1 — Frontend-first resolve UX; consume US-103 fields (no new worker API)

US-104 is primarily **console UX** on top of existing projection + mutations:

1. EventModal sequence banner gains **next-step copy** + **Open blocking earlier variant** (or equivalent) when `sequence_blocking_variant_id` is present and the sibling exists in the shared schedule model for the same `campaignId`.
2. Navigation uses existing store `openEventModal(linkedinItemId(campaignId, sequenceBlockingVariantId))` — same EventModal surface, no second detail pipeline.
3. On the earlier variant, existing US-084 / US-085 / US-086 action matrix applies unchanged (eligibility, dry-run default, confirmation for real publish).
4. **No new worker routes.** Sequence truth remains schedule-visibility projection; mutations remain existing authenticated endpoints.

**When blocking id is null:** show stable `sequence_block_reason` + next-step copy that the operator must free the earlier awaiting variant (publish / fail / cancel per US-020); offer calendar browse / refresh guidance without inventing a fake variant target.

**Alternatives considered:** New `POST /resolve-sequence-block` — rejected (duplicates cancel/publish/defer). Worker-only fix without console navigation — rejected (AC requires console path). Auto-publish earlier on follower open — rejected (unsafe; violates deliberate US-086 confirmation).

### D2 — Next-step copy contract (release vs non-release)

Plain language MUST state:

| Releases sequence (earlier variant E) | Does **not** release |
|----------------------------------------|----------------------|
| Real successful publish → Live on LinkedIn (`published` + valid evidence) | `publish_now` / Publish now on the **follower** while E still awaits |
| Real cancel → Cancelled (US-085) | Preview/dry-run of any mutation |
| Fail path that leaves E `failed` (existing failure outcomes; not invented here) | Postpone/reschedule of E alone (still awaiting — **still blocks**) |
| | Cadence replan (US-089) alone — does not free sequence |

Copy MUST NOT claim LinkedIn API published unless worker result establishes Live evidence. Scheduled ≠ Live; pending ≠ published; `flow_a_complete` ≠ LinkedIn API published.

**Postpone note:** Opening E and postponing may be useful operationally but MUST NOT be described as releasing the chain while E remains `pending`/`queued`. Prefer emphasizing publish now or cancel on E as the releasing actions.

### D3 — Post-correction refresh and follower eligibility

After a **successful real** mutation on the earlier variant that releases sequence (publish → Live, or cancel → Cancelled; or failure leaving `failed`):

1. Console MUST refresh schedule-visibility (and pending-supervision as already done after BL-032 mutations).
2. Follower’s `sequence_conflict` MUST become false when no earlier awaiting sibling remains (US-103 projection semantics unchanged).
3. Follower then follows **existing** publish-due / auto-queue rules — including remaining cadence, enablement, OAuth, density, timing. US-104 MUST NOT invent a browser-owned publish-due cron (US-105 / server cron remain out of scope).
4. Happy path MUST NOT require SSH or remote `metadata/campaigns/*.json` edit.

If sequence clears but another guard remains (e.g. `cadence_conflict` true, publication disabled, OAuth action required), UI MUST say so in plain language with a usable next step (existing cadence / enablement / OAuth vocabulary) — MUST NOT claim the follower will auto-send.

### D4 — Act-from-follower vs navigate-then-act

**Preferred happy path:** Navigate to earlier variant → use existing EventModal actions there (clearest eligibility matrix).

**Optional enhancement (not required if navigate works):** From the follower modal, deep-link buttons that open the blocker already focused on a specific action — only if they still invoke the same BL-032 controls on the blocker identity (no parallel mutation keyed only by follower id).

Do **not** offer a working “Publish now” on the follower that implies it will succeed while `sequence_conflict` is true — US-086 already surfaces sequence refusals; reinforce with next-step copy pointing at the earlier variant.

### D5 — Testing, Visual DoD, docs

**Vitest (primary):**

- Sequence-blocked EventModal shows next-step copy (releases vs non-releases).
- With known `sequenceBlockingVariantId`, control opens that sibling’s EventModal (same campaign).
- Null blocking id: stable reason + no fake open-target success.
- Preview/dry-run on blocker does not claim sequence released / follower clear.
- After mocked real cancel or publish success + refreshed model with `sequence_conflict` false on follower, sequence banner gone / indicator clear.
- Post-release cadence/enablement residual messaging when applicable.
- US-103 indicator still present when conflicted; US-087 cadence banner distinct; BL-036 chrome tests not regressed where shared.

**Pytest:** only if worker code is touched; otherwise rely on existing US-103 / publish-due / cancel suites (no intentional worker change).

**Visual DoD (Story accepted later):** follower EventModal with next-step + open blocker; blocker EventModal with publish/cancel available; after real release, follower sequence clear; residual cadence/enablement message when practical; mobile-readable; distinct from cadence repair UX.

**Docs after apply:** CURRENT-STATE — US-104 **implemented** (not Story accepted); US-105 open; BL-037 open. Do not mark progress-checklist Story accepted by apply alone.

## Risks / Trade-offs

- **[Risk] Operators think postpone on earlier variant frees the follower** → Mitigation: copy explicitly says awaiting (including deferred) still blocks; emphasize publish or cancel.
- **[Risk] Publish now on follower still looks available and confuses** → Mitigation: next-step copy + existing US-086 sequence refusal messaging; optional disable/reason already in action matrix.
- **[Risk] Blocking variant not in current schedule window / filtered out** → Mitigation: resolve from full shared model by campaign+variant id; if missing, plain message to clear filters / refresh / load range — no invented mutation.
- **[Risk] Sequence clears but cadence still blocks — operator thinks “fixed”** → Mitigation: after refresh, show remaining `cadence_conflict` / enablement / OAuth blocks honestly.
- **[Risk] Scope creep into US-105 auto-refresh** → Mitigation: only refresh after mutations (existing pattern); no periodic timer in this change.
- **[Trade-off] No dedicated resolve endpoint** → Acceptable; AC requires reuse of control-center capabilities.
- **[Trade-off] Fail-as-release is US-020 fact but console may not offer a deliberate “mark failed” control** → Acceptable; copy may mention fail as a releasing state; primary console actions remain publish now and cancel.

## Migration Plan

1. Approve this OpenSpec change → `/opsx-apply`.
2. EventModal + store navigation + Vitest; rebuild static console assets.
3. CURRENT-STATE note: US-104 implemented, not Story accepted; BL-037 remains open; US-105 untouched.
4. Deploy only with explicit approval; operator walkthrough + Visual DoD for Story accepted.
5. Rollback: revert console assets; no new metadata schema from this change.

## Open Questions

- None blocking. Exact button labels and residual-guard microcopy may be refined at apply if AC intent holds.
