# x-publication-control Specification

## Purpose

Provide a reversible, operator-visible control for X publication so external Buffer sends can be stopped immediately without deleting, losing, or otherwise disabling the drafts and schedules that still need operator management.

## Requirements

### Requirement: X publication control has a persisted enabled state

The system SHALL maintain one persisted X publication control with `enabled` or `disabled` state, last-change timestamp, actor identity, and optional reason. A missing control record SHALL resolve to the configured environment baseline, and the safe baseline SHALL be disabled when no explicit enablement exists.

#### Scenario: Control is disabled by default
- **WHEN** the worker has no persisted control and no explicit enabled environment setting
- **THEN** X publication is reported as disabled and real provider sends are blocked

#### Scenario: Operator disables X publication
- **WHEN** an authenticated operator updates the control to `disabled`
- **THEN** the new state and audit metadata are persisted and subsequent real X sends are blocked without deleting or changing scheduled drafts

### Requirement: Disabled control blocks every real X provider send

Before any real X/Buffer provider request, the system MUST re-read the effective control and fail closed when it is disabled. The response MUST use a structured `x_publication_disabled` reason, MUST identify that the post was not sent, and MUST make zero provider requests.

#### Scenario: Due-post processing is disabled
- **WHEN** an operator or scheduler calls real due-post processing while X publication is disabled
- **THEN** each targeted post remains unsent, the result reports `x_publication_disabled`, and Buffer is not called

#### Scenario: Publish-now is disabled
- **WHEN** an operator requests publish-now while X publication is disabled
- **THEN** the request is rejected with the same structured disabled reason and no external post is created

### Requirement: Operators can inspect and change the control through authenticated HTTP

The worker SHALL expose authenticated read and update operations for the effective X publication control. Enabling MUST require an explicit operator confirmation field, and update responses SHALL return the effective state and audit metadata without exposing credentials.

#### Scenario: Operator reads control state
- **WHEN** an authenticated operator requests X publication control
- **THEN** the response includes `enabled`, source/effective-state information, last changed timestamp, actor, and optional reason

#### Scenario: Enable requires confirmation
- **WHEN** an operator submits an enable update without the required explicit confirmation
- **THEN** the worker rejects the update with a structured 4xx response and leaves the prior state unchanged

#### Scenario: Unauthorized update is rejected
- **WHEN** an unauthenticated or invalidly authenticated caller submits a control update
- **THEN** the worker rejects it and does not mutate the control or call Buffer

### Requirement: Non-send X operations remain available while publication is disabled

Disabling X publication MUST NOT prevent dry-run generation, draft text editing, rescheduling, cancellation, health inspection, or reading campaign metadata. These operations MUST NOT call the Buffer provider.

#### Scenario: Operator edits a disabled draft
- **WHEN** an operator edits or reschedules an X draft while publication is disabled
- **THEN** the metadata change succeeds under its existing validation rules and the post remains unsent

#### Scenario: Dry-run remains safe
- **WHEN** an operator runs X generation or publication in dry-run mode while disabled
- **THEN** the system returns the normal preview/blocked information without making a Buffer request

### Requirement: Health and operator UI expose the disabled state honestly

X Health and the Authority Manager system surface SHALL distinguish an intentional disabled control from provider misconfiguration or provider failure, including the blocked reason and the action needed to re-enable sending.

#### Scenario: Health reports intentional pause
- **WHEN** X publication is disabled by the operator and credentials are otherwise configured
- **THEN** X Health reports a disabled/paused state with `x_publication_disabled`, not a misleading provider-ready state

#### Scenario: UI confirms re-enable
- **WHEN** an operator chooses to enable X publication in the Authority Manager
- **THEN** the UI requires explicit confirmation, shows the resulting state, and refreshes health/control data without implying that any queued post was sent
