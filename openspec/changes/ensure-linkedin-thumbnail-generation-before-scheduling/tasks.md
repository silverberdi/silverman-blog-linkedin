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
- [ ] 3.2 Deploy through the existing GitHub Actions production path and verify health, package generation, schedule gating, and repair endpoint on production without activating n8n or cron.
- [ ] 3.3 Update `docs/CURRENT-STATE.md` and `docs/product/progress-checklist.md` with only the demonstrated image-recovery and scheduling outcomes; verify no already-published post was mutated.
- [ ] 3.4 Perform operator business validation: inspect both repaired pending variants, confirm their images are present in package metadata, and confirm their existing schedule slots remain unchanged.
