## Why

Authority Manager already exposes **Drafts IA** and **Backlog** as primary nav destinations (US-106), but deep work still lives in modal-only panels opened from scaffolds or Tools continuity paths. Operators cannot treat AI draft approval and editorial backlog as durable work areas alongside Calendario. **BL-038 / US-112** is the final apply-order story after US-111: promote both into first-class list/detail work areas—without inventing new Flow B discovery/draft/gap-trigger engines, Flow A schedule/publish engines, or regressing US-106–US-111 surfaces.

## What Changes

- Replace US-106 `WorkAreaScaffold` + modal-only primary path for **Drafts IA** with a dense admin **list/detail work area** showing pending Flow B blog drafts: title/topic, origin/gap context when available, image presence, approval status, and next action.
- Draft detail preserves existing safe actions via worker HTTP: preview, approve/reject, promote approved draft to `ready/` when eligible, and open related calendar/gap context when data exists.
- Drafts IA copy MUST state that approving/promoting the blog is the mandatory Flow B human gate; MUST NOT imply a second mandatory LinkedIn review gate after promotion.
- Replace US-106 scaffold + modal-only primary path for **Backlog** with a dense admin **list/detail work area** showing priority, rank, dependencies, status, target date, audience/objective/format, and planning notes where available.
- Preserve existing backlog workflows: create/update, dependency validation, reorder/rank, and filtering by status/priority/date where useful.
- Link Drafts/Backlog rows to calendar planning context when data exists; MUST NOT auto-mutate Flow B discovery, draft generation, Flow A scheduling, or LinkedIn publication without explicit operator action + existing backend support.
- Gap settings may remain under **Sistema**/settings/Tools overflow; Drafts IA and Backlog MUST NOT depend on discovering a generic Tools menu.
- UX: purposeful empty states with next safe step; modern dense list/detail (not oversized modal-only routine work); mobile-readable primary actions without horizontal scroll / cramped buttons.
- Prefer existing Flow B draft + backlog HTTP endpoints; additive aggregation only if strictly necessary. No existing Flow B or backlog backend contract broken; no new mandatory dependency from Flow B discovery/draft/gap-trigger to backlog.
- Preserve Google/JWT auth, US-083 honesty, and US-106–US-111 surfaces (nav, Inbox, Artículos, LinkedIn Health, Recovery Center, Calendario SelectedDayAgenda).
- Evidence: Vitest that both areas are reachable from primary nav; approve/reject/promote and backlog create/update/reorder still work; empty states clear; list/detail mobile-friendly patterns. Backend/API contract tests only if new aggregation endpoints are added. Story accepted still requires desktop/mobile visual walkthrough for both areas.

### Goals (US-112 acceptance criteria)

