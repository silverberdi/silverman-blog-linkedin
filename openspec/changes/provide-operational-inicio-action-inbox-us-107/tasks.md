## 1. Default landing and Inicio shell

- [x] 1.1 Change authenticated default `activeWorkArea` from `calendario` to `inicio`; preserve deep-link / restore paths that target another work area, calendar day, or item
- [x] 1.2 Replace US-106 Inicio `WorkAreaScaffold` with an Inicio view that hosts Action Inbox + compact freshness/health summary (keep Artículos / Sistema scaffolds for later stories)
- [x] 1.3 Layout: desktop = inbox + compact freshness/health; mobile = top urgent items before secondary operational metrics; preserve US-106 nav and US-100 session strip rules

## 2. Action Inbox aggregation model

- [x] 2.1 Add frontend Action Inbox model/types (title, reason, entity label, severity, observedAt, nextStep, destination/type) with documented severity order (critical failures → LinkedIn auth/token → blocked publications → due/sequence/cadence → stale/incomplete articles → hidden-by-filters → AI drafts → calendar gaps)
- [x] 2.2 Aggregate items from existing store schedule-visibility / pending-supervision / integration failures / operational counts / hiddenCritical / freshness / session / enablement signals without inventing publication truth
- [x] 2.3 Optionally wire existing typed-client reads already available elsewhere (Flow B pending-approval drafts; calendar gaps if already used; existing `GET /linkedin/oauth/status` only if needed) — do not add a new worker inbox endpoint unless apply is blocked and design is updated
- [x] 2.4 Emit hidden-critical inbox item when filters hide critical failures, with next step that reuses show-critical / reset-filters behavior
- [x] 2.5 Session-vs-LinkedIn-expiry wording helpers: never say campaign/article expired for session or LinkedIn reauth; use Procesamiento detenido / Requiere atención for evidenced incomplete/stale articles

## 3. Destination routing and empty state

- [x] 3.1 Implement destination navigation: publication detail (EventModal), Calendar day, Drafts IA, Backlog, Artículos scaffold, Sistema (Recovery / LinkedIn Health framing) per design D4
- [x] 3.2 Empty state: when zero action items, show next scheduled publications (honest Programada / En espera de envío labels) + system data freshness (US-105 signal)
- [x] 3.3 Ensure Inicio summary metrics remain operational counts only (no engagement/reach implications)

## 4. Tests and regression

- [x] 4.1 Add Vitest `us107.*` covering: default Inicio landing; deep link not forced to Inicio; severity prioritization; empty state; destination routing; hidden-critical surfacing; session-vs-LinkedIn-expiry wording (no “campaign expired”)
- [x] 4.2 Update tests that assume Calendario default landing or Inicio scaffold-only US-106 copy without weakening US-106 nav/language assertions
- [x] 4.3 Run targeted console Vitest for touched suites; fix warnings attributable to this change; `git diff --check` clean on touched paths

## 5. Docs and business validation

- [x] 5.1 Update `docs/CURRENT-STATE.md` to note US-107 Action Inbox implemented (Vitest); explicitly state Story accepted still requires operator dense/empty inbox walkthrough on desktop/mobile; no RUNTIME-STATE change unless live flags change (none expected)
- [x] 5.2 Update `docs/product/progress-checklist.md` / `docs/product/user-stories.md` only for demonstrated gates (work started / outcome demonstrated when shown); do not mark Story accepted or BL-038 closed from code alone
- [x] 5.3 Business validation note: US-107 independently verifiable; US-108–US-112 not implemented; operator walkthrough remains the Story accepted gate beyond Vitest
