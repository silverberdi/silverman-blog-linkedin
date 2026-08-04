## Context

See proposal.md — Why. After US-106 / US-107 / US-108 / US-110, Authority Manager has seven primary work areas, Action Inbox (including `sistema_recovery` → Sistema), Artículos with “Abrir Recovery Center”, and Sistema with a real LinkedIn Health panel plus a Recovery Center **placeholder** that explicitly refuses resume/repair/cancel. Incomplete-campaign recovery already exists on the worker (BL-012 / US-031–US-032).

Existing reusable inputs:

| Source | Already in console client? | Role for US-109 |
|--------|----------------------------|-----------------|
| `GET /flow-a/incomplete-campaign-recovery/{campaign_id}` | **No** typed client yet | Inspect SoT (last_valid_stage, taxonomy, attempts, cancel) |
| `POST .../resume`, `.../repair`, `.../cancel` | **No** | Mutating recovery; `dry_run` supported |
| Repair `clear_stale_execution_claim` | Worker allowlist | Clear stale claim when eligible — not a separate route |
| Schedule / pending issues + Artículos `requires_recovery` | Yes | Candidate list seeds (same signals as Action Inbox incomplete items) |
| Action Inbox `sistema_recovery` | Yes | Destination must mount real Recovery + optional `campaignId` focus |
| Artículos `openRecovery` | Yes (Sistema only) | Focus Recovery + select campaign |
| LinkedIn Health panel | Yes (US-110) | Preserve; Recovery additive |
| Global dry-run console pattern | Yes (other mutations) | Default preview when dry-run active |
| `GET /flow-a/operational-status` | **No** | Optional enrichment for stale/blocked/in-progress counts — only if list seeds insufficient |

Authority: US-109 ACs (`docs/product/user-stories.md`); BL-038 apply order US-110 → **US-109** → US-111; CURRENT-STATE — US-106 + US-107 + US-108 + US-110 implemented (Vitest), US-109 not started.

## Goals / Non-Goals

**Goals:**

- Replace Sistema Recovery placeholder with list + inspect + confirmation-gated mutations over existing recovery HTTP.
- Map BL-012 / queue vocabulary to Spanish operator labels; keep “stale” in technical details only.
- Wire inbox / Artículos destinations with focus+select; refresh related surfaces after applied mutations.
- Preserve LinkedIn Health; Vitest for classes/actions/dry-run/blocked; Story accepted still needs walkthrough.

**Non-Goals:**

- US-111 / US-112 product depth; enablement mutation; new recovery taxonomy; browser file moves / raw JSON edits; LinkedIn API publication recovery as primary path; reopen/uncancel; public worker exposure; n8n Execute Command.

## Decisions

### D1 — Primary mount: Sistema Recovery Center beside Health

**Choice:** Replace `sistema-recovery-placeholder` with a **Centro de recuperación** panel/section on Sistema, below or adjacent to LinkedIn Health. Do not remove or regress Health. Optional deep-link focus flag (e.g. `sistemaRecoveryFocus` + optional `selectedRecoveryCampaignId`) parallel to `sistemaHealthFocus`.

**Why:** US-109 allows Sistema or dedicated Recovery; inbox already routes `sistema_recovery` → `sistema`; Artículos already navigates to Sistema; matches US-110 additive-section pattern.

**Alternatives considered:** Separate primary nav item (rejected — BL-038 keeps Recovery under Sistema); replace Health with Recovery (forbidden regression).

### D2 — Candidate list via frontend aggregation; inspect for truth

**Choice:** Build recovery candidates from existing console-evidenced signals:

1. Schedule/pending issues already classified as incomplete/stale by Action Inbox heuristics
2. Artículos records with `requires_recovery` / Procesamiento detenido attention
3. Optional: campaign IDs passed from inbox/Artículos deep links even if not yet in the aggregated list

On select (and for deep-linked IDs), call inspect. List labels may use provisional mapping from issue/attention evidence; **authoritative** classification, recommended action, eligibility, and attempt history come from inspect (and from mutation responses after actions).

Do **not** invent candidates without evidence. Empty state when none evidenced.

**Why:** Prefer existing endpoints; inspect is the normative SoT for recovery decisions; matches US-107/US-108/US-110 aggregation discipline.

**Alternatives considered:** New `/flow-a/incomplete-campaign-recovery` list endpoint first (deferred unless apply proves seeds + inspect insufficient); calling operational-status for every open (optional later enrichment only).

### D3 — Operator label mapping (normative UI classes)

**Choice:** Stable English kebab test ids + Spanish primary labels:

| UI class / evidence | Primary label | Notes |
|---------------------|---------------|-------|
| incomplete / stopped without finer class | **Procesamiento detenido** | Default stuck framing |
| `retryable` / recommended `resume` | **Reintento disponible** | |
| `repair_required` / recommended `repair` | **Reparación requerida** | |
| `requeue_required` / recommended `requeue` | **Requiere reencolar** | Resume hidden; explain explicit requeue |
| active non-stale `processing` | **En proceso** | Mutations refused |
| `manual_intervention_required` | **Intervención manual requerida** | |
| `flow_a_recovery.cancelled` / recommended `cancel_recovery` | **Recuperación cancelada** | Resume/repair hidden |
| stale claim (technical) | Primary: **Procesamiento detenido** (or Reintento/Reparación when inspect says so) | Show “stale” / claim details only in advanced technical block |

