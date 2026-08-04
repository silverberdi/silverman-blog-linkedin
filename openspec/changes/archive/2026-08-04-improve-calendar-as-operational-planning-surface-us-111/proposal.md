## Why

Authority Manager already has Calendario as a first-class work area (US-106) with Week + Month, EventModal actions, density/cadence/sequence cues, and US-083 honesty — but Month day selection only applies focus styling. There is no selected-day agenda or mobile bottom sheet, so operators cannot plan a day’s blog + LinkedIn work at a glance without opening items one by one. **BL-038 / US-111** is the apply-order story after US-109 to make Calendario a real planning/control surface—without implementing Drafts IA / Backlog depth (US-112), inventing browser-owned schedule/publish logic, or regressing US-106–US-110 surfaces.

## What Changes

- Keep **Month** and **Week** coexisting and reachable from **Calendario**; Week remains the near-term operational surface (chips, density cues, sequence/cadence warnings, EventModal) with no regression.
- Month: selecting a day opens a **side agenda** (desktop) or **bottom sheet/drawer** (mobile) listing that day’s blog and LinkedIn items in chronological/operator-useful order; month cells stay readable (details live in the agenda, not as tiny cell walls).
- Calendar items clearly distinguish channel and state using existing Spanish operator labels: blog item, LinkedIn scheduled (**Programada**), waiting to send (**En espera de envío**), live (**Publicada en LinkedIn**), blog published (**Publicada en blog**), failed, blocked, cancelled, deferred; draft/backlog placeholders only when supported by existing data.
- From a calendar item (chip primary → details; secondary actions in detail/agenda): open Publication detail or Article detail and perform eligible existing actions — reschedule, cancel, reopen, publish now, open blocker, open recovery/health when relevant — via existing worker APIs only.
- Density warnings continue from authoritative unfiltered schedule data; filters that hide critical items MUST leave a visible hidden-critical cue.
- Local operator date/time (`America/Bogota` unless configured) remains clear enough to avoid UTC confusion.
- Reschedule preserves US-083 dry-run vs commit and US-084/US-088/US-089 cadence/density/shift-forward rules; no new frontend scheduler/publish engine.
- Empty states honestly distinguish truly empty schedule vs filter-hidden items.
- Drag-and-drop is **not required**; if omitted, efficient reschedule controls (existing ScheduleEditor / EventModal paths) remain mandatory. If DnD is added later, it MUST include keyboard/touch fallback + existing guardrails.
- Prefer existing calendar/schedule endpoints (`GET /flow-a/schedule-visibility`, existing defer/update/cancel/reopen/publish-now/replan); additive aggregation **only if strictly necessary**.
- Preserve Google/JWT auth, US-106 language/nav, US-107 Action Inbox, US-108 Artículos, US-109 Recovery Center, US-110 LinkedIn Health.
- Evidence: Vitest for month/week coexistence, selected-day agenda, item state labels, local time, hidden-critical cue, reschedule guardrails, empty/filter states; backend/API contract tests only if new aggregation endpoints are added; Story accepted still requires desktop/mobile visual walkthrough.

### Goals (US-111 acceptance criteria)

