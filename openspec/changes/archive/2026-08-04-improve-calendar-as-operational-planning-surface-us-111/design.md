## Context

See proposal.md — Why. After US-106–US-110 and US-109, Authority Manager has seven primary work areas, Action Inbox, Artículos, Recovery Center, LinkedIn Health, and Calendario with Week (default inside Calendario) + Month, EventModal, ScheduleEditor, density/cadence/sequence cues, Filters modal, and US-083 dry-run honesty.

Current Calendario gap for US-111:

| Surface | Today | US-111 need |
|---------|-------|-------------|
| Month day click | Sets `selectedDayKey` focus only | Side agenda (desktop) / bottom sheet (mobile) for that day’s items |
| Month overflow “+N more” | Static text | Opens/feeds selected-day agenda |
| Week | Chips → EventModal; density/cadence/sequence cues | Preserve; no regression |
| Channel on chips | Often raw `blog` / `linkedin` | Operator-clear channel + Spanish state labels |
| Actions | EventModal / ScheduleEditor via existing worker HTTP | Keep; also reachable from agenda rows |
| Density | Unfiltered schedule snapshot | Keep; hidden-critical cue when filters hide criticals |
| Empty | Week/Month empty + filter-clear path | Keep honesty in agenda too |
| DnD | Not required | Efficient reschedule without DnD is enough |

Existing reusable inputs (no new SoT):

| Source | Role |
|--------|------|
| `GET /flow-a/schedule-visibility` | Calendar day placement SoT |
| Shared store `selectedDayKey`, `itemsByDay` / `localDayKey` | Day selection + bucketing |
| `EventModal` + `ScheduleEditor` | Item detail + reschedule/cancel/reopen/publish-now/replan |
| `publicationStateLabel` / operator labels | Spanish state honesty (US-083 / US-106) |
| `localDayDensity` unfiltered map | Density cues |
| Filters / StatusSummary hidden-critical banners | Filter honesty |
| Artículos / Recovery / LinkedIn Health destinations | Open article, recovery, health when relevant |

Authority: US-111 ACs (`docs/product/user-stories.md`); BL-038 apply order US-109 → **US-111** → US-112; CURRENT-STATE — US-106 + US-107 + US-108 + US-110 + US-109 implemented (Vitest), US-111 not started.

HTTP boundary: console → worker only (ADR-0001). No n8n Execute Command. Prefer existing endpoints; additive aggregation only if strictly necessary.

## Goals / Non-Goals

**Goals:**

- Selected-day agenda as planning surface (desktop side / mobile sheet) without replacing EventModal as the primary *item* action surface.
- Month+Week coexistence under Calendario; clear channel/state; efficient reschedule via existing APIs with dry-run honesty.
- Preserve density/hidden-critical, local time, empty vs filter-hidden, US-106–US-110 surfaces.
- Vitest evidence; Story accepted still needs desktop/mobile walkthrough.

**Non-Goals:**

- US-112 Drafts/Backlog depth; enablement mutation; new browser schedule/publish engines; required DnD; backend cadence/sequence rewrites; public worker exposure; n8n activation; marking Story accepted by propose alone.

## Decisions

### D1 — Controlled selected-day agenda coexists with EventModal

**Choice:** Introduce a **SelectedDayAgenda** surface:

- **Desktop:** side panel beside Month (and optionally Week when a day is selected) listing that local day’s filtered items in chronological order.
- **Mobile:** bottom sheet/drawer with the same list and touch-friendly row actions.
- Day cell / day header click (empty space or day chrome) opens or focuses the agenda for that `selectedDayKey`.
- Event chip click continues to open **EventModal** (primary chip action).
- Agenda row primary action opens EventModal (or Article/Publication detail navigation when that path is already the console’s detail pattern). Secondary actions (reschedule, cancel, reopen, publish now, open blocker, recovery/health) live in EventModal / agenda detail — not overloaded on chips.
- Month “+N more” opens/focuses the agenda for that day (not a competing dump that bypasses EventModal for item actions).

**Why:** Satisfies US-111 day-planning AC while preserving US-040H EventModal-first item focus. Replaces the absolute “no agenda” rule with a **controlled** agenda that does not dump multi-item editing into one competing primary surface.

**Alternatives considered:** Keep focus-only day select (fails AC); revive pre-040H uncontrolled day-agenda dump as sole item surface (rejected — regresses EventModal).

### D2 — Prefer existing schedule snapshot; no new calendar SoT

**Choice:** Build agenda rows from the shared schedule-visibility / supervision snapshot already used by Week and Month (`localDayKey` bucketing). Do not invent a second calendar cache. Prefer **no new worker routes**. Additive day-agenda aggregation endpoint only if apply proves the existing snapshot cannot supply required fields (channel, state, title, schedule, action eligibility) — then contract tests are required.

**Why:** US-111 forbids new frontend scheduler logic and prefers existing endpoints.

### D3 — Channel and state labeling on chips and agenda

**Choice:**

