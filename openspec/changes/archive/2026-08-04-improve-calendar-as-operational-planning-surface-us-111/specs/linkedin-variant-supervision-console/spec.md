## MODIFIED Requirements

### Requirement: Empty day click must not open day-agenda dump

Clicking empty day space (day cell/header without activating an event chip) MUST NOT open an **uncontrolled** multi-item day-agenda dump that replaces the event modal as the primary *item* action surface or that opens the event modal for multiple items at once.

After US-111, empty day space / day chrome on Month (and on Week when day selection is supported) MUST open or focus a **controlled SelectedDayAgenda** (desktop side panel or mobile bottom sheet/drawer) that lists that local day’s items for planning. The agenda is a day-planning surface; it MUST NOT become a bulk multi-item editor that bypasses EventModal for per-item actions.

Days MAY keep light hover or selected focus styling in addition to opening the agenda.

Month overflow cues such as “+N more” MUST open or focus the SelectedDayAgenda for that day. They MUST NOT restore an uncontrolled multi-item dump that competes with EventModal as the primary item inspection path.

Event chip activation MUST continue to open the event modal for that single item (US-040H).

#### Scenario: Empty day click opens controlled agenda

- **WHEN** an operator clicks empty day space or day chrome on Month (without activating an event chip)
- **THEN** the console opens or focuses the SelectedDayAgenda for that local day and does not open the event modal for multiple items at once

#### Scenario: Month overflow opens agenda not dump

- **WHEN** an operator activates a Month “+N more” (or equivalent overflow) control for a day
- **THEN** the SelectedDayAgenda for that day opens or receives focus and EventModal is not opened for multiple items at once

#### Scenario: Event chip still opens EventModal

- **WHEN** an operator activates an event chip on Week or Month
- **THEN** the console opens the event modal for that single item

#### Scenario: Uncontrolled multi-edit dump remains forbidden

- **WHEN** a day is selected or focused on Month after US-111
- **THEN** the console does not present an uncontrolled multi-item dump that replaces EventModal as the primary per-item action surface

## ADDED Requirements

### Requirement: Calendario Month and Week coexistence as planning surface (US-111)

**Calendario** MUST continue to expose **Month** and **Week** as coexisting, reachable views. Week MUST remain useful for near-term operation and MUST NOT regress current chip interactions, density cues, sequence/cadence warnings, or EventModal access.

Month MUST support selecting a day and showing a SelectedDayAgenda listing that day’s blog and LinkedIn items in chronological or other operator-useful order derived from the shared schedule snapshot.

