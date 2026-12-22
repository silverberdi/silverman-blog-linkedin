# Spec Delta

## MODIFIED Requirements

### Requirement: Per-variant scheduling metadata

The scheduling service MUST accept package variants initialized to `pending` and transition them according to the existing scheduling contract. A generated package MUST therefore be schedulable without an unrelated manual state repair.

#### Scenario: Generated package can be scheduled

- **WHEN** a campaign is `derivatives_generated` and its valid package variants are `pending`
- **THEN** scheduling computes the distribution schedule and keeps each scheduled variant in `pending`

#### Scenario: Per-variant schedule metadata written

- **WHEN** distribution scheduling succeeds for the first time
- **THEN** each variant in `variants[]` gains `scheduled_at_utc`, `publish_state` `pending`, and `schedule_idempotency_key`, and `linkedin_distribution` is written

#### Scenario: Metadata excludes body text

- **WHEN** distribution scheduling succeeds
- **THEN** campaign metadata JSON and HTTP response do not contain generated LinkedIn post body text
