## Why

After US-106 and US-107, Authority Manager has operator language, app-style navigation, and an Action Inbox that can route into **Artículos**—but Artículos is still an honest scaffold. Operators cannot list or inspect article/blog-post operations (each Flow A campaign as one Artículo) without raw campaign metadata. **BL-038 / US-108** replaces that scaffold with a real administration area so content progress and linked LinkedIn publications are manageable in operator terms—without implementing later BL-038 stories or inventing a new article source of truth.

## What Changes

- Replace the **Artículos** scaffold with a list of article records derived from Flow A campaign metadata and related calendar/schedule (and other existing console-readable) data, using operator labels (not Campaign jargon).
- Each list row/card shows at minimum: title or best slug-derived title, flow origin when known (Flow A / Flow B-origin), blog status, LinkedIn package/schedule status, number of LinkedIn publications, next scheduled publication, and attention status.
- Article detail shows a pipeline timeline from evidenced stages only: approved/ready, queued, blog handoff / published-on-blog when evidenced, LinkedIn package generated, distribution scheduled, source processed, and failures/recovery state when available.
- Article detail groups all derived LinkedIn publications under that article with operator states and next actions.
- Gate advanced diagnostics behind deliberate expansion: `campaign_id` / **ID técnico**, lifecycle / **Estado del flujo**, source paths, technical evidence, raw reason codes.
- Label stale/incomplete as **Procesamiento detenido** or **Requiere recuperación** — never “expired campaign.”
- Offer actions only when backed by existing safe capabilities: open publications, open calendar slot, open Recovery Center (Sistema / later US-109) for eligible articles, refresh, and view diagnostics.
- Support list search/filter by title, status, origin, attention-required, and date window where data exists.
- UX: operator can tell blog live vs LinkedIn live vs remaining work without reading `flow_a_complete` or `distribution_scheduled`; blog live ≠ LinkedIn live; title/status dominate, **ID técnico** secondary.
- Honor US-107 Action Inbox destinations that carry an article **ID técnico** by opening Artículos and selecting/highlighting that article when possible.
- Prefer **frontend aggregation** over new worker endpoints; additive read-only helper only if strictly necessary and justified in design (e.g. wiring existing `GET /flow-a/operational-status` if month-scoped schedule alone cannot supply a coherent catalog without inventing truth).
- Opening/listing articles MUST NOT trigger Flow A re-execution, publish, package, schedule, recovery mutation, or LinkedIn mutation.
- Preserve US-106 language/nav, US-107 Action Inbox, US-083 honesty, dry-run vs commit, and Google/JWT auth.
- Vitest for article grouping, status vocabulary, diagnostics gating, linked publication association, no-mutation reads, and dense/empty/mobile article views. Story accepted still requires operator dense/empty Artículos walkthrough on desktop/mobile.

### Goals (US-108 acceptance criteria)

1. Artículos lists article records from Flow A campaign + related calendar/schedule data with operator labels.
2. Each row/card shows the minimum fields listed in US-108.
3. Detail shows evidenced pipeline timeline.
4. Detail shows all derived LinkedIn publications with operator states and next actions.
5. Advanced diagnostics gated behind deliberate expansion.
6. Stale/incomplete labeled Procesamiento detenido or Requiere recuperación — not “expired campaign.”
7. Actions only when backed by existing safe capabilities (open pubs, calendar, Recovery for eligible, refresh, diagnostics).
8. List search/filter by title, status, origin, attention-required, and date window where data exists.
9. UX: blog live vs LinkedIn live vs remaining work without raw lifecycle jargon; blog ≠ LinkedIn live; title/status dominate.
10. No campaign metadata schema rename; no new article SoT unless a strictly necessary additive read-only helper is justified.
11. No Flow A / publish / package / schedule / recovery / LinkedIn mutation from merely opening or listing articles.
12. Evidence: Vitest as above; operator dense/empty desktop/mobile walkthrough still required for Story accepted.

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-109** | Recovery Center mutations / inspect depth beyond link or light scaffold to Sistema / Recovery |
| **US-110** | LinkedIn Health depth |
| **US-111** | Calendar operational upgrades beyond open-calendar-slot navigation |
| **US-112** | Drafts IA / Backlog deep workflows |
| **Backend** | Campaign metadata schema rename, `campaign_id` format changes, publication enablement mutation, cadence/sequence/density rule changes |
| **Auth / topology** | Google allowlist, operator JWT, Cloudflare Tunnel, public worker exposure |
| **n8n** | Execute Command (ADR-0001); workflow activation |
| **Automation** | Background publish cron; browser-owned auto-publish; LinkedIn auto-publish |
| **Closed BLs** | Reopening BL-012 / BL-032 / BL-035 / BL-036 / BL-037 as product scope |
| **Story accepted** | Marking US-108 / BL-038 Story accepted by propose alone |

## Capabilities

### New Capabilities

<!-- None — Article Administration extends the existing supervision console capability. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Replace Artículos scaffold with article list + detail administration derived from existing Flow A campaign / schedule / supervision (and optionally operational-status) reads; define row fields, pipeline timeline, LinkedIn publication grouping, gated diagnostics, search/filter, safe actions only, US-107 deep-link selection by ID técnico, no-mutation open/list semantics, and dense/empty/mobile UX; preserve US-106 language/nav, US-107 inbox, US-083 honesty, dry-run vs commit, and Google/JWT auth; prefer frontend aggregation (no new publication truth; no new article SoT).

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** Replace `WorkAreaScaffold` Artículos path with list/detail components; article aggregation model (group by `campaignId` / ID técnico); status vocabulary helpers; filters/search; diagnostics disclosure; wire US-107 `campaignId` destination into selected article; reuse store `refreshAll` / schedule-visibility / pending-supervision (and optionally operational-status client if justified); `console.css` for list/detail + mobile.
- **Worker / APIs:** None expected by default. May add a thin authenticated client for existing `GET /flow-a/operational-status` without changing that capability’s contract. Additive read-only helper endpoint only if design proves existing reads cannot supply a coherent article catalog without inventing truth; must stay fail-closed and non-mutating.
- **Tests:** New Vitest (e.g. `us108.*`) for grouping, vocabulary, diagnostics gating, linked publication association, no-mutation reads, dense/empty/mobile views; update tests that assume Artículos scaffold-only copy.
- **Docs after apply:** CURRENT-STATE note that US-108 Article Administration is implemented (not Story accepted until operator dense/empty desktop/mobile walkthrough); progress-checklist updates only for demonstrated outcomes.
- **Out of scope code:** US-109–US-112 product depth, backend renames, enablement mutation, n8n activation, auto-publish.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-038** | Parent epic — Modernize Silverman Authority Manager Into a Real Operational Console |
| **US-108** | **In scope** — Add Article Administration (this change) |
| **US-106** | Prerequisite (implemented; nav + language preserved; not reopened) |
| **US-107** | Prerequisite (implemented; Action Inbox destinations into Artículos honored/deepened; not reopened) |
| **US-109–US-112** | Out of scope — later apply-order stories; Recovery/Health/Calendar/Drafts depth deferred |

## Apply order context

```text
US-106 (done) → US-107 (done) → US-108 (this) → US-110 → US-109 → US-111 → US-112
```

US-108 MUST be independently verifiable. Do not implement later BL-038 stories in this change.
