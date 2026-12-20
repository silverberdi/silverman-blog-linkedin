# Change: Complete Sistema and Reserva Tailwind migration

## Why

The primary Sistema and Reserva structures use Tailwind, but both pages still retain active legacy CSS classes for details, filters, layout, and recovery surfaces. Removing those rules now would break visible consumers, so the migration needs its own bounded change.

## What Changes

- Migrate remaining Sistema and Reserva layout/detail/filter styles to shared Tailwind primitives and utilities.
- Remove each legacy selector in the same task that removes its last consumer.
- Preserve existing health, recovery, diagnostics, editorial inventory, and action flows.
- Add focused CSS-debt and responsive regression gates for both surfaces.

## Out of Scope

- Changing backend health, recovery, scheduling, or backlog contracts.
- Removing CSS that still has a live consumer without migrating that consumer.
- Reworking DeepSeek or dashboard metrics.
