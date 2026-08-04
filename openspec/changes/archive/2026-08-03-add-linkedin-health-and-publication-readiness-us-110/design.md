## Context

See proposal.md — Why. After US-106 / US-107 / US-108, Authority Manager has seven primary work areas, Spanish operator language, Inicio Action Inbox (including `linkedin_auth_token` → `sistema_linkedin_health` routing), and Artículos administration. **Sistema** still scaffolds “recuperación y LinkedIn Health → US-109 / US-110.” The console already shows publish-guard enablement as a display-only chip/strip from schedule/pending snapshots, and US-107 wording separates operator session expiry from LinkedIn token problems—but it does **not** call existing `GET /linkedin/oauth/status` or render a readiness panel.

Existing reusable inputs:

| Source | Already in console client? | Role for US-110 |
|--------|----------------------------|-----------------|
| `GET /linkedin/oauth/status` (`status`, `token_present`, expiries, `refresh_token_present`, `scopes`, `member_urn`, `publication_enabled`, `errors`) | **No** typed client yet | Primary safe OAuth/token SoT (no secrets) |
| `GET /linkedin/oauth/authorize` | **No** | **Reconectar LinkedIn** browser start when reauth required |
| Schedule / pending `linkedinPublicationEnabled` | Yes | Publish guard card + chip consistency |
| Integration failures / schedule edit block reasons | Yes | Affected blocked/failed pubs; API/publish failure class |
| Action Inbox `linkedin_auth_token` / `sistema_linkedin_health` | Yes | Destination must mount real Health; reverse link to Inicio |
| Operator `SessionState` | Yes | Session-expired class ≠ LinkedIn token expiry |
| Incomplete-campaign recovery | Worker only | US-109 — link OK, no mutation depth |

Authority: US-110 ACs (`docs/product/user-stories.md`); BL-038 apply order US-108 → **US-110** → US-109; CURRENT-STATE — US-106 + US-107 + US-108 implemented (Vitest), US-110 not started.

## Goals / Non-Goals

**Goals:**

- Mount a LinkedIn Health panel on Sistema (primary) with optional LinkedIn-area entry that opens the same panel.
- Aggregate safe OAuth status + enablement + failure signals into operator vocabulary with severity + next step.
- Wire Reconectar LinkedIn via existing authorize when available; honest next step otherwise.
- Link affected publications and Action Inbox; preserve secrets discipline and mobile primary-above-details UX.
- Vitest for vocabulary / no-secrets / session-vs-LinkedIn / link-outs; Story accepted still needs operator walkthrough.

**Non-Goals:**

- US-109 Recovery Center mutations/inspect depth; US-111 Calendar upgrades; US-112 Drafts/Backlog depth.
- Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`; new OAuth lifecycle SoT; public worker exposure; n8n activation; browser-owned auto-publish.

## Decisions

### D1 — Primary mount: Sistema LinkedIn Health panel

**Choice:** Replace Sistema scaffold content with a Sistema view that includes a **LinkedIn Health** section/panel as the US-110 deliverable. Keep a short Recovery Center placeholder/link framing for US-109 (reachable, not implemented). Optionally add a LinkedIn work-area control (“LinkedIn Health” / “Salud LinkedIn”) that switches to Sistema Health or embeds the same panel—do not duplicate two divergent SoTs.

**Why:** US-110 allows Sistema and/or LinkedIn; Action Inbox already routes `sistema_linkedin_health` → `sistema`; matches US-108 “replace scaffold” pattern.

**Alternatives considered:** Health only under LinkedIn work area (weaker for existing inbox routing); full Recovery + Health product in one change (rejected — US-109 out of scope).

### D2 — Frontend health model + typed OAuth status read

**Choice:** Add a pure aggregator (e.g. `models/linkedinHealth.ts`) that maps:

1. Authenticated typed-client `GET /linkedin/oauth/status` (existing worker contract; no new route by default)
2. Store `linkedinPublicationEnabled` / schedule-pending enablement
3. Session state from existing session API
4. Blocked/failed LinkedIn items + integration failure codes from schedule/pending already in the store

into a `LinkedInHealthViewModel`: overall severity, status cards, blocker list, reauth availability, affected publication IDs, last successful API publication (from items with honest **Publicada en LinkedIn** / live URN evidence only).

**Sanitize on map:** strip/ignore any accidental secret-like fields; never render raw status JSON in UI.

**Why:** Prefer frontend aggregation; status endpoint already returns the AC field set without secrets.

**Alternatives considered:** New `/linkedin/health` worker aggregation endpoint first (rejected unless apply proves status + store insufficient); reading token store from browser (forbidden).

### D3 — Blocker vocabulary mapping (normative UI classes)

**Choice:** Map evidenced conditions to fixed operator classes (Spanish primary labels OK; stable test ids in English kebab):

| Class | Primary evidence (examples) | Next-step pattern |
|-------|-----------------------------|-------------------|
| `operator_session_expired` | `SessionState` expired/anonymous action-required | Use existing Sign in / session chrome — not Reconectar LinkedIn as the sole fix |
| `linkedin_access_token_expired` | status access expiry / errors | Reconectar or refresh path |
| `linkedin_refresh_missing_or_expired` | `refresh_token_present=false` or refresh expiry | Reconectar LinkedIn |
| `oauth_reauthorization_required` | status/`linkedin_oauth_reauthorization_required` / action_required | Reconectar LinkedIn |
| `publication_guard_disabled` | `publication_enabled=false` / store enablement false | Explain guard off; do not claim console can toggle it |
| `insufficient_permission` | scope/permission errors when evidenced | Precise ops next step |
| `missing_member_urn` | empty `member_urn` / `linkedin_publish_member_urn_missing` | Configure identity / reauth as documented |
| `linkedin_api_or_publish_failure` | integration failures / failed pubs not classified above | Link affected publications |

Never label any of the above “campaign expired.” Prefer the most specific LinkedIn class when both session and LinkedIn signals exist; still surface session chrome independently when session is action-required.

**Why:** Matches US-110 AC vocabulary list; keeps Vitest deterministic.

**Alternatives considered:** Single “unhealthy” umbrella (rejected); inventing classes without evidence (forbidden — omit class).

### D4 — Reconectar LinkedIn via existing authorize

**Choice:** When reauth-class blockers are active and authorize is configured, primary CTA **Reconectar LinkedIn** opens existing `GET /linkedin/oauth/authorize` (prefer `?redirect=true` or returned authorize URL navigation in the browser). After return, refresh OAuth status + store snapshots. If authorize cannot be started (misconfigured redirect / client), show precise next step copy without a fake success toast.

Do **not** add a Health UI toggle for `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. Do **not** invent a new logout/revoke HTTP route unless apply finds an existing one; token clear remains ops/docs path if no endpoint exists.

