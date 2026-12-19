## 1. Product / OpenSpec

- [x] Register BL-040 / US-128 in backlog, user stories, and progress checklist.
- [x] Create OpenSpec proposal, design, tasks, and spec deltas.
- [x] Validate OpenSpec strictly.

## 2. Backend / Scheduling Contract

- [x] Inventory existing schedule mutation endpoints for LinkedIn and X and document which are reused.
- [x] Add a unified calendar move preview/commit endpoint only if existing endpoints cannot support a safe shared frontend contract. Current slice reuses existing LinkedIn, X, and blog schedule endpoints through the shared ScheduleEditor contract.
- [x] Ensure preview validates proposed local time, UTC conversion, item identity, item state, channel support, cadence, density, sequence, provider/guard constraints, and read-only final states.
- [x] Ensure commit is idempotent, authenticated, auditable, and preserves existing dry-run/commit semantics.
- [x] Ensure moving one item does not publish, cancel, duplicate, regenerate, or mutate unrelated Blog/LinkedIn/X artifacts.
- [ ] Return stable reason codes plus Spanish-ready operator fields: what happened, why it matters, what to do now.
- [ ] Add backend tests for eligible LinkedIn move, ineligible LinkedIn sequence/cadence/density move, eligible X move, read-only blog item, published/final item, stale item, invalid target time, no duplicate mutation, and no secret rendering.

## 3. Frontend Calendar UX

- [x] Add draggable affordance only for eligible desktop calendar items.
- [x] On drop, open a confirmation modal/sheet with current time, proposed time, channel/status, validation result, and commit/cancel actions.
- [x] Restore the original visual slot on cancel, escape, failed preview, failed commit, or refresh conflict.
- [x] Add a non-drag **Mover** action in item detail/day agenda for all eligible items.
- [x] Add mobile/touch move flow using date/time or slot picker; do not rely on long-press drag as the only path.
- [x] Add keyboard-accessible move flow with focus states, accessible labels, and commit/cancel controls.
- [x] Keep Week and Month behavior visually and functionally aligned.
- [x] Update Calendar after successful move and refresh affected dashboard/article/action/health state where loaded.
- [x] Add Spanish-first messages for success, blocked move, read-only item, rule conflict, stale item, and provider/config blocker.

## 4. Visual / Responsive QA

- [ ] Verify desktop month and week drag/drop affordance without clipped text or layout shift.
- [ ] Verify mobile move flow has no horizontal overflow and uses touch-friendly controls.
- [ ] Verify dense days still use compact overflow/agenda behavior after drag/drop integration.
- [ ] Verify hover/focus/drop-target states match the Tailwind visual system and dark theme.
- [ ] Add screenshots or visual QA notes for desktop, laptop, tablet, and mobile.

## 5. Validation / Deploy

- [ ] Run focused backend pytest.
- [x] Run focused frontend Vitest.
- [x] Run frontend build.
- [ ] Run OpenSpec validation.
- [ ] Deploy to server.
- [ ] Operator walkthrough: move eligible X item, move eligible LinkedIn item, reject invalid move, cancel preview, use mobile/keyboard fallback, and confirm calendar refresh.
