# Change: Add Guarded Calendar Drag-and-Drop Rescheduling (US-128)

## Why

Authority Manager Calendar is becoming the main planning surface for Blog, LinkedIn, and X. Operators can already reschedule through modals/forms, but desktop planning is still slower than it should be when the desired action is visually obvious: move this scheduled item to another slot.

Drag-and-drop can make the calendar feel like a real control center, but it is risky if implemented as a visual-only shortcut. Moving a publication may violate channel rules, cadence, density, sequence, provider state, or dry-run/commit expectations. US-128 adds drag/drop and equivalent non-drag controls as guarded scheduling commands, not as frontend-only calendar mutations.

## What Changes

- Add desktop drag-and-drop rescheduling for eligible Calendar items.
- Add keyboard and touch/mobile alternatives with the same validation contract.
- Preview the proposed move before committing it.
- Validate channel-specific rules before applying:
  - LinkedIn uses existing eligible reschedule/requeue/repair rules.
  - X uses existing X schedule mutation rules.
  - Blog items are read-only unless a separate approved blog scheduling mutation exists.
- Show clear Spanish operator feedback when a move is not allowed.
- Keep dry-run/commit honesty and publication guards.
- Refresh Calendar, Article detail, Dashboard/action state, and affected health/queue surfaces after a successful move.

## Out of Scope

- No frontend-owned scheduler.
- No direct publication by drag/drop.
- No bypass of LinkedIn sequence/cadence/density rules.
- No bypass of X/Buffer guard or provider requirements.
- No blog publication date mutation unless an existing approved endpoint already supports it.
- No paid calendar/component dependency.
- No browser automation or social scraping.

## Validation

- Backend tests for the mutation endpoints/rules used by drag/drop.
- Frontend tests for drag preview, invalid drop, commit/cancel, keyboard/touch fallback, channel-specific eligibility, and post-action refresh.
- Responsive visual evidence on desktop and mobile.
- OpenSpec strict validation.
