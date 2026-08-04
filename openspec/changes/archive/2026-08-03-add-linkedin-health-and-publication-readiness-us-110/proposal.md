## Why

Silverman Authority Manager already separates operator session chrome (US-100), Action Inbox wording for LinkedIn token vs session problems (US-107), and a Sistema scaffold that names LinkedIn Health (US-106), but the operator still cannot see a dedicated readiness surface that answers: “Can scheduled LinkedIn publications actually go live, and what must I fix if not?” OAuth/token status lives on an existing worker read (`GET /linkedin/oauth/status`) that the console does not yet surface; publish-guard enablement appears only as a chip/strip; session expiry, token expiry, missing refresh, reauthorization, guard-off, missing member URN, and API/publish failures remain easy to conflate. **BL-038 / US-110** is the apply-order story after US-108 to expose LinkedIn Health and publication readiness as an independently verifiable operator panel—without implementing Recovery Center depth (US-109) or later BL-038 stories.

## What Changes

- Replace (or deepen within) the **Sistema** scaffold and/or a clear LinkedIn-area entry with a **LinkedIn Health** panel that shows:
  - OAuth / token status (safe diagnostics only)
  - Member identity status (e.g. member URN present vs missing — not secret payloads)
  - Required scopes / scope status when available from existing status reads
  - Publish guard state in operator Spanish: **Publicación automática/API habilitada** vs **Publicación API deshabilitada**
  - Last successful API publication when available from existing schedule/supervision data
  - Current blockers with severity and a precise next step
- Distinguish health vocabulary (at least): operator session expired, LinkedIn access token expired, refresh token missing/expired, OAuth reauthorization required, publication guard disabled, insufficient permission, missing member URN, and LinkedIn API/publish failures — never use “campaign expired” for token/OAuth issues.
- When reauthorization is required: expose **Reconectar LinkedIn** (or equivalent) using existing OAuth authorize start when supported; otherwise a precise next step that does not pretend the console fixed LinkedIn.
- Link affected blocked/failed publications and related Action Inbox items (reuse US-107 `sistema_linkedin_health` / `linkedin_auth_token` destinations by mounting real Health content).
- Prefer **frontend aggregation** over existing `GET /linkedin/oauth/status`, schedule-visibility / pending-supervision enablement fields, and existing failure/blocker signals; add an additive read-only worker helper **only if strictly necessary** (no enablement mutation, no public worker exposure).
- Read-only for publication enablement: MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`; OAuth start/logout/reauth flows that already exist (or are explicitly added as thin browser redirects to existing endpoints) are the only allowed mutations adjacent to this panel.
- Secrets discipline: MUST NOT render token cleartext, client secrets, refresh tokens, API keys, or sensitive OAuth payloads in UI, logs, tests, docs, or error banners.
- UX: concise cards/rows with severity + next step (not raw JSON); mobile keeps primary status and reauth action above technical details; preserve US-106 language/nav, US-107 Action Inbox, US-108 Artículos, US-083 honesty, dry-run vs commit, Google/JWT session model.
- Vitest for each health status vocabulary, no-secret rendering, operator-session-vs-LinkedIn-expiry distinction, and link-out to affected publications; Story accepted still requires operator walkthrough for healthy, reauth-required, and guard-disabled states on desktop/mobile.

### Goals (US-110 acceptance criteria)

1. Sistema and/or LinkedIn exposes a clear LinkedIn Health panel with OAuth/token status, member identity status, scopes/status when available, publish guard state, last successful API publication when available, and current blockers.
2. Panel distinguishes the blocker vocabulary listed in US-110 (session expired vs access token expired vs refresh missing/expired vs reauth required vs guard disabled vs insufficient permission vs missing member URN vs API/publish failures).
3. Reauth path: **Reconectar LinkedIn** when existing OAuth authorize supports it; otherwise precise next step without false “fixed” claims.
4. Publish guard explained in operator terms without implying scheduled/pending items are already live.
5. Links to affected blocked/failed publications and Action Inbox items.
6. MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`; read-only except existing/explicit OAuth start/logout/reauth.
7. No secret/token/sensitive OAuth payload rendering in UI, logs, tests, docs, or error banners.
8. UX: no “campaign expired” for token/OAuth; concise severity + next-step cards/rows; mobile primary status + reauth above details.
9. Preserve US-106 / US-107 / US-108 surfaces and honesty constraints; prefer frontend aggregation of existing OAuth status reads.
10. Evidence: Vitest for vocabulary, no-secret rendering, session-vs-LinkedIn expiry, publication link-outs; operator walkthrough still required for Story accepted.

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-109** | Recovery Center mutations/depth (link to Sistema/recovery destination OK; no inspect/resume/repair/cancel recovery UI depth) |
| **US-111** | Calendar operational upgrades (month agenda, coexistence polish) |
| **US-112** | Drafts IA / Backlog deep list/detail workflows |
| **Enablement mutation** | Operator UI that toggles or writes `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` / publication enablement as a setting |
| **Backend renames** | `campaign_id` format, cadence/sequence/density rule changes, SoT schema renames |
| **Public worker** | Exposing worker API publicly; Cloudflare / auth topology changes |
| **n8n** | Execute Command (ADR-0001); workflow activation; background publish cron; browser-owned auto-publish |
| **Closed BLs** | Reopening BL-032 / BL-035 / BL-036 / BL-037 publication engines |
| **Story accepted** | Marking US-110 / BL-038 Story accepted or closed by propose alone |

