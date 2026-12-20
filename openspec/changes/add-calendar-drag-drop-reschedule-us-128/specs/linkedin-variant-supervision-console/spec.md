## ADDED Requirements

### Requirement: Guarded Calendar Move Interaction

Authority Manager Calendar SHALL let operators move eligible scheduled publication items from the calendar using a guarded interaction that validates channel rules before committing changes. Desktop may use drag-and-drop as the primary shortcut, but every supported move MUST also be available through an explicit non-drag action.

#### Scenario: Desktop drop opens validation preview before commit

- **GIVEN** an eligible scheduled LinkedIn or X item is visible in the Calendar
- **WHEN** the operator drags it to another day/time slot
- **THEN** the calendar opens a move confirmation modal or sheet
- **AND** the modal shows current local time, proposed local time, channel, status, affected item, and validation result
- **AND** the schedule is not committed until the operator confirms
- **AND** cancelling restores the original visible slot

#### Scenario: Move uses backend scheduling rules

- **GIVEN** an operator proposes a move for a scheduled publication
- **WHEN** the system validates the move
- **THEN** LinkedIn items use existing LinkedIn schedule eligibility, cadence, density, sequence, and state rules
- **AND** X items use existing X schedule eligibility and state rules
- **AND** Blog items are read-only unless an approved blog scheduling mutation exists
- **AND** no frontend-only calendar mutation becomes the source of truth

#### Scenario: Invalid move explains the blocker

- **GIVEN** a proposed move violates cadence, density, sequence, final state, provider/config, stale data, or channel support
- **WHEN** the preview result is shown
- **THEN** the commit action is disabled or absent
- **AND** the operator sees Spanish-first copy explaining what happened, why it matters, and what to do now
- **AND** raw reason codes appear only in diagnostics

#### Scenario: Mobile and keyboard fallback

- **GIVEN** drag-and-drop is unavailable, imprecise, or inaccessible
- **WHEN** the operator opens an eligible calendar item
- **THEN** a **Mover** action opens an equivalent date/time or slot-picker flow
- **AND** keyboard users can complete the same preview/commit/cancel flow
- **AND** mobile layout does not require horizontal scrolling

#### Scenario: Successful move refreshes affected surfaces

- **GIVEN** a move is validated and committed
- **WHEN** the backend confirms the mutation
- **THEN** Calendar refreshes to the new slot
- **AND** affected Article detail, Dashboard/action state, and Health/queue indicators are refreshed or marked stale until refreshed
- **AND** no publication, cancellation, duplicate artifact, provider send, or unrelated channel mutation occurs as a side effect

#### Scenario: Week and Month remain aligned

- **GIVEN** Week and Month views both show scheduled items
- **WHEN** calendar move behavior is implemented
- **THEN** both views use the same Tailwind visual language, eligibility cues, confirmation modal/sheet, messages, and refresh behavior
- **AND** any deliberate view-specific limitation still provides the same explicit **Mover** fallback
