# Spec Delta

## Purpose

Provides an operator-facing article administration contract in which content, lifecycle evidence, publication planning, and destructive actions are understandable and executable without raw metadata inspection.

## ADDED Requirements

### Requirement: Article preview shows editorial content
The authenticated article administration surface SHALL provide a preview that renders the selected article's title and Markdown body as readable editorial content, with no raw JSON or technical console as the primary view.

#### Scenario: Operator previews an article
- **WHEN** the operator selects `Ver preview` for an article that exists
- **THEN** a modal or detail surface shows the article title and rendered body content

#### Scenario: Preview target is missing
- **WHEN** the selected article cannot be resolved
- **THEN** the surface shows a clear not-found error and does not display stale content as current

### Requirement: Article content is editable
The authenticated article administration surface SHALL allow an operator to edit and save the article's Markdown content through a validated server-side operation with optimistic concurrency.

#### Scenario: Operator saves valid edits
- **WHEN** the operator changes article content and saves against the current version
- **THEN** the worker validates and persists the content, and the list/preview reflect the saved version

#### Scenario: Concurrent edit is detected
- **WHEN** the article changed after the editor loaded it
- **THEN** the save is rejected with a concurrency error and the operator is asked to reload before overwriting

#### Scenario: Invalid content is rejected
- **WHEN** the edited content fails the existing article validation rules
- **THEN** no content or publication metadata is changed and the validation reason is shown in the editor

### Requirement: Article deletion is explicit and complete
The authenticated article administration surface SHALL provide a confirmed delete operation that removes the selected article from the administration view and prevents its pending publication work from continuing.

#### Scenario: Operator confirms deletion
- **WHEN** the operator confirms deletion for an article
- **THEN** the worker performs an authenticated idempotent deletion, the article disappears from the list, and its pending Blog/LinkedIn schedule is cancelled or marked non-executable

#### Scenario: Operator cancels deletion
- **WHEN** the operator dismisses the confirmation
- **THEN** no article, campaign, calendar item, or publication schedule is changed

#### Scenario: Already deleted article is deleted again
- **WHEN** a delete request is repeated for an article already absent
- **THEN** the worker returns an idempotent success or not-found result without deleting another article

### Requirement: Blog and LinkedIn scheduling is edited in one modal
The operator SHALL be able to choose Blog and LinkedIn publication date/time values in one scheduling modal. The worker SHALL store canonical UTC values and SHALL reject a LinkedIn time earlier than the Blog time.

#### Scenario: Valid schedule is saved
- **WHEN** the operator selects future Blog and LinkedIn times with LinkedIn at or after Blog
- **THEN** the schedule is persisted atomically and the returned values are displayed in the operator's local timezone

#### Scenario: LinkedIn precedes Blog
- **WHEN** the operator chooses a LinkedIn time earlier than the Blog time
- **THEN** the modal blocks submission with a plain-language validation message and no schedule is changed

#### Scenario: Schedule update races another writer
- **WHEN** the calendar or campaign schedule version changed before save
- **THEN** the worker rejects the write without partial updates and asks the operator to reload

### Requirement: Article table exposes channel status honestly
The article table SHALL show independent Blog, LinkedIn, and X status indicators. Indicators SHALL use white for not done, red for failed, green for completed, and gray for a channel that is not operational; X SHALL be gray and SHALL NOT block Blog or LinkedIn actions.

#### Scenario: Mixed publication evidence is shown
- **WHEN** Blog is completed, LinkedIn has failed, and X is not operational
- **THEN** the row shows green Blog, red LinkedIn, and gray X indicators with accessible labels

#### Scenario: Pending channel is shown
- **WHEN** a channel has no completed or failed evidence
- **THEN** its indicator is white and is labeled as pending rather than completed

### Requirement: Article table uses editorial identity fields
The article table SHALL omit the `Canal` column, show the application's article creation date in `Fecha`, and show the originating `Flujo` as Flow A or Flow B.

#### Scenario: Article row is rendered
- **WHEN** an article has creation metadata and a flow type
- **THEN** the row shows creation date and the corresponding Flow A/Flow B label, without a Canal column

#### Scenario: Missing flow evidence is not guessed
- **WHEN** an article lacks a valid flow type
- **THEN** the row shows an explicit unknown/unclassified label and does not infer a flow from channel or status

### Requirement: Article actions are content-oriented
The article action column SHALL expose preview, edit, scheduling, and delete actions using accessible icon controls with tooltips or labels, and SHALL not expose a technical data dump as the preview action.

#### Scenario: Operator uses an action
- **WHEN** the operator focuses or hovers an article action icon
- **THEN** its accessible label identifies the editorial action (`Ver preview`, `Editar`, `Programar`, or `Eliminar`)
