## Why

After US-100 compact account chrome, the authenticated header still crowds operators with peer-level full-width buttons on mobile (Gap settings, Content backlog, Flow B drafts) plus long publish-guard prose beside primary Week/Month, Filters, Refresh, and dry-run controls. **BL-036 / US-101** collapses secondary actions into an overflow menu and quiets enablement copy so Week/Month supervision stays scannable without losing modal reachability.

## What Changes

- Keep **primary** header affordances immediately visible: Week/Month, Filters, Refresh, and dry-run vs commit (or an equally clear primary safety control).
- Collapse **secondary** actions (at minimum Gap settings, Content backlog, Flow B drafts) into an overflow / More / Tools menu (or equivalent) — not a permanent peer row of full-width buttons on mobile.
- Quiet or move long enablement / publish-guard prose to chip, menu detail, or tooltip — MUST NOT permanently occupy a large header chunk after login.
- Keep the **env badge** (UAT/prod pairing) visible without restoring the US-100 educational session banner.
- Preserve **US-100** compact account chrome; do not restore a permanent educational session strip.
- Preserve modal capabilities (Gap settings, Content backlog, Flow B drafts remain reachable from the overflow menu).
- Add Vitest for primary vs secondary header affordances; update CURRENT-STATE for implemented US-101 chrome only (not Story accepted).

### Goals (US-101 acceptance criteria)

1. Primary header affordances remain immediately visible: Week/Month, Filters, Refresh, and dry-run vs commit (or an equally clear primary safety control).
2. Secondary actions (at minimum Gap settings, Content backlog, Flow B drafts) are reached from an overflow / More / Tools menu (or equivalent), not as a permanent peer row of full-width buttons on mobile.
3. Long enablement / publish-guard prose is quiet or on-demand (chip, menu detail, or tooltip) — MUST NOT permanently occupy a large header chunk after login.
4. Env badge (UAT/prod pairing) remains visible without requiring the educational session banner from US-100.
5. The outcome is visible and understandable to the intended user.
6. Failures or blocked states are clearly communicated.
7. Existing completed work is not duplicated or unintentionally changed (modal capabilities remain reachable; no n8n Execute Command; publication enablement semantics unchanged).

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-100** | Session chrome redesign (already implemented; preserve compact account menu; do not restore permanent educational strip) |
| **US-102** | StatusSummary mobile metrics reflow |
| **Auth / topology** | Auth allowlist / operator JWT / tunnel topology changes |
| **Publication flag** | Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` |
| **n8n** | Execute Command |
| **Story accepted** | Marking US-101 Story accepted or BL-036 closed by this propose |

## Capabilities

### New Capabilities

<!-- None — header menu polish extends the existing supervision console capability. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require primary vs secondary header affordance separation — Week/Month, Filters, Refresh, and dry-run stay immediately visible; Gap settings, Content backlog, and Flow B drafts move behind overflow/More/Tools; quiet enablement/publish-guard prose; env badge remains without US-100 educational banner; preserve US-100 account chrome and modal reachability.

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** Primary hotspot `AppShell.tsx` (`app-controls`: Gap settings / Content backlog / Flow B drafts peer buttons; `enablement-chip`); CSS (`.app-controls`, mobile full-width button rules, `.enablement-chip`); optional small Tools/More overflow menu component patterned after `AccountMenu`; preserve `AccountMenu` / US-100 session chrome.
- **Worker / APIs:** None expected — presentation-only; no new routes; no auth or enablement mutation.
- **Tests:** New Vitest for primary-visible vs secondary-in-menu; update existing tests that click `header-gap-settings-btn` / `header-content-backlog-btn` / `header-flow-b-drafts-btn` / `enablement-chip` so they open the overflow path when needed (do not weaken modal capability assertions).
- **Docs after apply:** CURRENT-STATE note that US-101 header menus are implemented (not Story accepted until operator validation); progress-checklist may mark work started / demonstrated only when outcomes are shown — do **not** mark Story accepted or BL-036 closed.
- **Out of scope code:** US-100 session chrome redesign, US-102 StatusSummary reflow, auth/JWT/tunnel, publication-flag mutation.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-036** | Parent epic — Polish Operator Console Shell for Daily Use |
| **US-100** | Prerequisite implemented (compact session chrome) — preserve; not reopened |
| **US-101** | **In scope** — Collapse Secondary Header Actions Into Menus (this change) |
| **US-102** | Out of scope — deferred (apply order US-100 → US-101 → US-102) |
| **BL-035** | Prerequisite closed — Google + front-only UI preserved, not reopened |
| **US-040H / US-040L** | Quiet chip / Filters header modal patterns reused; meanings unchanged |
