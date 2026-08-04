## Context

See proposal.md — Why. After US-106 and US-107, Authority Manager has seven primary work areas, Spanish operator language, Inicio Action Inbox, and destination routing into **Artículos**—but Artículos is still `WorkAreaScaffold` copy pointing at US-108. US-107 already sets `destination.campaignId` for article-class inbox items, yet activation only calls `setActiveWorkArea("articulos")` without selecting a record.

Existing console-readable inputs for article aggregation:

| Source | Already in console client? | Role for US-108 |
|--------|----------------------------|-----------------|
| Schedule-visibility (`ScheduleItem.campaignId`, channel, states) | Yes | Group LinkedIn + blog calendar rows by ID técnico; next scheduled; publication counts |
| Pending-supervision / issues / integration failures | Yes | Attention chips; incomplete/blocked signals |
| Action Inbox incomplete wording helpers | Yes | Reuse **Procesamiento detenido** / **Requiere atención** vocabulary |
| `GET /flow-a/operational-status` | **No** (worker exists; no typed client) | Optional catalog + pipeline classification SoT if month-scoped schedule is insufficient |
| Incomplete-campaign recovery inspect | Worker only | US-109; US-108 may link to Sistema only |
| Campaign JSON on disk | Server-only | Must not be read from the browser |

Authority: US-108 ACs (`docs/product/user-stories.md`); BL-038 (`docs/product/backlog.md`); CURRENT-STATE — US-106 + US-107 implemented (Vitest), US-108 not started.

## Goals / Non-Goals

**Goals:**

- Replace Artículos scaffold with list + detail administration derived from existing reads (frontend aggregation preferred).
- Row fields, pipeline timeline, LinkedIn publication grouping, gated diagnostics, search/filter, safe actions only.
- Honor US-107 inbox `campaignId` deep-links into selected article detail.
- Vitest for grouping, vocabulary, diagnostics gating, linked pubs, no-mutation, dense/empty/mobile; Story accepted still needs operator walkthrough.

**Non-Goals:**

- US-109 recovery mutations/inspect depth; US-110 LinkedIn Health; US-111 calendar upgrades; US-112 Drafts/Backlog depth.
- New article SoT, campaign metadata rename, enablement mutation, cadence/sequence changes, n8n activation, auto-publish, public worker exposure.

## Decisions

### D1 — Article identity = existing `campaign_id` (ID técnico), UI entity = Artículo

**Choice:** Treat each Flow A campaign metadata record (as evidenced via schedule/pending/operational reads) as one **Artículo**. Persist nothing new. Never rename backend `campaign_id`; surface it only as **ID técnico** in secondary/diagnostics contexts.

**Why:** Matches US-108 “no new article SoT” and US-106 language.

**Alternatives considered:** New `article_id` SoT (rejected); rename campaign schema (forbidden).

### D2 — Frontend article aggregator; operational-status as optional enrichment

**Choice:** Implement a pure aggregator (e.g. `models/articleAdministration.ts`) that builds `ArticleRecord[]` by grouping existing `ScheduleItem` (+ pending/issue signals) by `campaignId`. Derive:

- title / slug-derived title from schedule titles / labels already present
- origin when evidenced (Flow A default; Flow B-origin only when schedule/pending/operational evidence already carries it)
- blog status vs LinkedIn package/schedule status from channel + publication-state maps (US-083 / US-106 labels)
- LinkedIn publication count + next scheduled from grouped LinkedIn-channel items
- attention from incomplete/blocked/failed/stale signals already used by Action Inbox

**Default data window:** Reuse store schedule months already loaded for Calendario (and any months `refreshAll` covers). Expand window only as needed for Artículos filters (e.g. adjacent months via existing `getScheduleVisibility`) — do not invent rows outside evidenced fetches.

**Optional enrichment:** If apply proves month-scoped schedule cannot supply a coherent catalog or pipeline stages without inventing truth, wire an authenticated typed-client read of **existing** `GET /flow-a/operational-status` (no contract change to that capability). Use it as additive classification/catalog evidence only. Do **not** invent a new `/articles` worker endpoint unless both schedule and operational-status are proven insufficient — pause and document before coding any additive helper.

**Why:** Prefer frontend aggregation; existing operational-status already classifies campaigns read-only.

**Alternatives considered:** New `/articles` aggregation endpoint first (rejected as default); reading `metadata/campaigns/` from browser (impossible / forbidden).

### D3 — Pipeline timeline from evidenced fields only

**Choice:** Map timeline stages to operator labels only when evidence exists:

| Stage (operator) | Evidence signals (examples — implement from existing fields only) |
|------------------|---------------------------------------------------------------------|
| Approved / ready | Source/location or schedule blog item implying ready path |
| Queued | Queued/blog-channel pending states when present |
| Blog handoff / Publicada en blog | Blog-channel **Publicada en blog** / live-site confirmation fields when present — handoff ≠ invent live |
| LinkedIn package generated | Package-complete signals already on schedule/pending when present |
| Distribution scheduled | Scheduled LinkedIn variants (**Programada** / **En espera de envío**) — not LinkedIn live |
| Source processed | Processed/location evidence when present |
| Failures / recovery | Failed/blocked/incomplete classifications → **Fallida** / **Procesamiento detenido** / **Requiere recuperación** |

Never present `flow_a_complete` or `distribution_scheduled` as primary copy. Never mark LinkedIn live from package/schedule alone.

**Why:** US-108 UX + GLOSSARY honesty.

**Alternatives considered:** Hard-code full timeline as complete for `flow_a_complete` campaigns (rejected — overclaims).

