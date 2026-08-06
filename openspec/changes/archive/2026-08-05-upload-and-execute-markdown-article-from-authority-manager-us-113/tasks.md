## 1. Worker upload module and validation

- [x] 1.1 Add worker module for Authority Manager Markdown upload (parse multipart, size/extension/MIME sniffing where practical, encoding checks, safe filename normalization, path-traversal rejection, temp file cleanup)
- [x] 1.2 Reject images, binaries, non-Markdown extensions, multiple files, empty files, oversized files, invalid encoding, unsafe/non-normalizable filenames; ignore/reject any client-supplied absolute destination path
- [x] 1.3 Reuse existing ready-post editorial validation + collision checks (ready/queued/processed/error, public blog, calendar/schedule, known article/campaign records) for preview and commit gates
- [x] 1.4 Implement preview response fields: normalized filename, inferred title, slug, publication date, target intake location, selected strategy, expected campaign/artículo technical ID when deterministic, planned LinkedIn variants/schedule when the existing strategy planner can compute them
- [x] 1.5 Ensure preview/dry-run paths perform zero durable mutations (no ready write, image gen, package, schedule/calendar mutation, source moves, blog/LinkedIn publish, recovery updates)

## 2. Worker commit modes and orchestration

- [x] 2.1 Expose authenticated HTTP entry points (preview + commit) using existing `require_api_key` dual-accept (API key or operator JWT); no secrets in responses
- [x] 2.2 Implement `ready_only` commit: atomic write of validated Markdown into existing Flow A `blog-posts/ready/` intake; record audit metadata (operator/session when available, original/normalized filename, content hash, mode, dry-run/commit, timestamp, article/campaign ID when created)
- [x] 2.3 Implement `process_now` orchestration that reuses existing Flow A ready-path services (validate → image generation → blog handoff per current flags → LinkedIn package → strategy schedule → lifecycle/calendar completion helpers); do not invent a second pipeline or call LinkedIn API publish
- [x] 2.4 Honor `dry_run` on commit: dry-run returns planned outcome without filesystem/metadata side effects; real commit requires explicit `dry_run=false`
- [x] 2.5 Enforce idempotency/collision handling and single-flight for the same normalized article/slug; reuse existing Flow A concurrency/claim protections for downstream process-now steps
- [x] 2.6 Map actionable error codes for invalid frontmatter, duplicate slug, image gen unavailable, blog handoff unavailable, no feasible LinkedIn slots, execution already in progress, auth failure, unexpected failure — without secrets, stack traces, or absolute paths as primary copy

## 3. Backend tests

- [x] 3.1 Add pytest coverage for multipart validation (valid `.md`, image/non-md rejection, multiple files, empty/oversized, path traversal, unsafe filename)
- [x] 3.2 Add pytest for preview/dry-run no-mutation, ready-only commit write + audit, process-now orchestration with mocked Flow A/image/scheduler/completion dependencies
- [x] 3.3 Add pytest for duplicate/idempotency, concurrent single-flight refusal, auth failure, and assert process-now does not invoke LinkedIn API publish
- [x] 3.4 Run targeted backend tests for the new module/routes; fix warnings attributable to this change

## 4. Console Artículos upload UI

- [x] 4.1 Add Artículos primary action (**Nuevo artículo** / **Subir Markdown**) opening a short stepper/modal (choose file → preview → choose mode → confirm commit → result)
- [x] 4.2 Add typed API client methods for upload preview/commit; credentials via existing operator session (no embedded API key)
- [x] 4.3 Implement mode honesty copy: ready for next run ≠ processed now ≠ scheduled on LinkedIn ≠ published live on LinkedIn; blog handoff ≠ site live; explain daily/scheduled Flow A scan still owns ready-only execution
- [x] 4.4 Wire global dry-run default + explicit commit affordance; disable double-submit while in-flight
- [x] 4.5 Show preview fields; process-now progress/result timeline with navigation to Article detail, Calendar, LinkedIn publications, and Recovery Center when incomplete/blocked; ready-only shows intake status + expected next scan when known + Article/diagnostic link when present
- [x] 4.6 Refresh Action Inbox and Artículos after success without full page reload; surface actionable Spanish errors; keep ID técnico secondary
- [x] 4.7 Mobile/keyboard: touch-friendly controls, keyboard navigation, no horizontal scroll on common phone widths; preserve US-106–US-112 surfaces

## 5. Frontend tests

- [x] 5.1 Add Vitest `us113.*` covering upload workflow, preview/commit modes, progress/result states, actionable errors, Artículos/Action Inbox refresh, mobile layout patterns, and keyboard-accessible controls
- [x] 5.2 Update any US-108/US-107 tests that assert Artículos lacks an upload entry only if those assertions now conflict; do not weaken unrelated US-106–US-112 assertions
- [x] 5.3 Run targeted console Vitest for touched suites; fix warnings attributable to this change; `git diff --check` clean on touched paths

## 6. Docs and business validation

- [x] 6.1 Update `docs/CURRENT-STATE.md` to note US-113 implemented (tests); explicitly state Story accepted still requires operator walkthrough (valid preview, ready-only, process-now success, duplicate rejection, invalid file, process-now failure → useful next step); no RUNTIME-STATE change unless live flags change (none expected)
- [x] 6.2 Update `docs/product/progress-checklist.md` / `docs/product/user-stories.md` only for demonstrated gates (work started / outcome demonstrated when shown); do not mark Story accepted or BL-038 closed from code alone
- [x] 6.3 Business validation note: US-113 independently verifiable; no second ingest pipeline; no uploaded images; no direct LinkedIn publish; n8n Execute Command not introduced; enablement/cadence/sequence unchanged; operator walkthrough remains the Story accepted / BL-038 close gate beyond automated tests

## 7. Verify-gap closure (US-113 AC remediations)

- [x] 7.1 Extend collision checks to public blog checkout (`SILVERMAN_GITHUB_PAGES_REPO_PATH` / `_posts`) and calendar/schedule/campaign identity; keep operator errors secret-safe
- [x] 7.2 Enforce HTTP multipart rejection when more than one file is submitted (`ERROR_MULTIPLE_FILES`); do not silently take the first file
- [x] 7.3 Ready-only success UX: intake status + expected next scan when known (plain unknown when not); process-now: LinkedIn publications navigation + scheduled ≠ live honesty
- [x] 7.4 Evidence: pytest empty/oversized/multi-file/public-blog/calendar collisions; Vitest next-scan known/unknown + LinkedIn pubs nav; targeted pytest + Vitest green; `git diff --check` clean
