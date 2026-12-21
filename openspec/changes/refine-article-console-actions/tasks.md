# Tasks

## 1. Article list and preview

- [x] 1.1 Remove the persistent lower detail/pipeline panel from Artículos and verify the grid remains usable at desktop and narrow widths.
- [x] 1.2 Move `Creado` before `Artículo`, remove `Canal`, and verify creation date plus Flow A/Flow B labels in AG Grid.
- [x] 1.3 Replace raw Markdown preview with constrained formatted rendering and safe links; verify headings, paragraphs, lists, emphasis, and HTML escaping in Vitest.

## 2. Channel actions and scheduling

- [x] 2.1 Add recognizable Blog/LinkedIn/X icons with accessible state labels and semantic colors; verify pending, failed, completed, and X-disabled states.
- [x] 2.2 Make eligible white Blog/LinkedIn indicators offer `Enviar ahora` with confirmation and worker-evidence refresh; verify disabled/failed/non-operational states do not claim publication.
- [x] 2.3 Update the schedule modal so published Blog is read-only, LinkedIn remains editable, and X is shown disabled until X enablement is true; verify Blog-before-LinkedIn remains enforced.

## 3. Create new component

- [x] 3.1 Extract a dedicated `Crear nuevo` component for one-file selection, validation preview, commit confirmation, and refresh; verify it uses the existing multipart upload endpoints.
- [x] 3.2 Verify valid Markdown adds a row after commit and invalid Markdown leaves intake/list unchanged, including duplicate and malformed-frontmatter errors.

## 4. Validation and delivery

- [ ] 4.1 Add focused frontend/worker tests for all new behavior and run them successfully.
- [x] 4.2 Run frontend production build and `openspec validate refine-article-console-actions --strict` successfully.
- [ ] 4.3 Update `docs/CURRENT-STATE.md` and `docs/product/progress-checklist.md` only for demonstrated behavior.
- [ ] 4.4 Push to `main`, verify GitHub Actions deployment, and perform a production walkthrough of grid, preview, actions, schedule modal, and creation flow.

## Workflow follow-up

- Archive the change after operator acceptance.
- Sync the capability into canonical specs after verification.
