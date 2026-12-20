## ADDED Requirements

### Requirement: Authority Manager uses a Tailwind visual system for migrated surfaces

Authority Manager SHALL use Tailwind CSS as the visual-system layer for migrated React + TypeScript + Vite console surfaces. Migrated surfaces MUST use reusable Tailwind-based patterns for layout, navigation, cards, badges, alerts, modals/drawers, data grids/tables, progress, charts, controls, responsive behavior, and dark theme. Implementations MUST NOT use paid UI components or paid Tailwind kits.

#### Scenario: Migrated surface has no competing legacy layout

- **GIVEN** a console surface has been migrated under BL-040
- **WHEN** the implementation is reviewed
- **THEN** the visible layout is controlled by Tailwind-based primitives
- **AND** old competing handcrafted CSS/layout selectors for that surface have been removed, retired, or proven unused by a documented audit
- **AND** the surface passes responsive checks without clipped text, overlap, horizontal overflow, one-word vertical columns, or unjustified blank first-viewport regions

#### Scenario: Component source is acceptable

- **WHEN** a migrated surface uses component primitives, charts, or icons
- **THEN** they are implemented with project-owned code or free/open-source dependencies
- **AND** paid UI kits, paid templates, proprietary copied components, or closed-source design assets are not used

### Requirement: Global shell is one coherent responsive control-center frame

Authority Manager SHALL expose one branded responsive app shell aligned with SILVERMAN/Consola Silverman, environment state, account/session state, and primary navigation. The shell MUST avoid duplicated navigation concepts, inert tools menus, oversized status/footer chrome, and broken primary routes.

#### Scenario: Primary navigation routes are functional

- **GIVEN** the operator opens the authenticated console
- **WHEN** they use primary navigation
- **THEN** each destination opens a purposeful implemented work area or a useful empty state
- **AND** no primary nav item opens a blank page, inert placeholder, or duplicate page without distinct operator value

#### Scenario: LinkedIn is not duplicated as a top-level planning page

- **GIVEN** Calendar and Article detail expose LinkedIn publication planning and actions
- **WHEN** the shell is migrated under BL-040
- **THEN** a separate LinkedIn top-level destination is removed or redirected
- **UNLESS** a future accepted story defines a distinct LinkedIn-only operator job

### Requirement: Inicio is an operational intelligence dashboard

Authority Manager SHALL present Inicio as a visual dashboard for the complete operation. The dashboard MUST summarize operational health, risks, upcoming work, publication coverage, channel activity, and effectiveness readiness across Blog, LinkedIn, and X.

#### Scenario: Dashboard communicates full operation state

- **GIVEN** the operator opens Inicio on desktop or mobile
- **WHEN** operational data is available
- **THEN** the first viewport shows health, active risks, upcoming publications, channel activity, coverage, and effectiveness readiness
- **AND** dashboard items provide functional actions to resolve or inspect the most important issues
- **AND** passive duplicate lists are avoided unless they add prioritization, status, or direct action value

#### Scenario: Dashboard handles missing data honestly

- **GIVEN** follower, interaction, traffic, or effectiveness data is unavailable or not configured
- **WHEN** the dashboard renders metrics
- **THEN** the UI labels the metric as unavailable/not configured/manual-only/sin evidencia as appropriate
- **AND** it does not display misleading zeros or fabricated trends

### Requirement: Alarms are actionable and may use bounded DeepSeek suggestions

Authority Manager SHALL make operational alarms actionable. Each alarm MUST explain what happened, why it matters, and what the operator can do next, then route to a functional workflow or state why no workflow is available. DeepSeek MAY assist with suggestions, content repair, or evidence summaries only with explicit operator confirmation before mutation.

#### Scenario: Alarm action opens a functional workflow

- **GIVEN** the dashboard shows an operational alarm
- **WHEN** the operator selects the primary action
- **THEN** the console opens the relevant repair, generate, correct, retry, cancel, reconnect, upload, article, calendar, or system workflow
- **AND** the action does not lead to a blank route or generic page with no next step

#### Scenario: DeepSeek suggestion is gated

- **GIVEN** an alarm is eligible for AI assistance
- **WHEN** the operator asks for a suggestion
- **THEN** DeepSeek receives only necessary non-secret evidence
- **AND** the UI marks the result as a suggestion
- **AND** no content, schedule, provider state, or publication state is mutated until the operator explicitly confirms an existing safe action

### Requirement: Calendar is the unified Tailwind planning surface

Authority Manager Calendar SHALL be the unified planning/control surface for Blog, LinkedIn, and X. Week and Month views MUST use the same Tailwind visual language, compact control row, channel/status badges, date navigation, agenda/detail workflows, and responsive behavior.

#### Scenario: Calendar uses a free standard calendar engine without premium features

- **GIVEN** the calendar is migrated under BL-040 / US-123
- **WHEN** Week or Month renders
- **THEN** it MAY use FullCalendar Standard under the MIT license for date grid mechanics
- **AND** it MUST NOT use FullCalendar Premium/Scheduler plugins, paid component kits, or license-key-gated features
- **AND** the visible operator experience remains Spanish-first, dark themed, responsive, and wired to the console's existing event modal, day agenda, repair, schedule, publish, and cancel actions

#### Scenario: Week and Month share interaction quality

- **GIVEN** the operator switches between Week and Month
- **WHEN** each view renders the same schedule data
- **THEN** controls, badges, actions, density handling, hidden-critical cues, and detail workflows remain visually and behaviorally consistent
- **AND** low-value static explanatory text and duplicate visible item counts are not used as layout filler

#### Scenario: Calendar item exposes useful detail

- **GIVEN** a Blog, LinkedIn, or X item appears in Calendar
- **WHEN** the operator opens it
- **THEN** the detail view shows channel, state, local time, content/evidence where available, blockers, and eligible actions
- **AND** scheduling/publish/cancel/repair actions preserve existing backend guardrails and dry-run/commit honesty

### Requirement: Work areas have distinct operational purpose

Authority Manager SHALL present Artículos, Borradores IA, Reserva, and Sistema as distinct purposeful work areas. Each page MUST use the Tailwind visual system, Spanish-first copy, dense but readable layouts, and functional actions or useful empty states.

#### Scenario: Sistema translates technical failures

- **GIVEN** a system endpoint returns HTML, auth failure, private-hop mismatch, provider unavailable, or malformed JSON
- **WHEN** Sistema renders the failure
- **THEN** the primary UI explains the likely operational problem in Spanish
- **AND** raw errors such as `Unexpected token '<'` appear only in diagnostics
- **AND** the page provides a next step when one exists

### Requirement: Link integrity and visual QA are acceptance gates

Authority Manager BL-040 stories SHALL include link integrity, route availability, responsive visual QA, and CSS debt audit evidence before acceptance.

#### Scenario: Primary links are validated

- **WHEN** the UI quality gate runs
- **THEN** every primary route and registered dashboard/alarm/action link opens a functional page, modal, drawer, or explicit disabled reason
- **AND** no link opens a blank page, inert placeholder, or unhandled route

#### Scenario: Responsive visual checks pass

- **WHEN** migrated surfaces are checked at mobile, tablet, laptop, and wide desktop widths
- **THEN** text remains readable
- **AND** controls do not overlap
- **AND** first-viewport space is intentional rather than empty or overloaded