Never “expired campaign.” Prefer inspect’s `recovery_classification` + `recommended_recovery_action` + `recovery_cancel` over heuristics once inspect returns.

**Why:** Matches US-109 AC label list; deterministic Vitest.

### D4 — Typed recovery client + dry-run confirmation UX

**Choice:** Add typed API methods for inspect/resume/repair/cancel using the same authenticated console→worker pairing as other Flow A reads/mutations. Mutation UI:

1. Show recommended action + risk + commit effect summary from inspect
2. Confirmation dialog; cancel uses stronger irreversible wording
3. When global dry-run is on, default `dry_run=true`; operator must explicitly opt into commit when policy allows
4. After response, surface `dry_run` / outcome / summary; re-inspect for attempt history
5. On applied success: `refreshAll` (quiet) so Inbox, Artículos, Calendar/LinkedIn, Health refresh without full reload

Clear stale claim = repair with `repair_action: "clear_stale_execution_claim"` only when inspect/eligibility indicates it; never a browser-side claim clear.

**Why:** Worker already owns gates; console must not bypass them.

**Alternatives considered:** Auto-commit without confirmation (rejected); inventing a fifth mutation verb outside worker allowlist (forbidden).

### D5 — Unsafe action gating from inspect/mutation outcomes

**Choice:** Derive enabled actions from inspect:

- cancelled → only show status / history; no resume/repair; no uncancel
- active non-stale processing / `manual_intervention` → hide/disable resume/repair; explain wait or ops next step
- `requeue` → hide resume; explain explicit requeue path (link Artículos/docs — do not silent-requeue)
- `repair` → offer allowlisted repair actions that inspect/eligibility supports; refuse others
- `resume` → offer resume with dry-run default
- ambiguous evidence → refuse mutations that would invent truth; explain repair/manual next step

If a mutation returns blocked, keep item selected, show reason + next safe step, refresh history from response/inspect.

**Why:** Mirrors BL-012 fail-closed contract in the UI.

### D6 — Destination wiring

**Choice:**

- `InicioActionInbox` `sistema_recovery`: set `sistemaRecoveryFocus`, optional `selectedRecoveryCampaignId` from `dest.campaignId`, navigate Sistema
- Artículos `openRecovery`: same focus + selected campaign from current article ID técnico
- Sistema effect: scroll to Recovery panel; select candidate / trigger inspect for focused ID

**Why:** Closes US-107/US-108 destination honesty for Recovery (parallel to Health focus).

### D7 — Additive worker list endpoint only if blocked

**Choice:** Default = no new worker routes. If apply proves candidate coverage is materially incomplete (e.g. stuck campaigns never appear in schedule/pending/Artículos seeds), pause and add a **read-only** additive list helper under a task gate — with contract tests — still no taxonomy invention and no mutation shortcuts.

**Why:** Proposal preference; keep US-109 independently verifiable without reopening BL-012.

### D8 — Test strategy

**Choice:** New `us109.*.test.tsx` (+ pure mapper unit tests) covering: each label/class; inspect field rendering; resume/repair/clear-stale/cancel confirmation; dry-run default vs commit; blocked cases (processing, cancelled, ambiguous, requeue); inbox + Artículos destination focus; Sistema still shows Health; placeholder gone. Update US-106/US-107/US-108/US-110 tests that expect Recovery placeholder-only. Tasks/CURRENT-STATE note: Story accepted still requires operator walkthrough with ≥1 retryable and ≥1 blocked fixture.

**Why:** Matches BL-038 evidence pattern and US-109 AC evidence clause.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Candidate list misses stuck campaigns not in schedule/pending seeds | Deep-link inspect by campaign ID always works; optional operational-status enrichment or gated additive list endpoint if gaps proven |
| JWT vs API-key on recovery endpoints | Reuse existing operator-UI API pairing used by other authenticated Flow A mutations; do not embed worker API keys in the browser |
| Operator confuses LinkedIn publication recovery with Flow A incomplete recovery | Copy scopes Recovery Center to article/pipeline recovery; link LinkedIn failures to Health/publication detail |
| Dry-run global flag interaction surprises | Explicit mode badge before/after every mutation; mirror existing console mutation patterns |
| Cancel irreversible without reopen | Stronger confirmation; post-cancel UI explains blocked resume/repair |
| Scope creep into US-111/US-112 | No calendar/drafts/backlog depth in this change |
| Health regression | Keep Health panel; Vitest asserts Health still present |

## Migration Plan

1. Implement frontend Recovery Center + recovery API client behind existing separated UI build.
2. No Docker/worker contract change expected unless additive list endpoint is gated in; redeploy operator UI overlay when applying on `192.168.0.194` (explicit deploy approval later).
3. Rollback: revert UI build; worker recovery endpoints unchanged.
4. After apply: update CURRENT-STATE (implemented, not Story accepted); progress-checklist only for demonstrated outcomes.

## Open Questions

None blocking propose — JWT/pairing access to incomplete-campaign recovery from the console MUST be verified at apply start (same pattern as other Flow A authenticated calls). If blocked, resolve via existing operator-UI API pairing before inventing a new public route.
