# Spec Delta

## Purpose

Provides one authoritative, operator-facing capability model for article and LinkedIn actions. It prevents the UI from presenting actions that cannot be committed and gives a plain-language reason whenever the worker blocks an operation.

## ADDED Requirements

### Requirement: Backend returns action capabilities per article

The authenticated article projection MUST return explicit capabilities for package generation, scheduling, rescheduling, editing, and immediate publication, together with a stable blocked reason when a capability is false.

#### Scenario: Eligible article exposes operational actions

- **WHEN** an authenticated operator reads an article with a valid blog publication and pending LinkedIn variants
- **THEN** the response marks package generation, scheduling, and rescheduling according to current backend truth and includes no preview-only substitute action

#### Scenario: Blocked action explains the cause

- **WHEN** an article cannot be scheduled because the package is missing, the session is non-mutating, or the campaign state is not eligible
- **THEN** the response marks scheduling unavailable and returns a stable reason that identifies the next required action

### Requirement: UI renders only executable mutations

The console MUST disable mutation controls when the corresponding capability is false and MUST NOT open a mutation dialog through a stale, forced, or indirect client interaction.

#### Scenario: Preview or anonymous session cannot open mutation

- **WHEN** the session lacks mutation capability
- **THEN** package, schedule, edit, reschedule, and publish controls are visibly unavailable and no mutation dialog opens

#### Scenario: Capability changes after refresh

- **WHEN** a package is generated, a schedule is saved, or a session expires
- **THEN** the console refreshes capabilities and updates enabled actions before allowing another mutation

### Requirement: Mutation results include persisted evidence

Every successful package, schedule, edit, reschedule, or publication operation MUST return the authoritative persisted state needed to update the article table, calendar, and action capabilities without guessing.

#### Scenario: Schedule confirmation is evidence-backed

- **WHEN** an operator saves a LinkedIn anchor
- **THEN** the response includes the saved anchor, all calculated variant times, pending/live states, and the capabilities after the write

#### Scenario: Failed mutation is not reported as saved

- **WHEN** the worker rejects a mutation or cannot persist it
- **THEN** the response is an error with a stable reason and the UI keeps the prior state instead of showing a success toast

### Requirement: Routine operational actions do not expose dry-run as the normal mode

The normal article workflow MUST NOT require a user-facing global dry-run/commit switch. Internal dry-run parameters MAY remain for automated tests or diagnostics, but they MUST NOT be used as the operator’s scheduling or package-generation path.

#### Scenario: Operator schedules normally

- **WHEN** an authenticated operator chooses a future LinkedIn date and confirms scheduling
- **THEN** the worker persists the schedule directly and the UI reports the real result without presenting a preview-only outcome

#### Scenario: Internal diagnostic does not alter the normal UI

- **WHEN** a test or diagnostic caller uses an internal dry-run parameter
- **THEN** no production article state changes and the operator workflow remains unchanged

### Requirement: Mutation success is campaign-scoped and read-after-write verified

Package and schedule mutations MUST return the requested campaign identity and enough persisted state to verify a fresh projection. The worker or client MUST reject success when the response belongs to another campaign, the package is not visible after refresh, or the saved anchor/calendar projection diverges from the requested campaign and time.

#### Scenario: Package disappears after generation

- **WHEN** package generation returns but a fresh campaign projection still has no LinkedIn package for the requested campaign
- **THEN** the operation is reported as a persistence failure and the UI does not present the package as ready

#### Scenario: Schedule response targets another campaign

- **WHEN** a schedule response or refreshed calendar item has a campaign identity different from the requested article
- **THEN** the operation fails closed with `campaign_identity_mismatch` and the prior UI state remains unchanged

#### Scenario: Schedule projection diverges

- **WHEN** a schedule save reports success but the fresh article/calendar projection does not contain the requested anchor for that campaign
- **THEN** the UI reports a persistence mismatch instead of closing the action as successfully scheduled

