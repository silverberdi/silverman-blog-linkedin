## 1. Recovery API client and candidate model

- [x] 1.1 Verify console→worker auth can call existing incomplete-campaign recovery inspect/resume/repair/cancel (same operator JWT / pairing pattern as other Flow A authenticated calls); if blocked, resolve via existing operator-UI API pairing—do not embed API keys in frontend; do not invent a public route
- [x] 1.2 Add typed client + types for `GET /flow-a/incomplete-campaign-recovery/{campaign_id}` and `POST` resume / repair / cancel (including `dry_run`, allowlisted `repair_action`, secret-safe response fields only)
- [x] 1.3 Implement frontend recovery aggregator (`recoveryCenter` model) that seeds candidates from existing schedule/pending incomplete issues + Artículos `requires_recovery` / Procesamiento detenido attention (+ deep-linked campaign IDs), without inventing classifications
- [x] 1.4 Map inspect/`recovery_classification`/`recommended_recovery_action`/`recovery_cancel` (+ provisional seeds) to Spanish operator labels and UI classes per design D3; keep “stale” in advanced technical details only; never “expired campaign”
- [x] 1.5 Derive enabled/disabled mutating actions from inspect outcomes (resume, repair including `clear_stale_execution_claim` when eligible, cancel) and refuse/hide unsafe actions with next-safe-step copy for non-stale processing, ambiguous evidence, cancelled recovery, requeue-required, ineligible
- [x] 1.6 Only if schedule/pending/Artículos seeds cannot surface required recovery candidates without inventing truth: pause and document before any additive read-only worker list helper — default is no new worker routes; if added, include backend contract tests — **N/A: existing seeds + inspect sufficient; no new worker routes**

## 2. Recovery Center UI on Sistema

- [x] 2.1 Replace Sistema Recovery placeholder with Centro de recuperación list/detail (LinkedIn Health remains present and functional—no Health regression)
- [x] 2.2 List candidates with affected article, why stuck, risk, recommended action, and commit-effect framing when evidenced; honest empty state when none
- [x] 2.3 Inspect selected candidate via existing inspect endpoint; show last valid stage, recommended action, reason, summary, next stage when known, recent attempts (newest readable; technical fields secondary)
- [x] 2.4 Confirmation-gated mutations: resume, repair (incl. clear stale claim when eligible), cancel; stronger confirmation for cancel/irreversible; default preview/dry-run when global dry-run active; dry-run vs commit clear before and after
- [x] 2.5 MUST NOT invent stage success, move files from browser, edit raw JSON, bypass cancellation, or bypass claim/stale/idempotency; no new recovery taxonomy
- [x] 2.6 On applied mutation success: re-inspect + `refreshAll` (quiet) so Action Inbox, Article detail, Calendar/LinkedIn where affected, and System health update without full page reload
- [x] 2.7 Mobile/narrow: primary stuck status + recommended/next-safe-step above technical details; preserve US-106 nav and dark theme

## 3. Action Inbox and Artículos destination wiring

- [x] 3.1 Update `sistema_recovery` inbox destinations to open Sistema and focus the real Recovery Center (not placeholder unfinished copy); select/highlight by campaign ID when evidenced
- [x] 3.2 Update Artículos “Abrir Recovery Center” to open real Recovery Center and select/highlight the article’s ID técnico when evidenced (navigation alone MUST NOT mutate recovery)
- [x] 3.3 Add store focus flags (e.g. `sistemaRecoveryFocus` + selected recovery campaign id) parallel to Health focus wiring

## 4. Tests and regression

- [x] 4.1 Add Vitest `us109.*` covering: each recovery class/label mapping; inspect field rendering; resume / repair / clear-stale-claim / cancel confirmation paths; dry-run default vs commit honesty; blocked-action cases (processing, cancelled, ambiguous, requeue); inbox + Artículos destination focus; Sistema still shows LinkedIn Health; Recovery placeholder gone
- [x] 4.2 Update US-106/US-107/US-108/US-110 tests that still assert Recovery placeholder-only unfinished scaffolding without weakening Health/nav/language/inbox/Artículos assertions
- [x] 4.3 If additive aggregation endpoint was added (1.6), add backend/API contract tests; otherwise N/A — **N/A**
- [x] 4.4 Run targeted console Vitest for touched suites; fix warnings attributable to this change; `git diff --check` clean on touched paths

## 5. Docs and business validation

- [x] 5.1 Update `docs/CURRENT-STATE.md` to note US-109 Recovery Center implemented (Vitest); explicitly state Story accepted still requires operator walkthrough with at least one retryable and one blocked fixture; no RUNTIME-STATE change unless live flags change (none expected)
- [x] 5.2 Update `docs/product/progress-checklist.md` / `docs/product/user-stories.md` only for demonstrated gates (work started / outcome demonstrated when shown); do not mark Story accepted or BL-038 closed from code alone
- [x] 5.3 Business validation note: US-109 independently verifiable; US-111 / US-112 not implemented; LinkedIn Health preserved; enablement not mutated; no new recovery taxonomy; operator walkthrough remains the Story accepted gate beyond Vitest
