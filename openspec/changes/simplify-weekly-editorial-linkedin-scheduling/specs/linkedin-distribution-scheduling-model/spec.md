# Spec Delta

## MODIFIED Requirements

### Requirement: Default staggered scheduling strategy

The default scheduling strategy MUST schedule exactly three publication records on the anchor local day and the next two local calendar days. It MUST assign one distinct timestamp per day, preserve package order, include the source blog URL and generated image reference, and use stable times that avoid minutes `00`, `30`, and `45`. The strategy MUST NOT apply the former four-variant or 72-hour same-campaign spacing rule.

#### Scenario: Variants are staggered not simultaneous

- **WHEN** distribution scheduling succeeds for an approved article
- **THEN** exactly three variants have distinct `scheduled_at_utc` values whose local dates are anchor, anchor plus one, and anchor plus two

#### Scenario: Invalid strategy rejected

- **WHEN** distribution scheduling is requested with an unknown strategy name
- **THEN** the operation fails with `linkedin_schedule_invalid_strategy`

### Requirement: Schedule anchor and UTC storage

The worker MUST accept one `start_at_utc` request field as the UTC timestamp anchoring the first LinkedIn publication. It MUST derive the two following timestamps, return all local and UTC values, and store every `scheduled_at_utc` in UTC. An invalid anchor MUST fail with `linkedin_schedule_invalid_anchor`.

#### Scenario: Explicit anchor used

- **WHEN** distribution scheduling is called with `start_at_utc` `2026-07-07T14:17:00Z`
- **THEN** the first publication uses that anchor and the other two use the following two local calendar days with deterministic valid times

#### Scenario: Invalid anchor rejected

- **WHEN** distribution scheduling is called with a value that is not valid UTC ISO 8601
- **THEN** the operation fails with `linkedin_schedule_invalid_anchor`

### Requirement: Per-variant scheduling metadata

For each of the three scheduled variants, campaign metadata MUST record `variant`, `artifact_relative_path`, `derivative_content_sha256`, `scheduled_at_utc`, `publish_state` `pending`, `schedule_idempotency_key`, the canonical source blog URL, and the generated image reference. Campaign metadata MUST include `linkedin_distribution` with `distribution_id`, schedule-level `idempotency_key`, `strategy`, `anchor_utc`, `timezone`, and the ordered three `variant_ids`. Body text MUST NOT be returned in scheduling metadata.

#### Scenario: Per-variant schedule metadata written

- **WHEN** distribution scheduling succeeds for the first time
- **THEN** each of the three variants gains its schedule fields and the ordered distribution object is written

#### Scenario: Metadata excludes body text

- **WHEN** distribution scheduling succeeds
- **THEN** campaign metadata and the HTTP response do not contain generated LinkedIn post body text

