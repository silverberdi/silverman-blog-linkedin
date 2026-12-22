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

#### Scenario: Metadata stores paths not bodies

- **WHEN** package generation succeeds and campaign metadata is written
- **THEN** the campaign JSON contains `artifact_relative_path` and `derivative_content_sha256` per variant and does not contain generated LinkedIn post body text

#### Scenario: HTTP response excludes generated bodies

- **WHEN** package generation succeeds for an authenticated valid request
- **THEN** the HTTP response includes paths, hashes, variant IDs, provider/model, and status fields only and does not include `generated_draft_content` or variant body text

#### Scenario: Package object recorded

- **WHEN** package generation succeeds
- **THEN** campaign metadata includes `linkedin_package` with `package_id`, `idempotency_key`, `package_status`, `generated_at`, `variant_ids`, and `article_preview`

#### Scenario: Variant preview summary recorded

- **WHEN** package generation succeeds and article preview metadata is resolved
- **THEN** each generated variant entry includes `article_preview_status` and `public_image_url` when available without variant body text

### Requirement: Package idempotency

When an idempotent package already has valid artifacts but its variant entries lack `publish_state`, the worker MUST persist those entries with `publish_state` `pending` before returning the completed result.

#### Scenario: Legacy package normalization

- **WHEN** a valid `derivatives_generated` package has null or missing variant publish states
- **THEN** the worker normalizes those states to `pending` and returns the package as completed

#### Scenario: Idempotent rerun after derivatives_generated

- **WHEN** package generation is requested again for a campaign already `derivatives_generated` with matching package idempotency key and variant hashes
- **THEN** response `status` is `completed`, no files are regenerated, and no duplicate state history is appended

#### Scenario: Content hash change blocks idempotent reuse

- **WHEN** source content changes after a prior successful package generation
- **THEN** the operation fails with `linkedin_package_source_hash_changed`