1. Drafts IA first-class work area with pending Flow B drafts list fields (title/topic, origin/gap, image, approval status, next action).
2. Draft detail: preview, approve/reject, promote when eligible, open calendar/gap context when available.
3. Clear mandatory Flow B blog approve/promote gate; no second mandatory LinkedIn review gate after promotion.
4. Backlog first-class work area with priority, rank, dependencies, status, target date, audience/objective/format, planning notes.
5. Preserve create/update, dependency validation, reorder/rank, useful filters.
6. Optional calendar links without auto-mutating Flow B / Flow A / LinkedIn without explicit action + backend support.
7. Gap settings may stay in Sistema; Drafts/Backlog not Tools-overflow-dependent.
8. Purposeful empty states with next safe step.
9. Dense admin list/detail (not modal-only for routine work).
10. Mobile: read item + primary action without horizontal scroll / cramped buttons.
11. No broken Flow B/backlog contracts; no new mandatory Flow B→backlog dependency.
12. Evidence: Vitest as above; Story accepted still needs desktop/mobile walkthrough.

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **Enablement mutation** | Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` |
| **Backend renames** | Contract renames, `campaign_id` format changes, cadence/sequence rule-engine rewrites, SoT schema renames |
| **Browser engines** | New frontend-owned Flow B discovery/draft/gap-trigger or Flow A schedule/publish engines |
| **Public worker** | Exposing worker API publicly; Cloudflare / auth topology changes |
| **n8n** | Execute Command (ADR-0001); workflow activation; background publish cron |
| **US-106–US-111 regression** | Removing or weakening nav, Inbox, Artículos, LinkedIn Health, Recovery Center, Calendario SelectedDayAgenda |
| **Mandatory LinkedIn gate** | Implying a second mandatory LinkedIn review after Flow B promote |
| **Flow B ↔ backlog coupling** | New mandatory dependency from discovery/draft/gap-trigger to backlog |
| **Story accepted / BL-038 close** | Marking US-112 or BL-038 Story accepted or closed by propose/Vitest alone |

## Capabilities

### New Capabilities

<!-- None — Drafts IA and Backlog deep work areas upgrade the existing supervision console capability; backend Flow B draft and editorial backlog contracts stay unchanged unless an additive read is proven necessary. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require **Drafts IA** and **Backlog** as first-class dense list/detail work areas (not Tools-overflow-only or scaffold+modal-only primary paths); preserve existing Flow B approve/reject/promote and backlog create/update/reorder/filter behaviors via existing worker HTTP; communicate Flow B blog approve/promote as the mandatory human gate without a second mandatory LinkedIn review gate; purposeful empty states; mobile-readable primary actions; optional calendar/gap context links without auto-mutation; Gap settings may remain in Sistema; preserve US-106–US-111 surfaces and Google/JWT auth.

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** New `DraftsIaWorkArea` and `BacklogWorkArea` (or equivalent) replacing `WorkAreaScaffold` primary content; lift/reuse logic from `FlowBPendingDraftsModal` and `ContentBacklogModal` into list/detail panels patterned after `ArticulosWorkArea`; keep modals optional for continuity or remove as primary path; wire Action Inbox destinations to in-area selection; update AppShell select behavior that currently auto-opens modals; CSS for dense admin + mobile primary actions.
- **Worker / APIs:** Prefer **no new routes**. Consume existing `GET/POST /flow-b/pending-approval-drafts*` (approve/reject/promote/image) and `GET/POST/PUT /editorial/content-backlog*` (+ reorder). Additive read-only aggregation only if apply proves existing payloads insufficient for list fields or calendar links — then backend contract tests required.
- **Tests:** New Vitest (e.g. `us112.*`) for nav reachability, list/detail, approve/reject/promote, backlog create/update/reorder/filters, empty states, mobile-friendly patterns, human-gate copy; update US-106/US-080/US-049/US-050 tests that assert modal-only primary path. Explicit note: Story accepted still needs desktop/mobile visual walkthrough.
- **Docs after apply:** CURRENT-STATE note that US-112 Drafts IA + Backlog work areas are implemented (not Story accepted until walkthrough); progress-checklist may mark work started / demonstrated only when outcomes are shown. BL-038 remains open until operator acceptance of remaining stories.
- **Out of scope code:** Enablement toggles, n8n activation, cadence/sequence engine rewrites, public worker exposure, new discovery/draft/schedule/publish engines.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-038** | Parent epic — Modernize Silverman Authority Manager Into a Real Operational Console |
| **US-112** | **In scope** — Promote Drafts IA and Backlog Into First-Class Work Areas (this change) |
| **US-106 / US-107 / US-108 / US-110 / US-109 / US-111** | Prerequisites (implemented; preserve nav, Inbox, Artículos, LinkedIn Health, Recovery Center, Calendario) — not reopened |
| **US-080 / US-081 / US-049 / US-050** | Historical Flow B draft + backlog contracts reused — not reopened as new engines |
| **US-076** | Gap settings may remain Sistema/settings — not reopened |
