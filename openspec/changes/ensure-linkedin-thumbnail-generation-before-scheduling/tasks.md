# Tasks

## 1. Package image recovery

- [x] 1.1 Extend Flow A LinkedIn package generation to resolve the canonical public image, invoke the existing image provider when it is missing, and persist `article_preview` plus per-variant fields; verify with focused package-generation tests for reuse, generation, and provider failure.
- [x] 1.2 Preserve idempotency and artifact safety when recovery runs repeatedly; verify an existing valid PNG is not regenerated and no LinkedIn API call occurs during package generation.

## 2. Scheduling and repair safeguards

- [x] 2.1 Gate `schedule_linkedin_distribution` on `article_preview.status=available` and return an actionable error without schedule mutation when recovery fails; verify pending packages cannot enter distribution without an image.
- [x] 2.2 Add an authenticated idempotent repair operation for pending/queued variants with missing preview metadata, preserving existing schedule times and published/cancelled evidence; verify it repairs the two `Search Is Not One Model` pending variants only.
- [x] 2.3 Add publication-path regression tests proving an available preview still uploads the LinkedIn thumbnail and unavailable preview cannot silently become a new scheduled text-only post.

## 3. Operational validation and documentation

- [x] 3.1 Run focused pytest, full relevant worker tests, OpenSpec validation, and the frontend/API build checks; record results (319 focused worker/deployment tests passed; OpenSpec strict validation passed; frontend production build passed).
- [x] 3.2 Deploy through the existing GitHub Actions production path and verify health, package generation, schedule gating, and repair endpoint on production without activating n8n or cron. GitHub Actions runs `51343455167` and `51343968027` completed successfully; production repair returned `status=completed` with no n8n/cron activation.
- [x] 3.3 Update `docs/CURRENT-STATE.md` and `docs/product/progress-checklist.md` with only the demonstrated image-recovery and scheduling outcomes; verify no already-published post was mutated.
- [x] 3.4 Perform operator business validation: both repaired pending variants have `article_preview.status=available`, reference `https://silverman.pro/assets/images/search-is-not-one-model.png`, and retain their existing schedule slots (`technical-architect`: `2027-01-01T13:17:00Z`; `short-provocative`: `2026-12-26T14:23:00Z`).