**Why:** AC requires Reconectar when supported by existing OAuth endpoints; enablement mutation forbidden.

**Alternatives considered:** Console-owned OAuth callback BFF (out of scope); enablement switch in UI (forbidden).

### D5 — Publish guard operator copy

**Choice:** Card labels:

- Enablement true → **Publicación automática/API habilitada**
- Enablement false → **Publicación API deshabilitada**

Helper text MUST state that scheduled / waiting items are not live on LinkedIn. Reuse existing chip honesty; Health is the expanded explanation.

**Why:** US-110 AC wording.

### D6 — Affected publications + Action Inbox wiring

**Choice:**

- From Health blockers, list/link blocked or failed LinkedIn publications already in store (open EventModal / LinkedIn-calendario detail as today).
- From Health, provide “Ver Action Inbox” / navigate `inicio` when inbox has related `linkedin_auth_token` items.
- Update `InicioActionInbox` activation for `sistema_linkedin_health` to open Sistema **and** focus/scroll the Health panel (e.g. hash or `healthFocus` store flag)—not scaffold copy.

**Why:** Closes US-107 destination honesty for Health.

### D7 — Secrets and mobile layout

**Choice:** Central sanitize helper used by mapper + render; Vitest asserts absence of token-like strings. Mobile CSS: sticky/primary block for overall status + Reconectar; collapsible or below-fold technical rows (scopes, expiry timestamps, member URN presence as truncated non-secret identifier OK if already returned by status — never full secrets).

**Why:** Explicit ACs.

### D8 — Additive worker helper only if blocked

**Choice:** Default = no new worker routes. If apply proves console cannot obtain last-successful publication or a required vocabulary class without inventing truth from status + store, pause and add a **read-only** additive helper under a follow-on design note / task gate—still no enablement writes.

**Why:** Proposal preference; matches US-107/US-108 discipline.

### D9 — Test strategy

**Choice:** New `us110.*.test.tsx` (+ pure unit tests for `linkedinHealth` mapper) covering: each vocabulary class; guard on/off copy; Reconectar visibility when reauth required; no secrets in DOM; session expired ≠ LinkedIn token expired; link-out to affected publication; inbox destination opens Health; Sistema no longer scaffold-only for Health. Update US-106/US-107 tests that still expect Health unfinished scaffolding. Explicit CURRENT-STATE / tasks note: Story accepted still requires operator walkthrough for healthy, reauth-required, and guard-disabled on desktop/mobile.

**Why:** Matches BL-038 evidence pattern.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| OAuth status auth: worker endpoint is API-key oriented while console uses operator JWT | Confirm console→worker auth path already used for other LinkedIn reads; if status rejects JWT, use the same authenticated proxy/header pattern as schedule-visibility or pause for additive read-only pairing fix—do not paste API keys into frontend |
| Authorize redirect UX leaves console mid-flow | Document return path; refresh status on focus/visibility; no false “connected” toast without status evidence |
| Over-claiming last successful publish | Only from honest Live / URN-evidenced items; omit when unknown |
| Sistema crowded with Recovery placeholder + Health | Health is primary US-110 content; Recovery remains clearly “próximamente / US-109” without fake actions |
| Scope creep into US-109 | No resume/repair/cancel recovery controls in this change |

## Migration Plan

1. Implement frontend Health panel + OAuth status client behind existing separated UI build.
2. No Docker/worker contract change expected; redeploy operator UI overlay when applying on `192.168.0.194` (explicit deploy approval later).
3. Rollback: revert UI build; worker OAuth endpoints unchanged.
4. After apply: update CURRENT-STATE (implemented, not Story accepted); progress-checklist only for demonstrated outcomes.

## Open Questions

None blocking propose — JWT-vs-API-key access to `GET /linkedin/oauth/status` from the console MUST be verified at apply start; if blocked, resolve via existing operator-UI API pairing patterns before inventing a new public route.
