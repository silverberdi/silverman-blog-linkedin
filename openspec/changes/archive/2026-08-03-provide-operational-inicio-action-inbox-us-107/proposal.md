## Why

After US-106, Authority Manager has app-style navigation and operator language, but **Inicio** is still a scaffold and the default post-auth landing remains Calendario. Operators still cannot answer “what needs my attention now?” without browsing Week/Month, Filters, EventModal, or Tools. **BL-038 / US-107** makes Inicio the default landing with a prioritized Action Inbox so risk and next steps are visible before raw lists—without implementing later BL-038 stories or inventing new publication truth.

## What Changes

- Make **Inicio** the default authenticated landing area unless a deep link targets another work area / item / view.
- Replace the US-106 Inicio scaffold with an **Action Inbox** that aggregates actionable work from existing console data (schedule-visibility, pending-supervision, freshness, filters’ hidden-critical signal, Flow B drafts, backlog, session/LinkedIn health signals already available to the UI).
- Group inbox items by severity/type at least: critical failures, blocked LinkedIn publications, due-but-not-sent / sequence / cadence blockers, stale/incomplete articles, LinkedIn auth/token problems, AI drafts waiting approval, calendar gaps, and critical items hidden by filters.
- Each action item exposes: plain title, short reason, affected entity label, severity, last observed time when available, and one recommended next step.
- Each item links to the most useful existing or scaffolded destination: publication detail, article detail (scaffold OK), Recovery Center / Sistema (scaffold OK), LinkedIn Health / Sistema (scaffold OK), Drafts IA, Backlog, or Calendar day.
- Empty state is useful: next scheduled publications + system data freshness (not a blank dashboard).
- Distinguish **operator session expiry** from **LinkedIn OAuth/token expiry**; MUST NOT say a campaign/article “expired” when the issue is login/session or LinkedIn reauth.
- Keep action counts consistent with existing schedule / pending-supervision / operational metrics; invent no new publication truth; preserve US-083 honesty and US-106 language.
- Surface critical items hidden by filters from Inicio without requiring filter knowledge.
- UX: highest-risk first; text + visual severity; answer “what happened?” and “what can I do?” without raw error codes as the first sentence; desktop first viewport = inbox + compact freshness/health; mobile = top urgent items before secondary metrics; metrics are operational counts, not engagement analytics.
- Prefer **frontend aggregation** over new worker endpoints; additive read-only helper only if strictly necessary and justified in design.
- Vitest for prioritization, empty state, destination routing, hidden-critical surfacing, session-vs-LinkedIn-expiry wording. Story accepted still requires operator dense/empty inbox walkthrough on desktop/mobile.

### Goals (US-107 acceptance criteria)

1. Inicio is default landing after successful auth unless a deep link opens another view/item.
2. Action Inbox groups the severity/type classes listed in US-107.
3. Each item has title, reason, entity label, severity, last observed time when available, one recommended next step.
4. Each item links to the most useful destination among the listed areas (scaffold destinations OK where later stories own depth).
5. Empty state shows next scheduled publications + data freshness.
6. Session expiry vs LinkedIn token/OAuth expiry are distinct; no false “campaign expired” wording.
7. Counts consistent with existing operational data; no invented publication truth.
8. Hidden-by-filter critical items surfaced from Inicio.
9. UX: highest risk first; text + visual severity; plain “what happened / what can I do”; desktop inbox + compact freshness; mobile urgent-first; operational metrics only.
10. No background publish cron, browser-owned auto-publish, n8n activation, or LinkedIn auto-publish.
11. Evidence: Vitest as above; operator dense/empty desktop/mobile walkthrough still required for Story accepted.

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-108** | Artículos list/detail/pipeline administration beyond destination links / light scaffold reuse |
| **US-109** | Recovery Center mutations / inspect depth beyond linking to Sistema / recovery scaffold |
| **US-110** | LinkedIn Health depth beyond linking / compact health summary from existing signals |
| **US-111** | Calendar operational upgrades beyond Calendar-day destination links |
| **US-112** | Drafts IA / Backlog deep workflows beyond linking to existing first-class destinations |
| **Backend** | Contract renames, `campaign_id` format changes, publication enablement mutation, cadence/sequence rule changes |
| **Auth / topology** | Google allowlist, operator JWT, Cloudflare Tunnel, public worker exposure |
| **n8n** | Execute Command (ADR-0001); workflow activation |
| **Automation** | Background publish cron; browser-owned auto-publish |
| **Closed BLs** | Reopening BL-032 / BL-035 / BL-036 / BL-037 as product scope |
| **Story accepted** | Marking US-107 / BL-038 Story accepted by propose alone |

## Capabilities

### New Capabilities

<!-- None — Action Inbox extends the existing supervision console capability. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require Inicio as default post-auth landing (unless deep link); replace Inicio scaffold with a prioritized Action Inbox aggregated from existing schedule/pending/operational console data; define action-item shape, severity ordering, destination routing, useful empty state, hidden-critical surfacing, session-vs-LinkedIn-expiry wording, and first-viewport UX for desktop/mobile; preserve US-083 honesty, US-106 navigation/language, dry-run vs commit, and Google/JWT auth; prefer frontend aggregation (no new publication truth).

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** Default `activeWorkArea` (today `"calendario"` → `"inicio"`), `WorkAreaScaffold` Inicio replacement, new Action Inbox model/components (prioritization, grouping, destination routing), compact freshness/health on Inicio, reuse of store schedule-visibility / pending-supervision / filters hidden-critical / drafts / backlog / session signals, `console.css` for inbox + mobile urgent-first layout.
- **Worker / APIs:** None expected by default. Additive read-only helper only if design proves existing reads cannot supply a required inbox class without inventing truth; must stay fail-closed and non-mutating.
- **Tests:** New Vitest (e.g. `us107.*`) for prioritization, empty state, destination routing, hidden-critical surfacing, session-vs-LinkedIn-expiry wording; update any tests that assume Calendario as default landing or Inicio scaffold-only copy.
- **Docs after apply:** CURRENT-STATE note that US-107 Action Inbox is implemented (not Story accepted until operator dense/empty desktop/mobile walkthrough); progress-checklist updates only for demonstrated outcomes.
- **Out of scope code:** US-108–US-112 product depth, backend renames, enablement mutation, n8n activation, auto-publish.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-038** | Parent epic — Modernize Silverman Authority Manager Into a Real Operational Console |
| **US-107** | **In scope** — Provide an Operational Inicio / Action Inbox (this change) |
| **US-106** | Prerequisite (implemented; nav + language preserved; not reopened) |
| **US-108–US-112** | Out of scope — later apply-order stories; destinations may be linked/scaffolded only |

## Apply order context

```text
US-106 (done) → US-107 (this) → US-108 → US-110 → US-109 → US-111 → US-112
```

US-107 MUST remain independently verifiable. Later BL-038 stories MUST NOT be implemented in this change.
