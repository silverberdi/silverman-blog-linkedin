# Tasks

## 1. Article list presentation

- [x] 1.1 Increase channel icon button size and verify accessible labels/semantic colors remain intact.
- [x] 1.2 Map Flow A to `Human` and Flow B to `IA` in the grid, with focused tests.

## 2. Simplified Markdown intake

- [x] 2.1 Replace the wrapper/stepper presentation with a dedicated drag-and-drop single-file intake component.
- [x] 2.2 Remove dry-run, mode selection, and empty technical copy from the normal intake; commit validated Markdown directly with `dry_run=false` and `ready_only`.
- [x] 2.3 Verify invalid/duplicate/malformed files leave the list and calendar unchanged, while valid files refresh a new row without scheduling it.

## 3. Inicio calendar

- [x] 3.1 Make monthly view the default initial view.
- [x] 3.2 Center and expand the calendar surface in Inicio at desktop and narrow widths.

## 4. Validation and delivery

- [x] 4.1 Add/run focused frontend and existing worker tests.
- [x] 4.2 Run production build and strict OpenSpec validation.
- [ ] 4.3 Update status/progress docs only for demonstrated behavior.
- [ ] 4.4 Push to `main`, verify Actions deployment, and walk through drag-drop intake, status labels/icons, Inicio month view, and calendar alignment in production.
