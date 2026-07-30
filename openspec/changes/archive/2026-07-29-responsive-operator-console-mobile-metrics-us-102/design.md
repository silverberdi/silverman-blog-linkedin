## Context

US-100 compact session chrome and US-101 Tools overflow + quiet enablement chip are implemented (not Story accepted). CURRENT-STATE records US-102 not started. `StatusSummary.tsx` still renders seven tall `.count-chip` buttons in `.count-strip`; `console.css` cascades `repeat(7)` → `repeat(4)` (@1180) → `repeat(2)` (@860) → `repeat(1)` (@520). On a ~375px phone that single-column stack (≈5rem min-height per chip) forces a long vertical gauntlet before Week/Month. Metric focus via `navigateMetricFocus(MetricFocusKey)` and US-083 labels (Scheduled / Live recently) are already correct — only presentation height is wrong. Presentation-only — no worker route, count-derivation, or auth-contract change.

Authority: US-102 ACs (`docs/product/user-stories.md`); BL-036 (`docs/product/backlog.md`); apply order US-100 → US-101 → US-102. Glossary: Scheduled ≠ Live on LinkedIn; Live recently ≠ blog Published on blog; pending ≠ LinkedIn API published.

## Goals / Non-Goals

**Goals:**

- Narrow viewport: seven operational counts MUST NOT force a long vertical gauntlet before Week/Month (denser strip, collapsible summary, or equivalent).
- Metric focus navigation remains available after reflow (same `MetricFocusKey` / store wiring).
- Count labels/hints stay US-083 honest; count meanings unchanged.
- Desktop MAY keep the current 7-column strip.
- Preserve US-100 `AccountMenu` and US-101 Tools overflow + quiet enablement chip.
- Vitest for narrow-viewport reflow + focus navigation; CURRENT-STATE update for implemented US-102 only (not Story accepted).

**Non-Goals:**

- US-100 session chrome redesign; US-101 Tools menu redesign.
- Auth allowlist / JWT / tunnel; `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` mutation; n8n Execute Command.
- Publish pipeline / count meaning / filter-semantics changes.
- Marking US-102 / BL-036 Story accepted by implementation alone.

## Decisions

### D1 — Prefer denser compact strip on narrow viewports; collapsible only if still too tall

**Choice:** At the console’s existing mobile breakpoint band (≤860px, and especially ≤520px where today’s CSS forces one column), stop cascading to a single full-height card column. Present the seven counts as a **denser compact strip**:

- Reduce chip padding / min-height on narrow viewports so chips read as compact metric controls, not tall cards.
- Prefer a **single horizontal row** with `overflow-x: auto` (or an equivalently compact ≤2-row grid that never uses `grid-template-columns: 1fr` for all seven), so Week/Month appears near the top of the first viewport after header chrome.
- Keep all seven controls as buttons with existing `data-testid`s (`count-strip`, `count-<key>`) and `onClick → navigateMetricFocus(def.key)`.
- Desktop wide layout (current `repeat(7, …)`) MAY remain unchanged.

If after densifying, measured first-paint still buries Week/Month behind more than ~two compact metric rows on a ~375×667 class viewport, add a **collapsible Metrics disclosure** (default collapsed on narrow) that shows a one-line summary (e.g. non-zero actionable counts + expand control) and expands to the denser strip. Do not invent a second count model.

**Why:** AC1 allows reflow / denser strip / collapsible / equivalent; denser strip preserves at-a-glance triage without an extra tap for the common case; collapsible is the escape hatch if height budget still fails.

**Alternatives considered:** Keep 2-col tall cards only (still a gauntlet on 375px); collapse metrics into the Tools menu (rejected — metrics are primary triage, not secondary tools); redesign desktop strip (out of scope — desktop MAY keep current strip).

### D2 — Preserve MetricFocusKey wiring and chip testids