## Capabilities

### New Capabilities

<!-- None — LinkedIn Health is an Authority Manager operator surface extending the existing supervision console. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require a LinkedIn Health / publication-readiness panel (Sistema and/or LinkedIn) that aggregates safe OAuth/token diagnostics, member identity presence, scopes when available, publish-guard state in operator Spanish, last successful API publication when available, and current blockers with severity + next step; distinguish operator session expiry from LinkedIn token/OAuth/guard/URN/API failure modes; support Reconectar LinkedIn via existing OAuth authorize when available; link affected blocked/failed publications and Action Inbox items; forbid enablement mutation and secret rendering; constrain mobile layout so primary status and reauth stay above technical details.

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** New LinkedIn Health panel/components mounted from `AppShell` when `activeWorkArea === "sistema"` (and/or LinkedIn health entry); typed client for existing `GET /linkedin/oauth/status` and authorize start; aggregation helpers for blocker vocabulary + no-secret sanitization; wire US-107 `sistema_linkedin_health` destination to real panel content; reuse enablement signals already on schedule/pending snapshots; Spanish operator copy consistent with US-106.
- **Worker / APIs:** Prefer **no new routes**. Consume existing `GET /linkedin/oauth/status`, `GET /linkedin/oauth/authorize`, and existing schedule/pending enablement + failure fields. Additive read-only helper only if strictly necessary and scoped in design/tasks — MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.
- **Tests:** New Vitest (e.g. `us110.*`) for each health status vocabulary, no-secret rendering, operator-session-vs-LinkedIn-expiry distinction, link-out to affected publications; update scaffold/inbox destination tests that still expect empty Sistema placeholder for Health.
- **Docs after apply:** CURRENT-STATE note that US-110 LinkedIn Health is implemented (not Story accepted until operator walkthrough for healthy / reauth-required / guard-disabled on desktop/mobile); progress-checklist may mark work started / demonstrated only when outcomes are shown.
- **Out of scope code:** US-109 Recovery Center depth, US-111 Calendar upgrades, US-112 Drafts/Backlog deep workflows, enablement toggles, n8n activation.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-038** | Parent epic — Modernize Silverman Authority Manager Into a Real Operational Console |
| **US-110** | **In scope** — Add LinkedIn Health and Publication Readiness (this change) |
| **US-106 / US-107 / US-108** | Prerequisites (implemented; preserve nav, Action Inbox, Artículos) — not reopened |
| **US-109 / US-111 / US-112** | Later apply-order stories — out of scope |
