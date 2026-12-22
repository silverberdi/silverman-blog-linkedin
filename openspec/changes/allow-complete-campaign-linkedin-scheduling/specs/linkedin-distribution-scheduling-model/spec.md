# Spec Delta

## MODIFIED Requirements

### Requirement: Scheduling accepts a blog-complete campaign with an incomplete LinkedIn tail
The worker SHALL allow an authenticated article-schedule request to create LinkedIn distribution metadata for a Flow A campaign in `flow_a_complete` only when at least one variant remains pending or queued, while preserving all sequence, cadence, artifact, and publication guards.

#### Scenario: Pending LinkedIn variants are scheduled after the blog completes
- **WHEN** an operator supplies a future LinkedIn anchor for a `flow_a_complete` campaign with pending variants
- **THEN** the worker persists the distribution, variant schedule, and calendar-visible metadata without publishing to LinkedIn

#### Scenario: Fully published campaign remains protected
- **WHEN** a `flow_a_complete` campaign has no pending or queued variants
- **THEN** the scheduling request fails with the existing package/eligibility error and does not rewrite publication evidence
