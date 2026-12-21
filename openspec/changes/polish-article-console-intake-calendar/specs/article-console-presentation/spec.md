# Spec Delta

## Purpose

Make the primary editorial console readable and aligned with operator terminology and daily calendar use.

## ADDED Requirements

### Requirement: Channel indicators are legible
The Artículos status column SHALL render Blog, LinkedIn, and X indicators at a size readable at normal desktop and narrow widths, preserving accessible labels and semantic colors.

#### Scenario: Operator scans status
- **WHEN** the operator views an article row
- **THEN** each channel icon is visibly larger than the surrounding text and its accessible label still identifies channel and state

### Requirement: Flow labels are operator-facing
The grid SHALL show `Human` for Flow A and `IA` for Flow B, without exposing the internal `Flow A` / `Flow B-origin` labels as the primary value.

#### Scenario: Article origin is displayed
- **WHEN** an article originated in Flow A or Flow B
- **THEN** the `Flujo` cell displays `Human` or `IA` respectively

### Requirement: Monthly Inicio calendar is the default centered surface
Inicio SHALL open with the monthly calendar selected by default, and the calendar surface SHALL be centered within the available content width with no persistent left-biased empty area.

#### Scenario: Operator opens Inicio
- **WHEN** the console is opened without a saved view preference
- **THEN** the monthly view is active and the calendar is centered/expanded inside the main content container
