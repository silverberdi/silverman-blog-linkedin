## Why

Authority Manager already surfaces incomplete/stale article signals in Action Inbox (US-107) and Artículos attention (US-108), and Sistema names a Recovery Center placeholder next to LinkedIn Health (US-110)—but the operator still cannot inspect last-valid-stage or safely resume/repair/clear-stale-claim/cancel recovery from the console. Those actions exist only as authenticated worker HTTP endpoints (BL-012 / US-031–US-032). **BL-038 / US-109** is the apply-order story after US-110 to expose Recovery Center depth so stuck articles are recoverable without SSH, scripts, or raw JSON—without implementing Calendar upgrades (US-111) or Drafts/Backlog depth (US-112), and without regressing LinkedIn Health.

## What Changes

- Replace the Sistema Recovery Center placeholder with a real **Centro de recuperación** that lists articles/campaigns classified from existing worker vocabulary as: incomplete, stale, retryable, repair-required, requeue-required, active non-stale processing, manual-intervention-required, or recovery-cancelled.
- Operator primary labels (Spanish): **Procesamiento detenido**, **Reintento disponible**, **Reparación requerida**, **Requiere reencolar**, **En proceso**, **Intervención manual requerida**, **Recuperación cancelada**. “Stale” appears only in advanced technical details; primary copy says processing stopped/delayed and whether recoverable.
- Inspect uses existing `GET /flow-a/incomplete-campaign-recovery/{campaign_id}` and displays last valid stage, recommended recovery action, reason, summary, next stage when known, and recent attempts (newest readable; technical fields secondary).
- Mutating actions are explicit, confirmation-gated, and default to preview/dry-run when global dry-run is active: resume, repair (including allowlisted `clear_stale_execution_claim` when eligible), and cancel recovery — via existing POST endpoints only.
- Refuse or hide unsafe actions when the backend reports non-stale processing, ambiguous evidence, cancelled recovery, or ineligible state; explain the next safe step.
- Dry-run vs commit is clear before and after every mutating recovery operation; stronger confirmation for destructive/irreversible choices (especially cancel).
- Each list/detail item answers: affected article, why stuck, risk, recommended action, what happens if committed.
- MUST NOT invent stage success, move files from the browser, edit raw JSON, bypass recovery cancellation, or bypass claim/stale/idempotency rules; no new recovery taxonomy (reuse BL-012 / flow-a operational queue vocabulary).
- Wire US-107 `sistema_recovery` / Artículos “Abrir Recovery Center” destinations to real Recovery Center depth (focus/select campaign when ID técnico evidenced).
- Successful mutation refreshes Action Inbox, Article detail, Calendar/LinkedIn views where affected, and System health without a full page reload.
- Prefer existing recovery HTTP endpoints; additive aggregation **only if strictly necessary** for a trustworthy candidate list.
- Preserve US-106 language/nav, US-107 Action Inbox, US-108 Artículos, US-110 LinkedIn Health (additive alongside Health), US-083 honesty, Google/JWT auth.
- Evidence: backend/API contract tests if a new aggregation endpoint is added; frontend tests for each recovery class/action, dry-run/commit confirmation, blocked-action cases; Story accepted still requires operator walkthrough with at least one retryable and one blocked fixture.

### Goals (US-109 acceptance criteria)

