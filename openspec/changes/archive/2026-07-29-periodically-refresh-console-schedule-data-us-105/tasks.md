## 1. Scope lock

- [x] 1.1 Confirm US-105 acceptance criteria in `docs/product/user-stories.md` match this change; leave Story accepted / BL-037 closure / US-103–US-104 Story accepted out of scope
- [x] 1.2 Confirm existing store SoT (`refreshAll` / pending-supervision + schedule-visibility reads) remains the only data path — no second SoT, no browser publish-due cron, no new worker routes, no enablement mutation, no n8n Execute Command
- [x] 1.3 Confirm US-103 projection + US-104 resolve path, US-020 guards, US-083 honesty, US-087–US-089 cadence, BL-032 actions, and BL-036 chrome are preserve-only consumers under refresh

## 2. Quiet refreshAll and freshness state

- [x] 2.1 Extend `refreshAll` with quiet mode (`quiet?: boolean` alongside existing `preserveActionBanner`): quiet success updates snapshots without full-page loading spam and without overwriting status banner with celebratory ok every tick; quiet still surfaces warn/error/partial and runs `applySessionFromError` on failure
- [x] 2.2 Track `lastScheduleRefreshAt` (and quiet in-flight flag if needed) on successful coordinated refresh (manual or quiet); expose via store for chrome
- [x] 2.3 Keep Manual Refresh as non-quiet `refreshAll()`; post-mutation refreshes retain current preserveActionBanner behavior
- [x] 2.4 Document default interval constant (**60s** per design.md) in code (named constant) for maintainers

## 3. Periodic timer gating

- [x] 3.1 Start/stop a periodic timer while `sessionState === "authenticated"`; clear on unmount and when session leaves authenticated
- [x] 3.2 Skip ticks when document/tab is not visible (`visibilityState !== "visible"`); do not stampede catch-up refreshes
- [x] 3.3 Skip ticks when `unsavedEditDraft || unsavedScheduleDraft` (fail closed toward preserving drafts); do not auto-close modals or silently discard drafts
- [x] 3.4 Skip ticks while a coordinated refresh is already in flight; invoke quiet `refreshAll` only (reads only — no mutations)
- [x] 3.5 On 401/403 (or equivalent) during quiet refresh, existing expired/forbidden vocabulary MUST apply; MUST NOT leave mutable-looking authenticated idle UI

## 4. Freshness chrome (no BL-036 redesign)

- [x] 4.1 Near header Refresh, show last-updated and/or quiet refresh indicator (`data-testid` for Vitest) so stale vs fresh is understandable
- [x] 4.2 Do not claim Live / LinkedIn API published because data refreshed; do not redesign AccountMenu / Tools / mobile metrics
- [x] 4.3 Optional microcopy when paused for unsaved drafts (e.g. refresh paused while editing) if it clarifies without chrome redesign

## 5. Tests and CURRENT-STATE

- [x] 5.1 Vitest: authenticated + visible — after fake timers advance past interval, pending-supervision + schedule-visibility fetched; Manual Refresh still works
- [x] 5.2 Vitest: unauthenticated / non-visible — no periodic authenticated coordinated reads; dirty draft flags skip apply/clobber; overlapping in-flight skips duplicate tick
- [x] 5.3 Vitest: quiet 401/403 → expired/forbidden vocabulary and not authenticated mutable idle; drafts not discarded solely by expiry; last-updated / quiet indicator present after success
- [x] 5.4 Vitest smoke: US-103 sequence indicator and/or US-104 open-blocker still render from refreshed model fixtures; BL-036 shared-shell tests not regressed where touched
- [x] 5.5 Pytest: skip (no worker change expected)
- [x] 5.6 Rebuild static console assets as required by repo convention
- [x] 5.7 Update `docs/CURRENT-STATE.md` that US-105 periodic refresh is implemented (not Story accepted); document interval; do not mark US-103/US-104 Story accepted; do not claim BL-037 closed
- [x] 5.8 Run `git diff --check` on touched files; secrets audit clean

## 6. Business validation (post-apply / deploy — not propose)

- [x] 6.1 Capture Visual DoD scenes (desktop + mobile) per US-105 spec unless operator waives — operator waived formal screenshot pack and Story accepted 2026-08-03
- [x] 6.2 After explicit deploy approval (separate from apply): operator walkthrough that US-105 AC are visible on the live console (auto freshness, draft pause, auth failure vocabulary, Manual Refresh) — operator-accepted 2026-08-03 (`BUILD_REVISION=a638900…`)
- [x] 6.3 Update `docs/product/progress-checklist.md` and US-105 status only for demonstrated criteria; leave US-103/US-104 Story accepted and BL-037 closure untouched until their own acceptance — all three Story accepted and BL-037 closed 2026-08-03