This requirement MUST NOT implement US-112 Drafts IA / Backlog deep workflows, MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`, MUST NOT rename backend contracts or `campaign_id`, MUST NOT rewrite cadence/sequence rule engines, MUST NOT expose the worker API publicly, MUST NOT introduce n8n Execute Command (ADR-0001), and MUST NOT introduce a new browser-owned scheduler or publish engine.

US-106 navigation, US-107 Action Inbox, US-108 Artículos, US-109 Recovery Center, and US-110 LinkedIn Health MUST remain reachable and functional.

#### Scenario: Month and Week remain reachable from Calendario

- **WHEN** an authenticated operator opens Calendario
- **THEN** Week and Month are both reachable via the view switcher and neither permanently hides the other

#### Scenario: Week chip and warning behavior preserved

- **WHEN** the operator uses Week after US-111
- **THEN** event chips, density cues, sequence/cadence warnings, and EventModal access continue to work without regression relative to the pre-US-111 Week surface

#### Scenario: Month day select shows agenda items

- **WHEN** the operator selects a Month day that has schedule items after filters
- **THEN** SelectedDayAgenda lists that day’s blog and LinkedIn items in chronological or operator-useful order from the shared schedule model

#### Scenario: Prior BL-038 surfaces preserved

- **WHEN** US-111 Calendario upgrades are present
- **THEN** Inicio, Artículos, LinkedIn, Drafts IA, Backlog, Sistema Recovery Center, and LinkedIn Health remain reachable from primary navigation or their established mounts

### Requirement: Selected-day agenda desktop and mobile UX (US-111)

SelectedDayAgenda MUST present as:

- **Desktop:** a side agenda/panel adjacent to the calendar so month cells stay readable and detail lives in the agenda
- **Mobile:** a bottom sheet or drawer with touch-friendly actions while the month grid remains navigable

Month cells MUST remain readable at realistic density and MUST NOT become tiny unreadable text blocks; overflow belongs in the agenda.

Primary chip action MUST open details (EventModal). Secondary actions MUST live in detail/agenda, not overload event chips.

Drag-and-drop is NOT required for US-111. If omitted, the UI MUST still provide efficient reschedule controls via existing ScheduleEditor / EventModal paths. If drag-and-drop is later added, it MUST include keyboard and touch fallback plus existing scheduling guardrails.

#### Scenario: Desktop side agenda

- **WHEN** the console is at a desktop width and a Month day with items is selected
- **THEN** SelectedDayAgenda appears as a side panel/agenda and month cells remain readable without packing full detail into the cell

#### Scenario: Mobile bottom sheet

- **WHEN** the console is at a mobile width and a Month day with items is selected
- **THEN** SelectedDayAgenda appears as a bottom sheet or drawer with touch-friendly actions and the month grid remains navigable

#### Scenario: Chip primary opens details

- **WHEN** an operator activates a calendar event chip
- **THEN** the primary action opens item details (EventModal) and does not require a cluttered multi-action chip

#### Scenario: Efficient reschedule without required DnD

- **WHEN** an eligible item needs rescheduling and drag-and-drop is not implemented
- **THEN** the operator can still reschedule efficiently through existing ScheduleEditor / EventModal controls

### Requirement: Calendar channel and state labels (US-111)

Calendar chips and SelectedDayAgenda rows MUST clearly distinguish channel and state using operator-facing labels, covering at least when evidenced:

- blog item
- LinkedIn scheduled (**Programada** / pending)
- LinkedIn waiting to send (**En espera de envío** / queued)
- LinkedIn live (**Publicada en LinkedIn** when API/live evidence exists)
- blog published (**Publicada en blog** / completed blog calendar honesty)
- failed, blocked, cancelled, deferred

Draft or backlog placeholders MUST appear only when supported by existing data. The console MUST NOT invent draft/backlog calendar placeholders as part of US-111.

Raw English wire channel strings (`blog` / `linkedin`) MUST NOT be the only channel cue on primary calendar chips/agenda rows. Backend publication state values remain unchanged; Spanish/operator labels are presentation only.

US-083 honesty MUST hold: queued ≠ live; blog published ≠ LinkedIn API published; `distribution_scheduled` MUST NOT be presented as LinkedIn live.

#### Scenario: LinkedIn scheduled vs waiting vs live

- **WHEN** calendar items include pending, queued, and published-with-live-evidence LinkedIn variants
- **THEN** chips/agenda rows distinguish Programada, En espera de envío, and Publicada en LinkedIn without implying queued items are live

#### Scenario: Blog vs LinkedIn channel is clear

- **WHEN** a local day has both a blog calendar item and a LinkedIn variant
- **THEN** channel is visually and verbally distinguishable on chips/agenda without relying solely on raw wire strings

#### Scenario: No invented draft placeholders

- **WHEN** no draft/backlog calendar placeholder data exists
- **THEN** Calendario does not fabricate draft/backlog placeholder items

### Requirement: Calendar item actions and destinations (US-111)

From a calendar item (via EventModal and/or SelectedDayAgenda detail), the operator MUST be able to open the relevant Publication detail or Article detail when those surfaces exist, and MUST be able to perform eligible **existing** actions only:

- reschedule / postpone
- cancel
- reopen
- publish now
- open blocker
- open Recovery Center or LinkedIn Health when relevant

Actions MUST call existing worker HTTP contracts (defer, calendar update-item-schedule, cancel, reopen, publish-now, replan, and existing navigation destinations). The browser MUST NOT invent new publish/schedule engines or write calendar files directly.

Rescheduling from the calendar MUST preserve US-083 dry-run vs commit honesty and MUST preserve US-084 / US-088 / US-089 cadence, density, and shift-forward rules enforced by the worker (with existing client-side density pre-checks allowed).

Google/JWT console auth and `canMutate` gating MUST be preserved.

#### Scenario: Open article or publication from calendar item

- **WHEN** the operator opens details for a calendar item tied to an article or LinkedIn publication
- **THEN** the console provides a path to Article detail and/or Publication detail as appropriate without requiring SSH or raw metadata files

#### Scenario: Eligible actions reuse worker APIs

- **WHEN** the operator performs reschedule, cancel, reopen, or publish now from a calendar entry point
- **THEN** the console uses existing authenticated worker endpoints and does not invent a browser-owned schedule/publish engine

#### Scenario: Dry-run vs commit remains unmistakable

- **WHEN** a reschedule is previewed under dry-run versus committed for real
- **THEN** the UI clearly distinguishes preview (no mutation) from real commit and does not claim success for a dry-run as a persisted schedule change

#### Scenario: Density or cadence refusal is honest

- **WHEN** a reschedule would violate density or cadence rules
- **THEN** the console does not claim success and surfaces the refusal with a plain next step consistent with existing US-084/US-088/US-089 behavior

### Requirement: Calendar density, local time, and empty or filter honesty (US-111)

Calendar density warnings MUST continue to use authoritative schedule data (unfiltered density membership per US-040K). When filters hide critical failure items, the console MUST keep a visible hidden-critical cue (count, warning, or show-critical affordance). Critical failures MUST NOT be hidden silently.

Calendar MUST show local operator date/time clearly enough to avoid UTC confusion (`America/Bogota` when that is the operator zone, or the console’s configured/browser operator zone already used for US-040I placement). UTC `Z` strings MUST NOT be the primary planning time presentation on agenda rows or chips that show time.

Calendar empty states MUST explain whether there is truly no schedule for the visible period/day or whether filters hid items, with a path to clear or reset filters when filters caused emptiness. SelectedDayAgenda empty states MUST follow the same honesty.

Prefer existing `GET /flow-a/schedule-visibility` and existing mutation endpoints. An additive aggregation endpoint MAY be added only if strictly necessary; inventing a second calendar SoT in the browser is forbidden.

#### Scenario: Density cue when filters hide members

- **WHEN** filters hide one or more density members or critical failures on a local day
- **THEN** density/critical honesty remains cued (unfiltered density and/or hidden-critical affordance) and is not silently dropped

#### Scenario: Agenda uses local time

- **WHEN** SelectedDayAgenda lists items with scheduled times
- **THEN** times are shown in operator-local interpretation with enough timezone clarity to avoid presenting UTC as the primary planning clock

#### Scenario: Empty day vs filter-hidden day

- **WHEN** the selected day has no items after filters but unfiltered items exist for that day
- **THEN** the agenda empty state indicates filters hid items and offers a clear/reset filters path

#### Scenario: Truly empty day

- **WHEN** the selected day has no schedule items even before filters
- **THEN** the agenda shows an honest empty state that does not claim a filter problem

### Requirement: US-111 evidence and Story-accepted gate

Automated evidence for US-111 MUST include frontend tests covering:

- Month and Week coexistence under Calendario
- Selected-day agenda behavior
- Item channel/state labels
- Local time presentation on the agenda/calendar planning surface
- Hidden-critical cue when filters hide criticals
- Reschedule dry-run vs commit / guardrail honesty
- Empty vs filter-hidden states

Backend/API contract tests are required only if a new aggregation endpoint is added.

Story accepted for US-111 still requires a desktop and mobile visual walkthrough (or equivalent operator visual evidence). Vitest alone MUST NOT mark the story Story accepted.

#### Scenario: Vitest covers planning-surface contracts

- **WHEN** the US-111 change is implemented
- **THEN** automated frontend tests cover month/week coexistence, selected-day agenda, state labels, local time, hidden-critical cue, reschedule guardrails, and empty/filter states

#### Scenario: Story accepted remains walkthrough-gated

- **WHEN** Vitest for US-111 passes
- **THEN** CURRENT-STATE / progress language records implemented pending desktop/mobile visual walkthrough and does not claim Story accepted from tests alone
