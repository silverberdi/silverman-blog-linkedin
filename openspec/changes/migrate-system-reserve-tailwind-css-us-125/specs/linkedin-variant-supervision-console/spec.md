## ADDED Requirements

### Requirement: Sistema and Reserva have no competing legacy layout path

Sistema and Reserva SHALL use the shared Tailwind visual system for visible layout, controls, filters, diagnostics, recovery, and editorial inventory details. Legacy CSS selectors for these surfaces MUST be removed after their final consumer is migrated.

#### Scenario: Sistema remains operational while migrating

- **WHEN** Sistema renders health, diagnostics, recovery, auth, or provider failure states
- **THEN** all existing actions and Spanish operator explanations remain functional
- **AND** visible layout is controlled by Tailwind utilities/primitives
- **AND** no retired Sistema selector controls the layout.

#### Scenario: Reserva remains operational while migrating

- **WHEN** Reserva renders inventory, filters, selected item, dependencies, or empty state
- **THEN** existing editorial actions and useful empty states remain functional
- **AND** visible layout is controlled by Tailwind utilities/primitives
- **AND** no retired Reserva selector controls the layout.

#### Scenario: CSS debt gate

- **WHEN** the migration audit runs
- **THEN** every remaining Sistema/Reserva selector is either consumed by an explicitly unmigrated component or reported as a failure
- **AND** migrated surfaces pass responsive overflow, clipping, and overlap checks.