1. Sistema (or dedicated Recovery Center area) lists recovery-class candidates using existing worker classifications (no invented taxonomy).
2. Operator labels match the Spanish set above; “stale” only in advanced technical details.
3. Inspect via existing incomplete-campaign recovery inspect; show last valid stage, recommended action, reason, summary, next stage when known, recent attempts.
4. Mutating actions: resume, repair, clear stale claim when eligible, cancel — confirmation-gated; default preview/dry-run when global dry-run active.
5. Hide/refuse unsafe actions with next-safe-step explanation for non-stale processing, ambiguity, cancelled recovery, ineligible.
6. Dry-run vs commit clear before and after every mutating recovery operation; attempt history visible after inspect and mutations.
7. No browser file moves, raw JSON edits, invented stage success, cancel bypass, or claim/stale/idempotency bypass.
8. Successful mutation refreshes Inbox, Article detail, Calendar/LinkedIn where affected, and System health without full reload.
9. UX risk/recommended-action framing; stronger confirmation for destructive/irreversible choices.
10. Wire `sistema_recovery` / Artículos recovery destinations to real depth; preserve US-106–US-108, US-110 Health, honesty, auth.
11. Evidence: Vitest (+ API contract tests only if aggregation added); operator walkthrough still required for Story accepted.

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-111** | Calendar operational upgrades (month agenda, coexistence polish) |
| **US-112** | Drafts IA / Backlog deep list/detail workflows |
| **Enablement mutation** | Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` |
| **Taxonomy invention** | New recovery classification values beyond BL-012 / operational-queue vocabulary |
| **Browser ownership** | File moves, raw JSON edits, or reclaim outside allowlisted repair actions |
| **Backend renames** | `campaign_id` format, cadence/sequence/density rule changes, SoT schema renames |
| **Public worker** | Exposing worker API publicly; Cloudflare / auth topology changes |
| **n8n** | Execute Command (ADR-0001); workflow activation; background publish cron |
| **LinkedIn API recovery** | BL-008 publication retry/requeue as primary Recovery Center path (inspect may link elsewhere when relevant) |
| **Reopen/uncancel** | Uncancel after recovery cancel (no such worker endpoint) |
| **Health regression** | Removing or weakening US-110 LinkedIn Health on Sistema |
| **Story accepted** | Marking US-109 / BL-038 Story accepted or closed by propose alone |

## Capabilities

### New Capabilities

<!-- None — Recovery Center is an Authority Manager operator surface extending the existing supervision console over BL-012 worker recovery. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require a Recovery Center on Sistema (alongside preserved LinkedIn Health) that lists incomplete/stuck articles using existing BL-012 / operational-queue recovery vocabulary with Spanish operator labels; inspect via existing incomplete-campaign recovery; confirmation-gated resume/repair/clear-stale-claim/cancel with dry-run vs commit honesty; refuse unsafe actions with next-safe-step copy; wire Action Inbox `sistema_recovery` and Artículos recovery destinations to real depth; refresh related surfaces after successful mutation without full page reload; forbid invented taxonomy, browser file moves, raw JSON edits, and claim/cancel bypasses.

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** Replace `sistema-recovery-placeholder` with Recovery Center list/detail/actions; typed client for existing inspect/resume/repair/cancel; view-model mapping classifications → operator labels; confirmation + dry-run UX; focus flags for inbox/Artículos deep-links (parallel to `sistemaHealthFocus`); refresh hooks after applied mutations; preserve LinkedIn Health panel.
- **Worker / APIs:** Prefer **no new routes**. Consume existing `/flow-a/incomplete-campaign-recovery/*`. Candidate list from existing console signals (schedule/pending issues, Artículos `requires_recovery`, optionally operational-status if already pairable). Additive read-only list/aggregation endpoint only if apply proves those sources insufficient — then backend contract tests required.
- **Tests:** New Vitest (e.g. `us109.*`) for each recovery class/label, inspect display, each mutating action dry-run/commit confirmation, blocked-action cases, destination wiring, Health still present; update US-106/US-107/US-108/US-110 tests that still expect Recovery placeholder-only. Explicit note: Story accepted still needs operator walkthrough with ≥1 retryable and ≥1 blocked fixture.
- **Docs after apply:** CURRENT-STATE note that US-109 Recovery Center is implemented (not Story accepted until walkthrough); progress-checklist may mark work started / demonstrated only when outcomes are shown.
- **Out of scope code:** US-111 Calendar upgrades, US-112 Drafts/Backlog deep workflows, enablement toggles, n8n activation, LinkedIn Health rewrite.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-038** | Parent epic — Modernize Silverman Authority Manager Into a Real Operational Console |
| **US-109** | **In scope** — Expose Recovery Center for Stuck or Incomplete Articles (this change) |
| **US-106 / US-107 / US-108 / US-110** | Prerequisites (implemented; preserve nav, Inbox, Artículos, LinkedIn Health) — not reopened |
| **US-111 / US-112** | Later apply-order stories — out of scope |
| **BL-012 (US-031/US-032)** | Historical worker recovery contract reused — not reopened; no new taxonomy |
