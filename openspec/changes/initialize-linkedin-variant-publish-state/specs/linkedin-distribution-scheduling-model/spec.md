# Spec Delta

## MODIFIED Requirements

### Requirement: Per-variant scheduling metadata

The scheduling service MUST accept package variants initialized to `pending` and transition them according to the existing scheduling contract. A generated package MUST therefore be schedulable without an unrelated manual state repair.

#### Scenario: Generated package can be scheduled

- **WHEN** a campaign is `derivatives_generated` and its valid package variants are `pending`
- **THEN** scheduling computes the distribution schedule and keeps each scheduled variant in `pending`