1. Month and Week continue to coexist and remain reachable from Calendario.
2. Month day select → side agenda (desktop) or bottom sheet (mobile) with that day’s blog + LinkedIn items in useful order.
3. Week: no regression of chips, density cues, sequence/cadence warnings, or EventModal access.
4. Clear channel/state labels per AC vocabulary; draft/backlog placeholders only when supported.
5. From calendar item: open Publication/Article detail; eligible existing actions (reschedule, cancel, reopen, publish now, open blocker, recovery/health when relevant).
6. Density warnings from authoritative schedule data; hidden critical remains cued when filters hide items.
7. Local operator date/time clear enough to avoid UTC confusion.
8. Reschedule preserves US-083 dry-run vs commit and US-084/US-088/US-089 rules; backend remains SoT.
9. Honest empty vs filter-hidden states.
10. UX: readable month cells; agenda carries detail; mobile sheet with touch-friendly actions; primary chip opens details (secondary in detail/agenda).
11. No required DnD unless with fallback + guardrails; otherwise efficient reschedule controls still required.
12. Evidence: Vitest coverage above; Story accepted still needs desktop/mobile visual walkthrough.

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-112** | Drafts IA / Backlog deep list/detail workflows |
| **Enablement mutation** | Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` |
| **Backend renames** | Contract renames, `campaign_id` format changes, cadence/sequence rule-engine rewrites, SoT schema renames |
| **Browser engines** | New frontend-owned publish/schedule/density engines |
| **Required DnD** | Drag-and-drop as a mandatory delivery (efficient reschedule without DnD is enough) |
| **Public worker** | Exposing worker API publicly; Cloudflare / auth topology changes |
| **n8n** | Execute Command (ADR-0001); workflow activation; background publish cron |
| **US-106–US-110 regression** | Removing or weakening nav, Inbox, Artículos, Recovery Center, LinkedIn Health |
| **Revive list-first / day-dump** | Restoring pre–US-040H list-as-primary or uncontrolled day-agenda dumps that compete with EventModal as the sole focus surface |
| **Story accepted** | Marking US-111 / BL-038 Story accepted or closed by propose alone |

## Capabilities

### New Capabilities

<!-- None — Calendario planning surface upgrades the existing supervision console calendar capability; no new capability folder. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require Calendario Month+Week coexistence with a selected-day agenda (desktop side panel / mobile bottom sheet) listing that day’s blog and LinkedIn items; clear channel/state operator labels; chip primary action opens details with secondary actions in detail/agenda; preserve Week chip/density/cadence/sequence/EventModal behavior; density cues from unfiltered schedule data with visible hidden-critical cue when filters hide criticals; local operator time honesty; empty vs filter-hidden honesty; reschedule via existing worker APIs with US-083 dry-run vs commit and US-084/US-088/US-089 guardrails; no new browser scheduler/publish logic; preserve US-106–US-110 surfaces and Google/JWT auth.

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** New selected-day agenda component (desktop side / mobile sheet) wired to existing `selectedDayKey` + schedule snapshot; Month day select opens agenda; overflow “+N more” routes into agenda; chip primary → EventModal / Publication or Article detail; secondary actions stay in modal/agenda; polish channel labels on chips if still raw English; preserve WeekView, density/unfiltered cues, Filters/StatusSummary hidden-critical banners, ScheduleEditor/EventModal mutation paths, AppShell Calendario chrome.
- **Worker / APIs:** Prefer **no new routes**. Consume existing schedule-visibility reads and existing defer / calendar-update / cancel / reopen / publish-now / replan mutations. Additive read-only aggregation only if apply proves existing snapshot insufficient for day agenda — then backend contract tests required.
- **Tests:** New Vitest (e.g. `us111.*`) for month/week coexistence, selected-day agenda (desktop + mobile pattern), item state labels, local time cue, hidden-critical cue, reschedule dry-run/commit guardrails, empty vs filter-hidden; update tests that currently assert “no day-agenda dump” so they allow the controlled agenda without regressing EventModal-first chip behavior. Explicit note: Story accepted still needs desktop/mobile visual walkthrough.
- **Docs after apply:** CURRENT-STATE note that US-111 calendar planning surface is implemented (not Story accepted until walkthrough); progress-checklist may mark work started / demonstrated only when outcomes are shown.
- **Out of scope code:** US-112 Drafts/Backlog deep workflows, enablement toggles, n8n activation, cadence/sequence engine rewrites, public worker exposure.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-038** | Parent epic — Modernize Silverman Authority Manager Into a Real Operational Console |
| **US-111** | **In scope** — Improve Calendar as an Operational Planning Surface (this change) |
| **US-106 / US-107 / US-108 / US-110 / US-109** | Prerequisites (implemented; preserve nav, Inbox, Artículos, LinkedIn Health, Recovery Center) — not reopened |
| **US-112** | Later apply-order story — out of scope |
| **US-083 / US-084 / US-088 / US-089 / US-040K–M** | Historical honesty, postpone, shift-forward, density, local-time contracts reused — not reopened as new engines |
