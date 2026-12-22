# Spec Delta

## Purpose

This capability makes operator recovery of stuck LinkedIn variants explicit and auditable without weakening the worker's publication safety guards.

## ADDED Requirements

### Requirement: Pending variants can be requeued with an auditable future schedule
The system SHALL allow an operator to move an eligible pending variant to `queued` with an explicit future UTC publish time and durable queue metadata.

#### Scenario: Requeue a pending variant
- **WHEN** an authenticated operator queues a pending variant with a future `publish_after_utc`
- **THEN** the variant is persisted as `queued` with that time and a queue timestamp, without calling LinkedIn

#### Scenario: Reject an ineligible variant
- **WHEN** the variant is missing its verified artifact, source public URL, or required publication configuration
- **THEN** the request fails closed and the variant remains unchanged

### Requirement: Due processing remains sequence and evidence guarded
The system SHALL process only due queued variants that pass sequence, cadence, enablement, and provider checks, and SHALL expose the result for verification.

#### Scenario: Dry-run verification
- **WHEN** an operator invokes due processing in dry-run mode
- **THEN** the response identifies due, blocked, and publishable variants without mutating metadata or calling LinkedIn

#### Scenario: Real due processing
- **WHEN** a queued variant reaches its scheduled time and all guards pass
- **THEN** the worker attempts publication and records provider evidence only from the provider response