**Choice:** Do not change `MetricFocusKey`, `navigateMetricFocus`, `itemMatchesMetric`, or count derivation. Keep `COUNT_DEFS` labels/hints (Scheduled; Live recently with “not … blog Published on blog”). Preserve `data-testid="count-strip"` and `data-testid="count-${key}"`. If a collapsible wrapper is added, put the disclosure trigger on a new testid (e.g. `metrics-mobile-toggle`) and keep chips reachable when expanded (and, if collapsed summary includes actionable tap targets, those MUST call the same `navigateMetricFocus`).

**Why:** AC2 + AC6 — focus navigation and count meanings must survive reflow; stable testids minimize churn in `us040e` / related suites.

**Alternatives considered:** New chip testids only (unnecessary churn); hide chips behind Filters modal (violates existing “metric chips MUST NOT require the Filters modal to apply focus”).

### D3 — CSS-first; StatusSummary markup only when disclosure needs it

**Choice:** Prefer solving the gauntlet in `console.css` (override the ≤520px `1fr` rule and densify `.count-chip` under the mobile media queries). Touch `StatusSummary.tsx` only if a collapsible summary/disclosure requires markup (details/summary or equivalent button + panel). Do not touch `AppShell` session/Tools chrome.

**Why:** Smallest coherent diff; isolates US-102 from US-100/US-101 surfaces.

### D4 — Frontend-only; honesty vocabulary unchanged

**Choice:** No worker changes. No changes to operational count formulas. Labels remain Scheduled (not Live on LinkedIn) and Live recently (not blog Published on blog). Do not mutate publication enablement.

**Why:** AC3 + out-of-scope publish pipeline; HTTP worker boundary unchanged (n8n still HTTP-only per ADR-0001 — irrelevant to this UI-only change except as preserved constraint).

### D5 — Vitest at ~375 width; assert reflow + focus, not pixel perfection

**Choice:** Add `us102.mobile-metrics.test.tsx` (or equivalent) that sets `window.innerWidth` to ~375 (existing console pattern), loads data so `count-strip` appears, asserts Week (or Month) is reachable without requiring a long single-column card stack (e.g. strip has compact/mobile class or disclosure; chips not laid out as seven stacked full-height cards via CSS class contract / DOM structure), and clicking a count (e.g. blocked / pending) still invokes focus navigation (filter cue / calendar stay). Assert Scheduled and Live recently labels remain. Keep AccountMenu + Tools trigger present when authenticated fixtures are used if the test mounts full `App`.

**Why:** Matches US-040G/US-083 viewport evidence style; AC1–AC3 testable without visual regression tooling.

### D6 — Docs and product status language

**Choice:** After apply, CURRENT-STATE notes US-102 mobile metrics chrome **implemented** (not Story accepted). Progress checklist may mark work started / demonstrated only when outcomes shown. Do not mark Story accepted or BL-036 closed.

**Why:** Matches US-100/US-101 gate discipline.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Horizontal scroll discoverability | Visible chips + subtle overflow; optional hint in meta line; Vitest covers focus via chip click |
| Collapsible hides actionable counts | Default denser strip first; if collapsed, surface non-zero blocked/failed in summary |
| Accidental US-100/US-101 regression | Spec + tasks forbid AccountMenu / Tools redesign; keep those tests green |
| Count meaning drift | Do not edit COUNT_DEFS semantics or store metric matchers |
| Story accepted marked early | Propose/tasks forbid; checklist remains operator-owned |
| CSS-only tests brittle | Assert structural contracts (classes/testids/focus behavior), not computed pixel heights alone |

## Migration Plan

1. Approve propose → `/opsx-apply` (frontend CSS ± StatusSummary + Vitest).
2. Deploy separated UI image when operator requests.
3. `/opsx-verify` → implementation commit → sync → archive (separate approvals).
4. Operator walkthrough on phone / narrow viewport before Story accepted.

Rollback: revert UI build; no data migration; auth/enablement/count contracts unchanged.

## Open Questions

None — ACs are complete; denser-strip-first with collapsible escape hatch is sufficient to apply.
