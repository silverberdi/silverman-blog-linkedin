# Spec Delta

## MODIFIED Requirements

### Requirement: Campaign eligibility for distribution scheduling

Distribution scheduling MUST require campaign metadata, Flow A ownership, a valid LinkedIn package, matching variant metadata, existing artifacts, and matching artifact hashes. A campaign in `derivatives_generated`, `distribution_scheduled`, or `flow_a_complete` is schedulable only when it still has at least one `pending`, `queued`, or `scheduled` LinkedIn variant. A fully published campaign MUST remain non-schedulable.

Distribution scheduling MUST be rejected when:

- campaign metadata does not exist (`linkedin_schedule_campaign_not_found`)
- `flow` is not `flow_a` (`linkedin_schedule_flow_not_allowed`)
- state is before `derivatives_generated` (`linkedin_schedule_invalid_campaign_state`)
- state is `distribution_complete`, or `flow_a_complete` with no eligible pending/queued/scheduled variants (`linkedin_schedule_invalid_campaign_state`)
- `linkedin_package` is missing (`linkedin_schedule_package_missing`)
- `variants[]` is missing a required variant entry (`linkedin_schedule_variant_metadata_missing`)
- artifact file is missing (`linkedin_schedule_artifact_missing`)
- artifact content hash differs from stored `derivative_content_sha256` (`linkedin_schedule_artifact_hash_changed`)
- variant list is empty or has no eligible tail (`linkedin_schedule_no_variants`)

Scheduling an incomplete existing campaign MUST preserve already published variants, replace only eligible future schedules, and MUST NOT call LinkedIn publication endpoints.

#### Scenario: Campaign not found

- **WHEN** distribution scheduling is requested for a `campaign_id` with no metadata file
- **THEN** the operation fails with `linkedin_schedule_campaign_not_found`

#### Scenario: State before derivatives_generated rejected

- **WHEN** distribution scheduling is requested for a campaign in state `blog_published`
- **THEN** the operation fails with `linkedin_schedule_invalid_campaign_state`

#### Scenario: Missing linkedin_package rejected

- **WHEN** distribution scheduling is requested for a `derivatives_generated` campaign without `linkedin_package` metadata
- **THEN** the operation fails with `linkedin_schedule_package_missing`

#### Scenario: Missing artifact rejected

- **WHEN** distribution scheduling is requested and a variant's `artifact_relative_path` does not exist on disk
- **THEN** the operation fails with `linkedin_schedule_artifact_missing`

#### Scenario: Artifact hash changed rejected

- **WHEN** distribution scheduling is requested and an on-disk artifact SHA-256 differs from stored `derivative_content_sha256`
- **THEN** the operation fails with `linkedin_schedule_artifact_hash_changed`

#### Scenario: Incomplete campaign can schedule its pending tail

- **WHEN** a Flow A campaign is `flow_a_complete` or `distribution_scheduled` but has eligible `pending`, `queued`, or `scheduled` variants
- **THEN** the worker persists the new anchor and calculated future schedules for the eligible variants, preserves published evidence, and returns the persisted schedule without publishing

#### Scenario: Fully published campaign remains protected

- **WHEN** a Flow A campaign has no eligible pending, queued, or scheduled variants
- **THEN** scheduling fails with a stable package/schedule eligibility error and does not change metadata

