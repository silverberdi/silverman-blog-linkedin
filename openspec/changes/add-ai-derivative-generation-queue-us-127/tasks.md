## 1. Product / OpenSpec

- [x] Register BL-041 / US-127 in backlog, user stories, and progress checklist.
- [x] Create OpenSpec proposal, design, tasks, and spec deltas.
- [x] Validate OpenSpec strictly.

## 2. Backend

- [x] Define derivative queue item model/state vocabulary and persistence.
- [x] Add queue status/list/detail APIs for dashboard, article detail, and management UI.
- [x] Add provider failure classification for DeepSeek and compatible derivative providers.
- [x] Add bounded retry/backoff policy for recoverable failures.
- [ ] Preserve partial LinkedIn/X derivative artifacts and retry only missing/failed units where identity proof exists.
- [x] Add retry/resume/cancel/acknowledge endpoints with dry-run/commit honesty.
- [ ] Update LinkedIn package generation to create/update queue state and preserve variant-level partial success.
- [ ] Update X generation flow to create/update queue state for draft/image derivative work.
- [ ] Ensure n8n Flow A remains HTTP-only and can observe/trigger queue progress without Execute Command.
- [ ] Add backend tests for queue state, failure classification, retry policy, partial success, idempotency, non-recoverable failures, no duplicate side effects, and no secret rendering.

## 3. Frontend

- [ ] Add typed client/types for derivative queue status and mutations.
- [ ] Show derivative queue summary in Inicio/dashboard.
- [ ] Add queue detail drawer/modal with Spanish operator copy, diagnostics disclosure, and functional actions.
- [ ] Show article-level derivative queue state separately from blog, LinkedIn scheduled/published, and X scheduled/published state.
- [ ] Route dashboard alarm/priority actions to exact queue items instead of generic/blank destinations.
- [ ] Preserve responsive behavior for desktop/mobile and avoid adding legacy CSS debt on migrated dashboard/article surfaces.
- [ ] Add frontend tests for queue visibility, routing, retry/resume/cancel/acknowledge, article detail, Spanish copy, diagnostics, mobile layout, and no broken links.

## 4. Validation / Deploy

- [ ] Run focused backend pytest.
- [ ] Run focused frontend Vitest.
- [ ] Run frontend build.
- [ ] Run `openspec validate add-ai-derivative-generation-queue-us-127 --strict`.
- [ ] Run `openspec validate --specs --strict`.
- [ ] Deploy to LAN only after local evidence passes.
- [ ] Operator walkthrough: simulate `deepseek_empty_response`, show queue item on dashboard/article, retry successfully, and confirm the blog is not republished and schedules/artifacts are not duplicated.
