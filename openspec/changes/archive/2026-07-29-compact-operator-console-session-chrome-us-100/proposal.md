## Why

After Google sign-in on Silverman Authority Manager, the console keeps a full-width authenticated **session strip** with long educational copy (ADR-0001, allowlist, pending/queued/cancelled/`flow_a_complete`/blog handoff ≠ LinkedIn API published). That chrome wastes viewport, does not help day-to-day supervision, and pushes the calendar down. Operators want compact account chrome like common consumer apps (avatar / account menu), not a permanent lecture banner. **BL-036 / US-100** productizes that polish now that BL-035 (Google + front-only UI) is Story accepted / closed.

## What Changes

- When session state is `authenticated`, **remove** the permanent full-width educational session strip as primary chrome; identity and clear-session / sign-out move into **compact account chrome** (avatar, initials, or equivalent account menu).
- Allow **brief post-login success feedback** via existing toast / short-lived notice that dismisses without hunting for a close control on a permanent banner.
- Keep **action-required** session states (`anonymous`, `expired`, `forbidden`, `service_unavailable`) unmistakable and operator-visible — they MUST NOT look like a successful idle session.
- Keep ADR-0001 / “pending ≠ LinkedIn API published” honesty **available on demand** (account menu detail, diagnostics, or equivalent) without dominating the first viewport after login.
- Preserve US-040D session vocabulary meanings, Google allowlist + operator JWT path, n8n API-key auth (ADR-0001), and LinkedIn enablement semantics.
- Add Vitest coverage for authenticated compact chrome vs action-required banners; update CURRENT-STATE / progress language only for demonstrated US-100 outcomes (do **not** mark Story accepted by propose alone).

### Goals (US-100 acceptance criteria)

1. When session state is `authenticated`, the UI MUST NOT keep a full-width educational session strip as permanent primary chrome.
2. Authenticated identity is reachable via compact control (avatar, initials, or equivalent account menu) including clear session / sign-out.
3. Brief post-login success feedback MAY use toast or short-lived notice; it MUST dismiss without operator hunting for a close control on a permanent banner.
4. Non-happy session states that require action (`anonymous`, `expired`, `forbidden`, `service_unavailable`) remain unmistakable and operator-visible — MUST NOT look like a successful idle session.
5. ADR-0001 / “pending ≠ LinkedIn API published” honesty remains available on demand or in diagnostics; it MUST NOT dominate the first viewport after login.
6. The outcome is visible and understandable to the intended user.
7. Failures or blocked states are clearly communicated.
8. Existing completed work is not duplicated or unintentionally changed (Google allowlist + operator JWT path, US-040D session vocabulary, n8n API-key path, LinkedIn enablement unchanged).

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-101** | Collapse secondary header actions (Gap settings, Content backlog, Flow B drafts) into menus |
| **US-102** | Responsive / mobile operational metrics reflow |
| **BL-037 / US-103–US-105** | Sequence / due-but-not-sent blockers; periodic schedule refresh |
| **Auth / topology** | Changing Google allowlist, operator JWT mint/validation, Cloudflare Tunnel topology, or private hop |
| **Publication flag** | Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` |
| **n8n** | Execute Command; breaking machine API-key auth (ADR-0001) |
| **Story accepted** | Marking US-100 / BL-036 Story accepted or closed by this propose |

## Capabilities

### New Capabilities

<!-- None — session chrome polish extends the existing supervision console capability. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require compact authenticated session chrome (account menu / avatar-equivalent) instead of a permanent full-width educational session strip; keep action-required session states unmistakable; allow on-demand honesty copy and brief post-login toast; preserve session vocabulary and auth seams.

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** Primary hotspot `AppShell.tsx` (`session-strip`, `sessionBanner`, Clear session credential) and `src/api/session.ts` (`sessionBannerText` for `authenticated`); CSS (`.session-strip`); optional small account-menu component; reuse `ToastHost` / `pushToast` for post-login success.
- **Worker / APIs:** None expected — presentation-only; no new routes; no auth contract change.
- **Tests:** Vitest for authenticated compact chrome, clear-session from menu, action-required states still banner-visible, honesty not permanently dominating authenticated viewport.
- **Docs after apply:** CURRENT-STATE note that US-100 chrome is implemented (not Story accepted until operator validation); progress-checklist may mark work started / demonstrated only when outcomes are shown.
- **Out of scope code:** Header secondary-action collapse (US-101), StatusSummary mobile reflow (US-102).

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-036** | Parent epic — Polish Operator Console Shell for Daily Use |
| **US-100** | **In scope** — Compact Authenticated Session Chrome (this change) |
| **US-101** | Out of scope — deferred (apply order US-100 → US-101 → US-102) |
| **US-102** | Out of scope — deferred |
| **BL-035** | Prerequisite closed — Google + front-only UI preserved, not reopened |
| **US-040D / US-040H** | Session vocabulary + toast host reused; meanings unchanged |
