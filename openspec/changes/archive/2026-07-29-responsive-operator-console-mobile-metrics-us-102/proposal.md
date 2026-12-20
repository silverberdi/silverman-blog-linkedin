## Why

US-100 compact session chrome and US-101 Tools overflow are implemented (not Story accepted), but on a phone the seven operational count cards still reflow into a tall stack (CSS: 7 → 4 → 2 → 1 columns) and force a long vertical gauntlet before Week/Month. **BL-036 / US-102** reflows mobile metrics so calendar-first supervision matches desktop usefulness without changing count meanings or focus-filter wiring.

## What Changes

- On a **narrow viewport**, reflow the seven operational count cards so they MUST NOT force a long vertical gauntlet before Week/Month content (denser strip, collapsible summary, or equivalent — desktop MAY keep the current 7-column strip).
- Keep **metric focus navigation** (tap a count to focus/filter via existing `navigateMetricFocus` / `MetricFocusKey` wiring) available after the mobile reflow.
- Keep count **labels and semantics honest** to US-083 vocabulary: Scheduled ≠ Live on LinkedIn; Live recently ≠ blog Published on blog; pending ≠ LinkedIn API published.
- Preserve US-100 `AccountMenu` and US-101 Tools overflow + quiet enablement chip — do not redesign session or header chrome.
- Add Vitest for narrow-viewport metrics reflow + focus navigation; update CURRENT-STATE for implemented US-102 chrome only (not Story accepted).

### Goals (US-102 acceptance criteria)

1. On a narrow viewport, the seven operational count cards MUST NOT force a long vertical gauntlet before Week/Month content (reflow, denser strip, collapsible summary, or equivalent — desktop may keep the current strip).
2. Metric focus navigation (tap a count to focus/filter) remains available after the mobile reflow.
3. Counts remain honest to US-083 vocabulary (Scheduled ≠ Live on LinkedIn; Live recently ≠ blog Published on blog).
4. The outcome is visible and understandable to the intended user.
5. Failures or blocked states are clearly communicated.
6. Existing completed work is not duplicated or unintentionally changed (count meanings and filter wiring preserved; no publish pipeline changes).

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-100** | Session chrome redesign — AccountMenu MUST remain; do not restore permanent educational strip |
| **US-101** | Header Tools menu redesign — Tools overflow + quiet enablement chip MUST remain |
| **Auth / topology** | Auth allowlist / operator JWT / tunnel topology changes |
| **Publication flag** | Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` |
| **n8n** | Execute Command |
| **Publish pipeline** | Count meaning changes; publish/queue/schedule semantics |
| **Story accepted** | Marking US-102 Story accepted or BL-036 closed by this propose |

## Capabilities

### New Capabilities

<!-- None — mobile metrics reflow extends the existing supervision console capability. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require narrow-viewport operational count strip reflow so seven cards do not force a long vertical gauntlet before Week/Month; preserve metric focus navigation and US-083 honest count labels; desktop strip MAY remain; preserve US-100 AccountMenu and US-101 Tools overflow.

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** Primary hotspots `StatusSummary.tsx` (count chips + `navigateMetricFocus`), `console.css` (`.count-strip` / `.count-chip` responsive rules — today 7-col desktop, then 4 / 2 / 1 on narrower breakpoints), and existing `MetricFocusKey` / store focus-filter wiring (preserve semantics). Optional small collapsible summary control if denser strip alone is insufficient.
- **Worker / APIs:** None expected — presentation-only; no new routes; no count-derivation or auth-contract change.
- **Tests:** New Vitest for narrow-viewport metrics reflow + focus navigation; keep US-083 honesty labels; do not weaken existing count-strip / metric-focus coverage.
- **Docs after apply:** CURRENT-STATE note that US-102 mobile metrics chrome is implemented (not Story accepted); progress-checklist may mark work started / demonstrated only when outcomes are shown — do **not** mark Story accepted or BL-036 closed.
- **Out of scope code:** US-100 session chrome redesign, US-101 Tools menu redesign, auth/JWT/tunnel, publication-flag mutation, publish pipeline / count meanings.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-036** | Parent epic — Polish Operator Console Shell for Daily Use |
| **US-100** | Prerequisite implemented (compact session chrome) — preserve AccountMenu; not reopened |
| **US-101** | Prerequisite implemented (Tools overflow + quiet enablement) — preserve; not reopened |
| **US-102** | **In scope** — Responsive Operational Metrics for Mobile (this change) |
| **US-083** | Vocabulary honesty preserved (Scheduled / Live recently labels and meanings) |
| **BL-035** | Prerequisite closed — Google + front-only UI preserved, not reopened |
