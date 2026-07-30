## 1. Inspect and baseline

- [x] 1.1 Re-read US-101 ACs, this change’s proposal/design/delta spec, and hotspots `AppShell.tsx` (`app-controls`, Gap/Content backlog/Flow B peer buttons, `enablement-chip`), `console.css` (`.app-controls` / mobile full-width button rules / `.enablement-chip`), and `AccountMenu` (preserve US-100) — confirm no worker/auth-contract work is needed.
- [x] 1.2 Inventory Vitest entry points that click `header-gap-settings-btn`, `header-content-backlog-btn`, `header-flow-b-drafts-btn`, or assert `enablement-chip` / `affordance-nav` layout (e.g. `us076`, `us049`, `us050`, `us080`, `us040h`, `us040e`) so they can open Tools/More first and keep modal capability assertions, not weaken them.

## 2. Collapse secondary header actions

- [x] 2.1 Add overflow / More / Tools menu (AccountMenu-patterned) in the app bar that opens Gap settings, Content backlog, and Flow B drafts modals via existing AppShell open-state setters; preserve stable open-control testids on menu items.
- [x] 2.2 Remove Gap settings, Content backlog, and Flow B drafts as permanent peer header buttons; keep Week/Month, Filters, Refresh, and dry-run vs commit immediately visible.
- [x] 2.3 Quiet long enablement / publish-guard prose (short chip + tooltip and/or Tools menu detail) so it does not permanently occupy a large header chunk; do not restore a full-width enablement banner; do not mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.
- [x] 2.4 Keep env badge (`deployment-environment-badge`) visible in brand lockup; preserve US-100 `AccountMenu` and action-required session strip behavior (do not restore permanent educational authenticated strip).
- [x] 2.5 Update `console.css` so secondary actions are not a permanent full-width peer button row on mobile; do not reflow StatusSummary (US-102).

## 3. Tests and docs

- [x] 3.1 Add Vitest for primary vs secondary header affordances: primary controls visible without menu; secondary only via Tools/More; each secondary modal still opens; enablement prose quiet/on-demand; env badge present without educational session strip; AccountMenu still present when authenticated.
- [x] 3.2 Update existing modal/entry Vitest flows to open Tools/More before secondary actions; keep capability assertions intact.
- [x] 3.3 Update `docs/CURRENT-STATE.md` to note US-101 header menus implemented (not Story accepted; US-102 still open; US-100 chrome preserved). Do not mutate RUNTIME-STATE unless live flags change (they should not).
- [x] 3.4 Update `docs/product/progress-checklist.md` / user-story status only for gates actually demonstrated (e.g. work started / outcome demonstrated) — do **not** mark Story accepted or BL-036 closed.

## 4. Verify and business validation

- [x] 4.1 Run targeted Vitest for touched console tests; `git diff --check`; secrets audit on new/modified files.
- [x] 4.2 Confirm scope freeze: no US-100 educational strip restoration, no US-102 metrics reflow, no worker route/auth allowlist/JWT/tunnel changes, no `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` mutation, no n8n Execute Command.
- [x] 4.3 Business validation: authenticated desktop (and spot-check mobile) shows scannable primary header with secondary actions in Tools/More, quiet enablement, env badge + AccountMenu intact; leave Story accepted unchecked pending operator walkthrough.
