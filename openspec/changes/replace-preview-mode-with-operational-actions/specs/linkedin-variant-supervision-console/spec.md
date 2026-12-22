# Spec Delta

## MODIFIED Requirements

### Requirement: Preview versus real change is unmistakable for existing LinkedIn controls (US-083)

For existing LinkedIn console mutations, the normal eligible operator path MUST be real and committed, with action-specific confirmation and honest outcomes. A global dry-run/preview switch MUST NOT govern normal UI actions. Internal diagnostics MAY remain non-mutating, and real outcomes MUST NOT claim LinkedIn publication without evidence.

#### Scenario: Dry-run default is explicit before submit

- **WHEN** an internal diagnostic caller requests a dry-run mutation
- **THEN** the diagnostic path indicates that no lasting change will be made, while the normal operator UI does not expose a global dry-run default

#### Scenario: Preview outcome cannot be mistaken for real

- **WHEN** an internal dry-run mutation returns success
- **THEN** the result states that no lasting change was made and is not presented as a saved schedule, cancellation, or publication

#### Scenario: Real outcome states committed without false LinkedIn live claim

- **WHEN** an eligible authenticated operator performs a real edit, defer, cancel, reopen, or schedule action
- **THEN** the console states that the change was committed/saved and does not claim LinkedIn API publication without evidence

#### Scenario: Real action is the normal operator path

- **WHEN** an authenticated operator opens an eligible action
- **THEN** the UI presents the real operation and action-specific confirmation without a global preview switch

#### Scenario: Successful real outcome is explicit

- **WHEN** a real mutation succeeds
- **THEN** the console refreshes authoritative state and shows the persisted result

#### Scenario: Diagnostic dry-run remains non-operational

- **WHEN** an internal diagnostic caller requests dry-run
- **THEN** the worker performs no lasting change and the operator workflow remains unchanged

## ADDED Requirements

### Requirement: Operational actions remain gated by session and item eligibility

For actions the console supports, availability MUST reflect real eligibility and session mutation capability (`canMutate`). A non-mutating or expired session MUST NOT be able to invoke a mutation by opening a disabled control or by replaying stale client state.

#### Scenario: Non-mutating session is blocked

- **WHEN** `canMutate` is false or the session is expired
- **THEN** mutation controls are disabled with a plain-language reason and no mutation request is issued

#### Scenario: Eligible mutating session can act

- **WHEN** `canMutate` is true and worker truth marks an item eligible
- **THEN** the corresponding action is enabled and its committed result refreshes the calendar and authoritative item state

