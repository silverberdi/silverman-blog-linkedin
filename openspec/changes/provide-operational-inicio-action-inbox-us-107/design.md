## Context

See proposal.md — Why. After US-106, Silverman Authority Manager has seven primary work areas, Spanish operator language, and first-class Drafts IA / Backlog, but **Inicio** is still `WorkAreaScaffold` copy pointing at US-107, and store default `activeWorkArea` is `"calendario"`. Existing console data already supplies most Action Inbox inputs: schedule-visibility (cadence/sequence blockers, publication states, due timing), pending-supervision (integration failures, pending detail), `hiddenCriticalCount` / filter universe, US-105 freshness, operational counts, Flow B pending-approval drafts (typed client path exists), session vocabulary (US-040D / US-100), and LinkedIn enablement chip. Deeper Artículos / Recovery / LinkedIn Health / Calendar upgrades remain US-108–US-111.

Authority: US-107 ACs (`docs/product/user-stories.md`); BL-038 (`docs/product/backlog.md`); CURRENT-STATE — US-106 implemented (Vitest), US-107 not started.

## Goals / Non-Goals

**Goals:**

- Default post-auth landing = **Inicio** unless a deep link targets another work area / item / view.
- Prioritized Action Inbox on Inicio aggregated from existing operational reads (no new publication truth).
- Action-item shape, severity ordering, destination routing, useful empty state, hidden-critical surfacing, session-vs-LinkedIn-expiry wording, desktop/mobile first-viewport UX.
- Vitest coverage for prioritization, empty state, routing, hidden-critical, expiry wording; Story accepted still needs operator dense/empty desktop/mobile walkthrough.

**Non-Goals:**

- US-108–US-112 product depth beyond destination links / scaffold reuse.
- New worker aggregation SoT, backend renames, enablement mutation, cadence/sequence rule changes.
- Background publish cron, browser-owned auto-publish, n8n activation, public worker exposure, n8n Execute Command.

## Decisions

### D1 — Frontend Action Inbox aggregator over store (+ existing typed reads)

**Choice:** Implement a pure frontend aggregator (e.g. `models/actionInbox.ts` + presentational `ActionInbox` / `InicioView`) that derives inbox items from the shared store’s schedule-visibility, pending-supervision / integration failures, filters’ hidden-critical signal, operational counts, freshness timestamps, and session/enablement signals already loaded for Calendario/LinkedIn. Optionally issue **existing** authenticated typed-client reads already used elsewhere (Flow B `GET /flow-b/pending-approval-drafts`, Flow B calendar-gaps when already part of operator tooling) to populate draft-approval and calendar-gap classes without opening modals. Prefer not to invent a new worker `/action-inbox` endpoint.

**Why:** Matches US-107 “prefer frontend aggregation”; keeps counts consistent with schedule/pending truth already shown elsewhere.

**Alternatives considered:** New worker inbox aggregation endpoint (rejected unless apply proves an inbox class is impossible without inventing truth); scrape DOM of calendar (rejected).

### D2 — Default landing = Inicio; deep links preserve target

**Choice:** Change store default `activeWorkArea` from `"calendario"` to `"inicio"`. Preserve existing selection / EventModal / view deep-link behavior: if URL or post-auth restore already targets a work area, calendar day, or item (existing `selectedItemId` / `openEventModal` / work-area setters), honor that target and do not force Inicio. If no deep link, land on Inicio after successful auth.

**Why:** US-107 AC for default landing without breaking contextual entry.

**Alternatives considered:** Always force Inicio (rejected — breaks deep links); keep Calendario default (rejected — fails AC).

### D3 — Action item model and severity order

**Choice:** Normalize each inbox row to: `id`, `type`, `severity`, `title`, `reason`, `entityLabel`, `observedAt` (optional), `nextStep`, `destination`. Severity order (highest first):

1. Critical failures (failed publications / integration failures requiring attention)
2. LinkedIn auth/token / reauthorization problems (distinct from operator session)
3. Blocked LinkedIn publications (sequence / cadence / enablement blockers on not-yet-live items)
4. Due-but-not-sent / sequence-due blockers
5. Stale/incomplete articles (**Procesamiento detenido** / **Requiere atención** only when evidenced — never “campaign expired”)
6. Critical items hidden by filters
7. AI drafts waiting approval
8. Calendar gaps

Within the same severity, prefer newer `observedAt` / sooner due time. Text + visual severity (icon/badge + label), not color alone.

**Why:** Matches US-107 grouping + highest-risk-first UX.

**Alternatives considered:** Alphabetical type groups only (rejected — weak risk ordering); engagement metrics ranking (forbidden).

### D4 — Destination routing with scaffold-OK targets

**Choice:** Map destinations via navigation helpers already owned by the shell:

| Destination | Behavior |
|-------------|----------|
| Publication detail | Navigate LinkedIn/Calendario as appropriate + `openEventModal(itemId)` |
| Calendar day | `setActiveWorkArea("calendario")` + set day cursor / selected day |
| Drafts IA | `setActiveWorkArea("drafts-ia")` (+ open existing drafts panel) |
| Backlog | `setActiveWorkArea("backlog")` (+ open existing backlog panel) |
| Article detail | `setActiveWorkArea("articulos")` (+ optional highlight by ID técnico) — scaffold OK (US-108) |
| Recovery Center | `setActiveWorkArea("sistema")` with recovery framing — scaffold OK (US-109) |
| LinkedIn Health | `setActiveWorkArea("sistema")` or LinkedIn with health framing — scaffold OK (US-110) |

