## ADDED Requirements

### Requirement: Authority Manager presents clear responsive operational UX

The Authority Manager console SHALL present primary operator surfaces as clear operational product screens rather than technical dumps. The console SHALL use structured chunks, badges, status indicators, modals/drawers or focused panels, and responsive layouts to help an operator understand the current operational state and next action.

Primary operational messages SHOULD follow the structure:

- what happened
- why it matters
- what to do now
- what the system will not do automatically, when relevant

Technical diagnostics, raw IDs, backend field names, and paths SHALL remain secondary to the main operator copy.

#### Scenario: Inicio is a command center

- **WHEN** an authenticated operator opens Inicio
- **THEN** the console shows a scannable command-center layout with top priority, quick actions, operational freshness, and operational counts
- **AND** the top priority explains what happened, why it matters, and what to do now
- **AND** the UI does not present operational counts as reach, engagement, or performance analytics

#### Scenario: Artículos frames state and attention as operator decisions

- **WHEN** an operator opens Artículos
- **THEN** the console shows article summary metrics and status badges
- **AND** article detail explains the article state, why attention matters when blocked, and the next safe action
- **AND** diagnostics remain available but secondary

#### Scenario: Markdown upload uses a guided stepper

- **WHEN** an operator opens the US-113 Subir Markdown flow
- **THEN** the console presents a guided sequence for file selection, validation preview, mode choice, commit, and result
- **AND** each step uses clear operator copy instead of raw backend status as the primary message
- **AND** result copy distinguishes ready, processed now, scheduled on LinkedIn, and live on LinkedIn

#### Scenario: Failed LinkedIn recovery proposes but does not impose schedule

- **WHEN** an operator opens recovery for a failed LinkedIn publication
- **THEN** the console shows the attempted draft, public blog URL, failure evidence, and required manual confirmation when applicable
- **AND** the console proposes a future recovery schedule using visible calendar capacity and preferred operating windows
- **AND** the operator can accept the proposal or choose a different local date/time before preview or real requeue
- **AND** requeue uses the existing `/queue-linkedin-publication` recovery contract without scraping or LinkedIn read-permission dependency

#### Scenario: Responsive behavior remains usable

- **WHEN** the console is used on common mobile widths
- **THEN** primary actions remain touch-friendly
- **AND** operational messages, steppers, filters, and result timelines avoid required horizontal scrolling

#### Scenario: No business behavior changes

- **WHEN** US-114 is applied
- **THEN** existing US-106 through US-113 capabilities remain reachable
- **AND** the redesign does not add backend endpoints, direct LinkedIn publishing, browser-owned schedulers, Flow A/Flow B rule changes, n8n Execute Command, public worker API exposure, or a second ingest pipeline
