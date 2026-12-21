# Spec Delta

## ADDED Requirements

### Requirement: LinkedIn scheduling requires generated variants

The console and worker MUST require a persisted LinkedIn package with at least one schedulable variant before accepting a LinkedIn date or time.

#### Scenario: Package is missing

- **WHEN** Blog is published but the campaign has no LinkedIn variants
- **THEN** the calendar action offers `Generar paquete LinkedIn` and does not present an enabled LinkedIn date/time submission

#### Scenario: Package generation succeeds

- **WHEN** the operator requests package generation and the worker persists valid LinkedIn variants
- **THEN** the console refreshes the article and calendar data and enables LinkedIn date/time scheduling

#### Scenario: Package generation fails

- **WHEN** package generation returns a failure
- **THEN** the console shows the worker error, keeps LinkedIn scheduling disabled, and does not write a schedule date

#### Scenario: Direct scheduling without variants

- **WHEN** a scheduling request reaches the worker for a campaign with no schedulable LinkedIn variants
- **THEN** the worker rejects it with an actionable `linkedin_package_required` error and leaves schedule metadata unchanged

#### Scenario: Immediate LinkedIn send without variants

- **WHEN** the operator clicks the pending LinkedIn status icon for a campaign with no generated package
- **THEN** the console offers `Generar paquete LinkedIn`, keeps `Confirmar envío` disabled, and only enables immediate send after package generation succeeds

#### Scenario: Package generation reaches the worker

- **WHEN** the console posts to `/generate-linkedin-package` through the same-origin UI
- **THEN** the Vite development proxy and production private hop forward that mutation to the worker API

#### Scenario: Existing package is recognized by scheduling

- **WHEN** a campaign already has persisted LinkedIn package variant IDs but no LinkedIn schedule item
- **THEN** the scheduling modal shows the LinkedIn date/time control instead of asking to generate the package again

#### Scenario: Scheduling refreshes package evidence

- **WHEN** the operator opens the calendar from an already-open article list
- **THEN** the console refreshes campaign package evidence before deciding which LinkedIn controls to show