- Channel: operator-clear **Blog** / **LinkedIn** (or Spanish equivalents already used on primary surfaces), not raw mono wire strings as the only cue.
- State: reuse `publicationStateLabel` / US-083 / US-106 Spanish set (Programada, En espera de envío, Publicada en LinkedIn, Publicada en blog, Fallida, Bloqueada, Cancelada, Aplazada, etc.).
- Draft/backlog placeholders appear **only** when existing data already supports them; do not invent placeholders for US-112.
- Cadence `!` and sequence `S` cues remain distinct from Failed / density.

**Why:** Matches US-111 AC channel/state list and preserves honesty.

### D4 — Actions reuse EventModal / ScheduleEditor / existing destinations

**Choice:** Agenda and chips do not call new mutation verbs. Eligible actions route through existing console paths:

| Action | Path |
|--------|------|
| Reschedule / postpone | ScheduleEditor → `POST /defer-linkedin-variant` or `POST /editorial-calendar/update-item-schedule` |
| Cancel / reopen / publish now / replan | EventModal → existing POSTs |
| Open Article | navigate Artículos with campaign focus (US-108) |
| Open Recovery / Health | navigate Sistema with focus flags (US-109 / US-110) |
| Open blocker | existing sequence/cadence blocker navigation |

Preserve `dryRunDefault = true`, confirm-for-real, `canMutate`, client density pre-check + worker enforcement (US-084/US-088/US-089/US-040K).

**Why:** Backend remains SoT; no browser-owned publish/schedule engine.

### D5 — Density and hidden-critical unchanged in truth; agenda respects filters

**Choice:**

- Density cues continue to use **unfiltered** schedule density membership.
- Agenda list shows **filtered** items for the selected day (same filter state as Week/Month).
- When filters hide critical items, existing Filters / StatusSummary hidden-critical cue MUST remain visible while Calendario is active (including when agenda is open).
- Agenda empty state distinguishes: no items that day vs filters hid that day’s items (clear-filters affordance).

**Why:** Matches US-111 density + empty/filter ACs without inventing new warning engines.

### D6 — Local time honesty

**Choice:** Keep US-040I `localDayKey` / `formatLocalTime` / operator timezone cue. Agenda timestamps use operator-local interpretation (`America/Bogota` when that is the operator/browser zone, or configured/browser zone already used by the console). Do not present UTC `Z` strings as the primary planning time.

**Why:** AC requires avoiding UTC confusion; reuse existing helpers.

### D7 — No required drag-and-drop

**Choice:** Do **not** implement DnD in this change. Efficient reschedule remains ScheduleEditor from EventModal / agenda. If a future change adds DnD, it MUST include keyboard/touch fallback and the same density/cadence/dry-run guardrails.

**Why:** AC allows omission; smallest coherent delivery.

### D8 — Spec reconciliation with US-040H “no day-agenda dump”

**Choice:** Delta **MODIFIES** requirement `Empty day click must not open day-agenda dump` so that:

- Controlled SelectedDayAgenda is allowed and required for Month (and usable where day select exists).
- Uncontrolled multi-item dump that replaces EventModal as the primary *item* action surface remains forbidden.
- Chip activation still opens EventModal.

**Why:** Avoid archive merge leaving contradictory requirements.

### D9 — Preserve prior BL-038 surfaces

**Choice:** No changes that remove or weaken PrimaryNav seven destinations, Inicio Action Inbox, Artículos, Recovery Center, or LinkedIn Health. Calendario chrome (ViewSwitcher, Filters, Refresh, dry-run) remains. US-112 Drafts/Backlog deep workflows stay out of scope (first-class nav destinations already exist from US-106).

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Agenda competes with EventModal and confuses operators | Chip → modal; day chrome → agenda; agenda row → modal for item actions |
| Tests assert “no day-agenda dump” and fail | Update US-040H / viewport tests to allow controlled agenda; keep assertion that chip does not open multi-edit dump |
| Month cells become unreadably dense | Cap in-cell chips (existing +N more); move detail to agenda |
| Filter/agenda disagreement | Shared filter state; agenda empty vs filter-hidden copy |
| Accidental new mutation client logic | Reuse ScheduleEditor/EventModal only |
| Scope creep into US-112 | Explicit non-goal; no draft/backlog deep workflows |
| Story accepted claimed after Vitest only | CURRENT-STATE: implemented pending desktop/mobile walkthrough |

## Migration Plan

1. Implement SelectedDayAgenda + Month wiring behind existing Calendario work area (no deploy topology change).
2. Rebuild frontend static assets into worker delivery path per existing console pipeline.
3. Deploy only with explicit user approval after `/opsx-verify` + implementation commit + sync/archive per lifecycle.
4. Rollback: redeploy previous console assets; no DB migration expected (read-only calendar SoT unchanged unless an additive endpoint was approved and shipped — then document revert separately).

## Open Questions

None that block specs or tasks. Layout polish (exact side-panel width, sheet snap points) may be refined during apply without changing requirements, as long as desktop side / mobile bottom-sheet patterns and EventModal-first chip behavior hold.
