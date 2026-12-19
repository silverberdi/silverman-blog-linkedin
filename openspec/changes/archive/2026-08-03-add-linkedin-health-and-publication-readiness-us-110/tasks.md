## 1. OAuth status client and health model

- [x] 1.1 Verify console→worker auth can call existing `GET /linkedin/oauth/status` (same operator JWT / pairing pattern as other LinkedIn reads); if blocked, resolve via existing operator-UI API pairing—do not embed API keys in frontend; do not invent a public route
- [x] 1.2 Add typed client + types for safe OAuth status fields only (`status`, token presence/expiries, refresh presence, scopes, member_urn presence/value as non-secret diagnostic, `publication_enabled`, errors) — never model or log token cleartext / client secrets
- [x] 1.3 Add typed helper for existing `GET /linkedin/oauth/authorize` start (URL or redirect) used only for **Reconectar LinkedIn**
- [x] 1.4 Implement frontend health aggregator (`linkedinHealth` model) mapping OAuth status + store enablement + session state + blocked/failed publication / integration-failure signals into view-model cards and blocker classes per design D3
- [x] 1.5 Sanitize helper: strip secret-like values from any status/error payload before render; last successful API publication only from honest Publicada en LinkedIn / URN-evidenced items (omit when unknown)
- [x] 1.6 Only if status + store cannot supply a required vocabulary class without inventing truth: pause and document before any additive read-only worker helper — default is no new worker routes — **N/A: existing status + store sufficient; no new worker routes**

## 2. LinkedIn Health panel UI

- [x] 2.1 Replace Sistema scaffold Health placeholder with LinkedIn Health panel (Recovery Center remains US-109 placeholder/link only—no recovery mutations)
- [x] 2.2 Render readiness cards/rows: OAuth/token status, member identity status, scopes when available, publish guard (**Publicación automática/API habilitada** vs **Publicación API deshabilitada**), last successful API publication when available, current blockers with severity + next step — concise cards, not raw JSON
- [x] 2.3 Distinguish all US-110 vocabulary classes in UI copy/testids; never “campaign expired” / “campaña expirada” for token/OAuth; session expired uses session chrome vocabulary, distinct from LinkedIn token expiry
- [x] 2.4 When reauth required and authorize is available: **Reconectar LinkedIn** CTA starting existing OAuth authorize; on return/focus refresh status + store; if authorize unavailable, precise next step without false “fixed” claims
- [x] 2.5 MUST NOT provide any control that mutates `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`
- [x] 2.6 Mobile/narrow layout: primary status + reauth action above technical details; preserve US-106 nav and dark theme
- [x] 2.7 Optional LinkedIn work-area entry that opens the same Health panel (no second divergent SoT)

## 3. Action Inbox and affected publications wiring

- [x] 3.1 Update `sistema_linkedin_health` / LinkedIn Health inbox destinations to open Sistema and focus the real Health panel (not scaffold-only unfinished copy)
- [x] 3.2 From Health, link affected blocked/failed publications to existing EventModal / LinkedIn detail paths when evidenced
- [x] 3.3 From Health, provide path back to Inicio Action Inbox when related `linkedin_auth_token` / readiness items exist

## 4. Tests and regression

- [x] 4.1 Add Vitest `us110.*` covering: each health status vocabulary class; guard on/off operator copy; Reconectar visibility when reauth required; no-secret rendering; operator-session-vs-LinkedIn-expiry distinction; link-out to affected publications; inbox destination opens Health; Sistema Health not scaffold-only
- [x] 4.2 Update US-106/US-107 tests that still assert LinkedIn Health unfinished scaffolding without weakening nav/language/inbox assertions
- [x] 4.3 Run targeted console Vitest for touched suites; fix warnings attributable to this change; `git diff --check` clean on touched paths

## 5. Docs and business validation

- [x] 5.1 Update `docs/CURRENT-STATE.md` to note US-110 LinkedIn Health implemented (Vitest); explicitly state Story accepted still requires operator walkthrough for healthy, reauth-required, and guard-disabled states on desktop/mobile; no RUNTIME-STATE change unless live flags change (none expected)
- [x] 5.2 Update `docs/product/progress-checklist.md` / `docs/product/user-stories.md` only for demonstrated gates (work started / outcome demonstrated when shown); do not mark Story accepted or BL-038 closed from code alone
- [x] 5.3 Business validation note: US-110 independently verifiable; US-109 / US-111 / US-112 not implemented; enablement not mutated; operator walkthrough remains the Story accepted gate beyond Vitest