Do not implement US-108–US-110 depth; links must land on the most useful **existing** area.

**Why:** Independently verifiable US-107 with honest scaffolding.

### D5 — Empty state = next scheduled + freshness

**Choice:** When the aggregator yields zero action items, render a useful empty panel: next upcoming **Programada** / **En espera de envío** publications (from schedule-visibility, honest labels) plus compact system data freshness (reuse US-105 last-updated / quiet refresh signal). MUST NOT show a blank dashboard or engagement analytics.

**Why:** US-107 empty-state AC.

### D6 — Session expiry vs LinkedIn OAuth/token expiry wording

**Choice:** Operator session states (`expired`, `anonymous`, `forbidden`, `service_unavailable`) continue to use existing session strip / AccountMenu vocabulary and MUST NOT be phrased as article/campaign expiry or LinkedIn publication failure. LinkedIn token/OAuth/reauth problems (when evidenced via enablement/integration failure reasons and/or existing `GET /linkedin/oauth/status` if wired as a read-only typed call) use distinct copy such as LinkedIn reauthorization required — never “el artículo/campaña expiró.” Incomplete/stale article framing uses **Procesamiento detenido** / **Requiere atención** / **Requiere recuperación**, never “expired campaign.”

**Why:** Explicit US-107 AC; prevents the historical jargon trap.

**Alternatives considered:** Single “expired” umbrella label (rejected).

### D7 — LinkedIn token + incomplete article evidence without new SoT

**Choice:**

- **LinkedIn auth/token:** Prefer signals already in console reads (integration failures / publish-block reasons naming token/OAuth/reauth; enablement off as separate non-token class). Optionally add typed-client read of **existing** `GET /linkedin/oauth/status` (no new worker route). Full LinkedIn Health UI remains US-110.
- **Stale/incomplete articles:** Surface only when existing schedule/pending/operational evidence already implies stopped/incomplete processing for an Artículo. Per-`campaign_id` recovery inspect remains US-109; do not invent a recovery list SoT or new incomplete-list endpoint in this change. If evidence is absent, omit that class rather than fabricate rows.

**Why:** Prefer frontend aggregation; additive existing-endpoint reads OK; no new publication/recovery truth.

**Alternatives considered:** New `/action-inbox` worker endpoint (deferred unless apply is blocked); calling incomplete recovery without `campaign_id` (impossible — per-id only).

### D8 — Hidden critical from Inicio

**Choice:** When `hiddenCriticalCount > 0`, always emit at least one inbox item (severity critical) summarizing that filters hide critical failures, with next step to show critical / reset filters (reuse `showHiddenCritical`) and optional deep link to affected items. Operator MUST NOT need to know which filter hides them.

**Why:** US-107 AC; reuses existing Filters/StatusSummary behavior.

### D9 — First viewport layout

**Choice:** Desktop Inicio: primary column = Action Inbox (sorted); secondary compact column/strip = freshness + operational health counts (existing operational counts / enablement / last-updated — not engagement). Mobile: top N urgent inbox items first; secondary metrics below the fold / after urgent list. Preserve US-106 nav rail / collapsible nav and US-100 session strip rules.

**Why:** US-107 viewport ACs.

### D10 — Test strategy

**Choice:** New `us107.*.test.tsx` (and pure unit tests for the aggregator) covering: default landing Inicio; deep link does not force Inicio; severity order; empty state shows next scheduled + freshness; destination routing for each mapped type; hidden-critical item present when filters hide failures; session-expired copy ≠ LinkedIn reauth copy ≠ “campaign expired”; no invented published/live claims. Update tests that assume Calendario default or Inicio scaffold-only US-106 copy. Explicit note in tasks/CURRENT-STATE: Story accepted still requires operator dense + empty inbox walkthrough on desktop/mobile.

**Why:** Matches console OpenSpec evidence pattern (US-100–US-106).

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Scope creep into US-108–US-112 | Destination links + scaffolds only; tasks/spec non-goals |
| Inbox counts diverge from StatusSummary | Derive from same filtered/universe helpers; Vitest parity assertions |
| Missing LinkedIn OAuth / incomplete evidence | Omit class or use existing signals only; optional existing oauth/status read; no invented rows |
| Default Inicio breaks calendar-centric habits | Deep links preserved; Calendario one click away |
| Spanish/English mixed copy regression | Reuse US-106 operator label maps |
| Story accepted marked early | Vitest ≠ Story accepted; require dense/empty desktop/mobile walkthrough |

## Migration Plan

1. Approve propose → `/opsx-apply` (frontend-first; worker only if a justified existing-endpoint client wiring is needed — no new aggregation SoT).
2. Deploy separated UI when operator requests.
3. `/opsx-verify` → implementation commit → sync → archive (separate approvals).
4. Operator dense + empty inbox walkthrough on desktop/mobile before Story accepted.
5. Update CURRENT-STATE / progress only for demonstrated gates.

Rollback: revert UI build; no data migration; worker contracts unchanged.

## Open Questions

None blocking propose. If apply discovers an inbox class that cannot be evidenced from existing reads without inventing truth, pause and propose an additive read-only worker helper via a follow-up design note inside this change before coding it — do not silently invent publication state.
