# Tasks

## 1. Worker contracts and domain behavior

- [x] 1.1 Define authenticated article detail/content, update, delete, and combined Blog/LinkedIn schedule request/response schemas; verify OpenAPI exposes no filesystem paths, secrets, or raw campaign payloads.
- [x] 1.2 Implement the article projection with creation date, explicit Flow A/Flow B/unknown origin, and independent Blog/LinkedIn/X status evidence; verify unit tests cover completed, pending, failed, and non-operational X states.
- [x] 1.3 Implement preview/detail resolution and rendered-content-safe response; verify missing article and path-confinement tests fail closed.
- [x] 1.4 Implement versioned Markdown editing with existing article validation and audit metadata; verify valid save, invalid content, and concurrent edit tests.
- [x] 1.5 Implement confirmed idempotent deletion with cancellation/non-executable handling for pending calendar and publication work; verify confirm, cancel, repeat, and live-history safety tests.

## 2. Editorial scheduling

- [x] 2.1 Implement the combined Blog/LinkedIn schedule command using existing calendar and LinkedIn schedule authorities; verify UTC persistence, local-time round trip, and no partial write on validation failure.
- [x] 2.2 Enforce future-time, Blog-before-LinkedIn, cadence, sequence, and optimistic-concurrency rules; verify LinkedIn-before-Blog and concurrent-writer scenarios.
- [x] 2.3 Add worker integration tests proving that X is not scheduled or required by this change and that existing LinkedIn publication guards remain authoritative.

## 3. Console article experience

- [x] 3.1 Replace the article preview action's technical data view with a content preview modal and accessible Spanish labels; verify rendered title/body and not-found behavior in Vitest.
- [x] 3.2 Add the Markdown editor modal with save, validation, conflict, and unsaved-change handling; verify edits are reflected in preview and list after save.
- [x] 3.3 Add the delete confirmation flow and refresh behavior; verify cancellation leaves data untouched and confirmed deletion removes the row.
- [x] 3.4 Add the Blog/LinkedIn scheduling modal with date/time controls, ordering feedback, local-time display, and save/error toasts; verify LinkedIn cannot precede Blog.
- [x] 3.5 Replace the grid columns/actions with status indicators for Blog, LinkedIn, and X, creation `Fecha`, `Flujo`, and icon actions; verify `Canal` is absent, color semantics and accessible labels are correct, and X is gray.

## 4. Validation and delivery

- [x] 4.1 Run focused worker tests and frontend Vitest tests for this capability; verify all new tests pass.
- [x] 4.2 Run the frontend production build and OpenSpec strict validation; verify both commands succeed.
- [x] 4.3 Update `docs/CURRENT-STATE.md` and `docs/product/progress-checklist.md` only for behavior demonstrated by tests and walkthrough; verify no unproven acceptance claim is marked complete.
- [x] 4.4 Push the implementation to `main` for GitHub Actions deployment and perform a production walkthrough of preview, edit, delete, scheduling, statuses, Flow column, and X gray state; verify the live asset and worker responses.

## Workflow follow-up

- Archive the change after implementation and operator acceptance.
- Sync the resulting capability into `openspec/specs/` and verify the archived change.
