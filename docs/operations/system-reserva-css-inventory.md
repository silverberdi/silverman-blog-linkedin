# Sistema / Reserva CSS inventory

Inventory performed for `migrate-system-reserve-tailwind-css-us-125`.

| Surface | Current state | Safe action in this pass |
| --- | --- | --- |
| Sistema shell, health, X/LinkedIn health, diagnostics | JSX uses Tailwind utilities and shared primitives | Keep; no legacy page selector consumer found |
| Recovery Center primary layout and detail | JSX uses Tailwind utilities; `recovery-detail`, `recovery-actions`, evidence/confirmation classes remain active | Keep active selectors; remove only proven dead selectors |
| Recovery Center dead selectors | `recovery-label`, `recovery-inspect-fields` have no JSX consumers | Removed and added to CSS debt guard |
| Reserva filters/list/detail/dependencies | `backlog-*` and `content-backlog-*` classes remain in live JSX | Migrate component-by-component before removal |

No new primitive gap was identified: `Panel`, `MetricTile`, `Badge`, `Button`, and existing Tailwind grid/spacing utilities cover the migrated structures.
