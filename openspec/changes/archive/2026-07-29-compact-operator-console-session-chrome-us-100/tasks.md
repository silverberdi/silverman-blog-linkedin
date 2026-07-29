## 1. Inspect and baseline

- [x] 1.1 Re-read US-100 ACs, this change’s proposal/design/delta spec, and hotspots `AppShell.tsx`, `session.ts` (`sessionBannerText`), `ToastHost` / `pushToast`, and `GoogleOidcAuthProvider.getEmail()` — confirm no worker/auth-contract work is needed.
- [x] 1.2 Inventory Vitest assertions that require a permanent `.session-strip` / `session-banner` for authenticated happy path (e.g. `us040f.ux-redesign`, auth/session probes) so they can be updated, not weakened.

## 2. Compact authenticated chrome

- [x] 2.1 Add compact account chrome (avatar/initials or equivalent menu) for `sessionState === "authenticated"` with identity label, clear session / sign-out wired to existing `clearAuth`, and on-demand honesty/ADR detail (not permanent strip copy).
- [x] 2.2 Stop rendering the full-width educational `session-strip` as permanent primary chrome when authenticated; keep prominent session strip/banner + Sign in for `anonymous` / `expired` / `forbidden` / `service_unavailable`.
- [x] 2.3 Surface operator email (when available) through store/AuthProvider for initials; fall back to neutral account glyph/initials for API-key sessions without email.
- [x] 2.4 On transition into authenticated (e.g. post-login `?auth=ok` / restore success), push a brief success toast via existing `pushToast` / `ToastHost` (auto-dismiss; no permanent banner).
- [x] 2.5 Update `console.css` so authenticated account chrome is compact in the app bar and action-required session messaging remains unmistakable; do not collapse US-101 header secondary buttons or reflow US-102 metrics.

## 3. Tests and docs

- [x] 3.1 Add/update Vitest for: authenticated has no permanent educational strip; account menu clear-session works; action-required states still show unmistakable session chrome; honesty not permanently dominating authenticated viewport; post-login toast path covered where practical.
- [x] 3.2 Update `docs/CURRENT-STATE.md` to note US-100 compact session chrome implemented (not Story accepted; US-101/US-102 still open). Do not mutate RUNTIME-STATE unless live flags change (they should not).
- [x] 3.3 Update `docs/product/progress-checklist.md` / user-story status only for gates actually demonstrated (e.g. work started / outcome demonstrated) — do **not** mark Story accepted or BL-036 closed.

## 4. Verify and business validation

- [x] 4.1 Run targeted Vitest for touched console tests; `git diff --check`; secrets audit on new/modified files (no tokens/emails beyond allowlisted test fixtures already used).
- [x] 4.2 Confirm scope freeze: no US-101 menu collapse, no US-102 metrics reflow, no worker route/auth allowlist/JWT/tunnel changes, no `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` mutation, no n8n Execute Command.
- [x] 4.3 Business validation: authenticated desktop (and spot-check mobile) shows compact account chrome with calendar primary; action-required states remain obvious; leave Story accepted unchecked pending operator walkthrough.
