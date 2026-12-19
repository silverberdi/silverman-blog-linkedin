## ADDED Requirements

### Requirement: Console offers campaign schedule repair from blocked publication details

Authority Manager SHALL offer an operator-facing **Reparar programación** action from LinkedIn publication details when the opened item belongs to a campaign with sequence/cadence/deferred blockers or multiple awaiting variants that can be reorganized at campaign level.

The action MUST be separate from `Publish now`. The copy MUST explain that repair reorganizes remaining scheduled publications and does not publish anything immediately.

The action MUST be available only to sessions with mutation permission. Read-only or expired sessions MUST show a clear blocked reason and MUST NOT call the mutation endpoint.

#### Scenario: Sequence-blocked follower offers repair

- **GIVEN** a LinkedIn publication detail shows a sequence conflict because an earlier same-campaign variant awaits publication
- **WHEN** the operator opens the detail
- **THEN** the UI offers **Reparar programación**
- **AND** the UI explains that repair will preview a campaign-level plan before changing schedules

#### Scenario: Repair preview is understandable

- **WHEN** the operator opens **Reparar programación**
- **THEN** the console calls the worker in dry-run mode
- **AND** shows a compact plan with each affected publication, current local date/time, proposed local date/time, outcome, and skipped/blocked reason
- **AND** the primary language is Spanish operator copy while technical IDs stay in diagnostics or secondary labels

#### Scenario: Real repair requires confirmation

- **WHEN** a preview contains at least one movable eligible publication
- **THEN** the console offers a commit action that clearly says it will change schedules but will not publish to LinkedIn now
- **AND** real apply requires explicit confirmation naming the campaign/article and the number of publications to move
- **AND** after success, the console refreshes schedule visibility and shows a success toast

#### Scenario: Failed or cancelled items are explained, not hidden

- **WHEN** the repair plan includes failed or cancelled variants
- **THEN** the UI lists them under "No se tocará" or equivalent
- **AND** failed items point the operator to the existing recovery path rather than implying schedule repair fixed them

#### Scenario: Repair failure is actionable

- **WHEN** the worker cannot produce or apply a full feasible repair plan
- **THEN** the console shows what happened, why it matters, and what to do next
- **AND** it does not claim the campaign was repaired or that LinkedIn was published
