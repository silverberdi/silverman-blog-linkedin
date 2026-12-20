# Design: Sistema and Reserva CSS migration

1. Inventory live class consumers in `SistemaWorkArea`, `RecoveryCenterPanel`, `BacklogWorkArea`, and related modals before editing CSS.
2. Migrate one surface at a time using the existing `Panel`, `MetricTile`, `Badge`, `Button`, and Tailwind grid/spacing conventions.
3. Remove a legacy rule only after its JSX consumer is migrated; keep FullCalendar and shared operational styles outside this change.
4. Extend the CSS debt audit with explicit Sistema/Reserva selector inventories and run the Playwright responsive layout audit at mobile and desktop widths.
5. Verify focused Sistema/Reserva tests and production build before integration.
