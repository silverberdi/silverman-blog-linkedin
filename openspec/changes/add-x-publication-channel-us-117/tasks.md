## 1. Product / OpenSpec

- [x] Register BL-039 / US-117 in backlog, user stories, and progress checklist.
- [x] Create OpenSpec proposal, design, tasks, and spec deltas for X publication channel.
- [x] Validate OpenSpec strictly.

## 2. Backend

- [x] Add X channel metadata model/storage separate from LinkedIn variant metadata.
- [x] Add X strategy configuration for quantity 4, windows, spacing, daily max, thread/independent mode, mandatory blog URL, unique-image-per-post policy, and Buffer provider mode.
- [x] Add draft generation service using article/public URL context and X-specific prompt rules.
- [x] Add generated-image service integration using the existing Silverman image workflow/provider, with one stored generated image per X post.
- [x] Add validation for length, URL presence/duplication, empty text, generated image availability, unsupported media, and safe content shape.
- [x] Add idempotent preview and real draft/schedule creation endpoints.
- [x] Add X/Buffer Health/readiness endpoint for Buffer credentials, X channel connectivity when available, guard, rate-limit/permission state when available, and last successful publish.
- [x] Add Buffer API client integration for due-now real publish with external provider evidence capture.
- [x] Add due-publish path for scheduled X posts.
- [x] Add X retry/recovery/cancel behavior with evidence preservation and duplicate prevention.
- [x] Ensure X failures do not mutate blog/LinkedIn state or block existing Flow A/LinkedIn success paths.
- [x] Ensure image-provider timeout after blog publication does not make X distribution invisible: schedule with marked blog-image fallback and preserve the image error code for later recovery.
- [x] Ensure Silverman remains the X schedule source of truth and Buffer is not used as the future schedule queue.
- [x] Add backend pytest coverage for all X channel contracts and no-secret rendering/logging.
- [x] Replace Spanish template drafts with English-only, article-grounded X generation and reject mixed-language/generic output before persistence.
- [x] Add focused tests for exact four-post parsing, English-language guardrails, generic-copy rejection, and distinct post validation.

## 3. Frontend

- [x] Add typed API client/types for X draft, schedule, publish, recovery, and health endpoints.
- [x] Add Article detail X distribution section with channel badges and next actions.
- [x] Add Calendar X chips/details with local-time schedule and state clarity.
- [x] Add X draft review/edit/schedule workflow without mandatory approval.
- [x] Add X publish-now gating and result messaging.
- [x] Add X/Buffer Health visibility and links to affected blocked/failed X posts.
- [x] Add X failure recovery/cancel UI using Spanish operator messages and progressive diagnostics.
- [x] Preserve responsive desktop/mobile behavior and BL-038 compact Spanish UX.
- [x] Add focused frontend tests for X workflows and no secret rendering.

## 4. Validation / Deploy

- [x] Run focused backend pytest.
- [x] Run focused frontend Vitest.
- [x] Run frontend build.
- [x] Run OpenSpec validation.
- [x] Keep deployment safe by documenting Buffer credentials and leaving real X publication disabled by default.
- [ ] Operator walkthrough: generate 4 X drafts with 4 generated images, optional edit, automatic strategy scheduling without approval, publish/recover through Buffer, disabled Buffer credential/channel state, and calendar/article visibility.
