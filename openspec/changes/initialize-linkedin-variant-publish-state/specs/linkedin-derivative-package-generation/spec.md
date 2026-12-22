# Spec Delta

## MODIFIED Requirements

### Requirement: Variant and package metadata

Each generated or safely recovered `variants[]` entry MUST include `publish_state` set to `pending` when the package is successfully persisted. Package generation MUST NOT publish to LinkedIn or advance a variant beyond `pending`.

#### Scenario: Successful package is schedulable

- **WHEN** package generation completes with valid artifacts and hashes
- **THEN** every persisted variant has `publish_state` `pending`

#### Scenario: Safe recovery is schedulable

- **WHEN** an orphan artifact is recovered with valid content and hash evidence
- **THEN** its reconstructed variant metadata has `publish_state` `pending`

#### Scenario: Invalid artifact is not promoted

- **WHEN** an artifact is missing or its hash does not match metadata
- **THEN** the worker does not assign `pending` and returns the existing package integrity error

### Requirement: Package idempotency

When an idempotent package already has valid artifacts but its variant entries lack `publish_state`, the worker MUST persist those entries with `publish_state` `pending` before returning the completed result.

#### Scenario: Legacy package normalization

- **WHEN** a valid `derivatives_generated` package has null or missing variant publish states
- **THEN** the worker normalizes those states to `pending` and returns the package as completed
