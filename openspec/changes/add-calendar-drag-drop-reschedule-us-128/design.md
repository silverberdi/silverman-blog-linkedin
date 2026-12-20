# Design: Guarded Calendar Drag-and-Drop Rescheduling (US-128)

## Decision 1: Drag Is a Shortcut to Existing Scheduling Commands

Drag-and-drop must not mutate calendar state directly. A drop creates a proposed schedule change and routes it through the same backend rules as explicit reschedule/requeue/repair actions.

For LinkedIn, the implementation must reuse existing eligible schedule mutation paths where possible. For X, it must use X-specific schedule mutation (`reschedule-x-post` or a compatible approved successor). Blog items remain read-only unless an approved blog scheduling endpoint exists.

## Decision 2: Preview First, Commit Explicitly

Dropping an item opens a confirmation modal/sheet with:

- Item title/channel/status.
- Current local time and proposed local time.
- Dry-run validation result.
- Rule impact: cadence, density, sequence, provider/guard, read-only state, and conflict reason where applicable.
- Primary action only when the backend says the move is eligible.

The visual calendar may show an optimistic preview while the confirmation is open, but cancel/escape/failed validation must restore the original visible slot.

## Decision 3: Desktop Drag, Mobile Move Flow

Desktop pointer drag is allowed for precision. Mobile/touch must not depend on fragile long-press dragging. The mobile fallback is an explicit **Mover** action from item detail/day agenda that opens a date/time picker or slot picker with the same preview/commit contract.

Keyboard accessibility is mandatory: focused eligible items expose **Mover**, arrow/step controls or a date/time input, and commit/cancel buttons.

## Decision 4: Eligibility Is Visible Before Interaction

Items that cannot be moved must not behave like draggable items. They should expose a disabled move affordance or clear reason in detail:

- Published/live/cancelled/final items are read-only unless an approved reopen/edit path exists.
- Failed/blocked items may require **Reparar** instead of **Mover**.
- Blog items are read-only unless blog scheduling is supported.
- Items hidden by filters cannot be moved from an invisible state.

## Decision 5: Same Rules Across Week and Month

Week and Month must share the same move behavior, state colors, validation copy, and modal/sheet. If drag is available in one desktop view, the other must either support it or deliberately explain why it is unavailable while preserving the explicit **Mover** fallback.

## Decision 6: No New Business Rules

US-128 may add orchestration/glue endpoints if existing endpoints cannot provide a single safe preview/commit contract, but it must not invent new cadence/density/sequence/publication rules. It delegates to existing channel services and surfaces their stable reason codes as Spanish operator copy.
