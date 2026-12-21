# Spec Delta

## Purpose

Provides a focused article list experience where content previews, channel actions, scheduling controls, and validated creation match the operator's editorial mental model.

## ADDED Requirements

### Requirement: Article list has no persistent technical detail panel
The Artículos work area SHALL show the article grid and its actions without rendering a persistent lower detail card as part of the primary page.

#### Scenario: Operator opens Artículos
- **WHEN** the operator navigates to Artículos
- **THEN** the primary surface contains the grid and its controls, with no persistent pipeline/diagnostics detail card below it

### Requirement: Preview renders article content
The preview action SHALL render the article title and Markdown content as formatted readable content, including headings, paragraphs, lists, links, and emphasis, without exposing raw Markdown syntax as the primary presentation.

#### Scenario: Operator opens preview
- **WHEN** the operator clicks `Ver preview`
- **THEN** a modal shows formatted article content and the title, while preserving safe link handling

### Requirement: Grid uses creation date and editorial columns
The article grid SHALL place `Creado` before the article title, use the application's article creation timestamp, and retain `Estado`, `Flujo`, and `Acciones` without a `Canal` column.

#### Scenario: Article row is displayed
- **WHEN** an article has creation metadata
- **THEN** its creation date appears in the first date column labeled `Creado`

### Requirement: Channel indicators expose eligible immediate action
When a Blog or LinkedIn indicator is pending (white) and the channel is operational and eligible, selecting it SHALL offer an immediate-send action with an explicit confirmation and shall not claim success before the worker returns publication evidence. X SHALL remain gray and non-actionable while X is disabled.

#### Scenario: Pending LinkedIn is actionable
- **WHEN** the operator selects a white LinkedIn indicator for an eligible article
- **THEN** the UI offers `Enviar ahora` and only updates to completed after the authenticated worker confirms the operation

#### Scenario: Non-operational X is selected
- **WHEN** the operator selects the gray X indicator while X is disabled
- **THEN** the UI explains that X is not operativo and does not offer a send action

### Requirement: Channel indicators use recognizable icons
The state column SHALL use recognizable Blog, LinkedIn, and X icons with accessible labels and the existing semantic colors: white pending, red failed, green completed, and gray non-operational.

#### Scenario: Channel icon is inspected
- **WHEN** the operator focuses or hovers a channel icon
- **THEN** its accessible label identifies the channel and current state

### Requirement: Schedule modal enables only valid channels
The scheduling modal SHALL enable Blog, LinkedIn, and X inputs according to current publication evidence and channel enablement. When Blog is already published, Blog SHALL be read-only and only LinkedIn remains editable; X SHALL be disabled while X is not operational and become editable when X enablement is true.

#### Scenario: Blog already published
- **WHEN** an article has authoritative Blog published evidence
- **THEN** the modal shows Blog as published/read-only and permits editing LinkedIn only

#### Scenario: X disabled
- **WHEN** X enablement is false
- **THEN** the X schedule input is visible but disabled with an explanation

### Requirement: Create new validates and adds the article
The `Crear nuevo` component SHALL let the operator select one Markdown file, run the existing server-side validation flow, and add the resulting article to the grid only after validation/commit succeeds.

#### Scenario: Valid Markdown is committed
- **WHEN** the operator selects a valid Markdown file and confirms the validated upload
- **THEN** the worker commits it through the existing upload path and the new article appears in the grid after refresh

#### Scenario: Invalid Markdown is selected
- **WHEN** the selected file fails validation
- **THEN** the component shows the validation errors and does not add a row or mutate the ready intake