### D4 — List + detail UI replacing WorkAreaScaffold

**Choice:** When `activeWorkArea === "articulos"`, render `ArticulosWorkArea` (list + detail) instead of `WorkAreaScaffold`. Desktop: master-detail or list-with-panel. Mobile: list → detail stack with back. Preserve US-106 nav and dark theme. Empty state: useful copy + link cues to Inicio/Calendario/refresh.

**Why:** Replaces scaffold with independently verifiable administration.

**Alternatives considered:** Keep scaffold + modal only (fails list AC); reuse EventModal as sole article UI (weak for pipeline + multi-pub grouping).

### D5 — Search / filter model

**Choice:** Client-side filters on the aggregated `ArticleRecord[]`:

- text search on title / slug-derived title (and secondary ID técnico match without promoting IDs in the UI)
- status (blog and/or LinkedIn operator status buckets)
- origin (Flow A / Flow B-origin / unknown)
- attention-required (boolean)
- date window on next-scheduled or last-evidenced activity when timestamps exist

Filters MUST NOT invent articles; empty filter result is an honest empty filtered state.

**Why:** US-108 AC; keeps truth on existing data.

### D6 — Gated diagnostics

**Choice:** Detail primary pane = title, origin, blog vs LinkedIn status, attention, pipeline, LinkedIn publications, safe actions. “Diagnósticos avanzados” / equivalent disclosure (collapsed) reveals ID técnico, Estado del flujo, source paths, technical evidence, raw reason codes. Copy-to-debug optional if already patterned elsewhere.

**Why:** US-108 diagnostics gating + US-106 ID técnico secondary rule.

### D7 — Safe actions only

**Choice:**

| Action | Behavior |
|--------|----------|
| Open publication | Navigate LinkedIn/Calendario + `openEventModal(itemId)` for that variant |
| Open calendar slot | `setActiveWorkArea("calendario")` + day cursor for next/selected schedule time |
| Open Recovery Center | `setActiveWorkArea("sistema")` with recovery framing / optional ID técnico query for US-109 — **no** inspect/mutate calls in US-108 |
| Refresh | Existing `refreshAll` (read-only refresh of schedule/pending; must not publish/package/schedule/recover) |
| View diagnostics | Expand diagnostics disclosure |

No Flow A re-exec, publish-now, package, schedule, or recovery mutate from Artículos in this change.

**Why:** US-108 safe-actions AC; preserves US-083 honesty elsewhere.

### D8 — US-107 deep-link selection

**Choice:** Extend Action Inbox activation for `kind: "articulos"`: `setActiveWorkArea("articulos")` + `selectedArticleId = destination.campaignId` (store or local Artículos state). When catalog loads, open that article’s detail; if missing after load, show honest not-found. Support optional `initialArticleId` / store field for tests mirroring `initialWorkArea`.

**Why:** Closes US-107 D4 “optional highlight by ID técnico.”

**Alternatives considered:** Ignore campaignId (fails US-108 deep-link AC).

### D9 — Attention vocabulary

**Choice:** Reuse/extend `operatorLabels` / Action Inbox incomplete wording:

- **Procesamiento detenido** / **Requiere recuperación** for stale/incomplete (prefer these over “stale” in primary copy)
- **Requiere atención** when that is the evidenced attention class
- Never “expired campaign” / “campaña expirada”

Add **Requiere recuperación** to shared constants if missing.

**Why:** US-108 + US-107 wording consistency; prepares US-109 labels without implementing Recovery.

### D10 — Test strategy

**Choice:** New `us108.*.test.tsx` (+ pure unit tests for the aggregator) covering:

- grouping multiple LinkedIn pubs under one Artículo
- status vocabulary (blog vs LinkedIn; no Campaign; no expired campaign)
- diagnostics collapsed by default / visible after expand
- linked publication association
- open/list does not call mutate endpoints (spy on client)
- dense list, empty state, mobile-ish narrow layout smoke
- inbox destination with campaignId selects article; missing ID is honest

Update US-106/US-107 tests that assert Artículos scaffold-only copy. Explicit note: Story accepted still requires operator dense + empty Artículos walkthrough on desktop/mobile.

**Why:** Matches console OpenSpec evidence pattern (US-100–US-107).

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Month-scoped schedule misses articles outside loaded months | Expand fetches via existing schedule-visibility; optional operational-status enrichment; honest empty/partial framing |
| Scope creep into US-109 Recovery | Link to Sistema only; no inspect/mutate client calls |
| Overclaiming blog/LinkedIn live | Strict US-083 label maps; Vitest honesty cases |
| Inbox deep-link races before catalog load | Select after aggregation; not-found if still missing |
| Duplicate truth vs StatusSummary / Inbox | Derive from same schedule/pending helpers; Vitest consistency where practical |
| Story accepted marked early | Vitest ≠ Story accepted; require dense/empty desktop/mobile walkthrough |

## Migration Plan

1. Approve propose → `/opsx-apply` (frontend-first; optional existing operational-status client only if justified).
2. Deploy separated UI when operator requests.
3. `/opsx-verify` → implementation commit → sync → archive (separate approvals).
4. Operator dense + empty Artículos walkthrough on desktop/mobile before Story accepted.
5. Update CURRENT-STATE / progress only for demonstrated gates.

Rollback: revert UI build; no data migration; worker contracts unchanged unless an additive read-only helper was added (then revert that client/route pair too).

## Open Questions

None blocking propose. If apply discovers that neither multi-month schedule-visibility nor existing operational-status can supply a required list/detail field without inventing truth, pause and justify an additive read-only worker helper inside this change before coding it — do not silently invent publication or lifecycle state.
