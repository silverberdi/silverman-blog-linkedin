## ADDED Requirements

### Requirement: Authority Manager uses Spanish-first compact operator chrome

Authority Manager SHALL present primary operator-facing chrome, navigation, controls, session labels, mode labels, and routine action labels in Spanish. English backend terms MAY appear only in diagnostics, code/test identifiers, immutable API fields, or quoted external error details. The product name **Silverman** MAY remain branded text, but primary workflow labels MUST be Spanish.

#### Scenario: Primary shell avoids mixed language

- **WHEN** an operator opens the console shell
- **THEN** the visible primary actions use Spanish labels such as Actualizar, Filtros, Herramientas, Vista previa, Aplicar cambios, Iniciar sesión, and Cerrar sesión
- **AND** labels such as Refresh, Tools, Dry-run, Commit, Sign in, Close, and Clear session do not appear as primary operator-facing chrome
- **AND** technical/API wording remains available only in secondary diagnostic or advanced contexts

### Requirement: Operational messages are concise by default with progressive detail

Operational messages SHALL prioritize the state and next action in the first view. Long explanations such as "por qué importa", "qué no hará el sistema automáticamente", raw diagnostics, and backend reasons SHALL be available through disclosure, details, or advanced sections when useful, instead of always consuming primary screen space.

#### Scenario: Compact message exposes key decision first

- **WHEN** Inicio or an event/detail surface shows a primary operational message
- **THEN** the first visible content identifies what happened and the recommended next action
- **AND** longer explanation is collapsed or visually secondary by default
- **AND** expanding detail does not mutate data or trigger backend calls

### Requirement: Console controls use dense modern sizing without losing mobile usability

The console SHALL use compact tool-style controls on desktop while preserving at least 44px touch targets on mobile. Primary actions SHALL remain visually distinct, but secondary controls SHALL not dominate page width or height.

#### Scenario: Header and Inicio controls are dense on desktop

- **WHEN** the console is viewed at laptop or wider desktop widths
- **THEN** header controls and Inicio quick actions fit in compact rows without excessive button height
- **AND** only the most important action on a surface receives primary visual weight
- **AND** controls do not wrap into large landing-page style button blocks unless the viewport requires it

#### Scenario: Mobile keeps touch-safe controls

- **WHEN** the console is viewed at common mobile widths
- **THEN** controls remain at least 44px high
- **AND** compact density does not require horizontal scrolling for primary workflows

### Requirement: Inicio behaves as a dense operator cockpit

Inicio SHALL act as a compact operational cockpit, not a long explanatory page. It SHALL show one top priority when present, compact quick actions, compact operational counts, freshness/session state, and a scannable action list. Explanatory onboarding copy SHALL not dominate the first viewport.

#### Scenario: Inicio first viewport is scannable

- **WHEN** an authenticated operator opens Inicio with operational data loaded
- **THEN** the first viewport shows the current operational state, top priority or calm state, shortcuts, and counts
- **AND** action list rows show severity, title, next action, and concise context without repeating full "Qué pasó / Qué hacer ahora" prose per row
- **AND** raw item types, campaign IDs, backend states, and long diagnostic text remain secondary

### Requirement: US-116 preserves existing product contracts and pending story boundaries

US-116 SHALL be a frontend UX refinement within BL-038. It MUST NOT introduce X/Twitter publishing, effectiveness analytics dashboards, metric auto-fetching, new publication paths, new browser-owned schedulers, direct LinkedIn publish bypasses, scraping, or changes to Flow A/Flow B/backend schedule rules. US-113, US-114, and US-115 remain pending Story accepted until operator walkthrough.

#### Scenario: Future backlog items are not implemented accidentally

- **WHEN** US-116 is implemented
- **THEN** publication in X/Twitter remains a separate future product capability
- **AND** effectiveness analysis remains a separate future product capability built on the existing US-053 through US-056 metrics contracts
- **AND** BL-038 status is updated only for US-116 implementation evidence, not for operator acceptance of US-113/US-114/US-115
