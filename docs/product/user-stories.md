# User Stories by Backlog Item

Each backlog item is decomposed into business-focused user stories. Stories describe user or operator outcomes, not implementation design.

## BL-001 — Automate Live Blog Publication

**Priority:** P1

**Business context:** Eliminate the manual Git commit and push step required after the worker writes the blog post and image to the public repository checkout.

### US-001 — Automate Live Blog Publication: Story 1

**Description**

As a content operator, I want to validate the generated blog post and image before publication, so that flow a can move a validated post from the public checkout to the live site without manual git intervention.

**Acceptance criteria**

- [x] Validate the generated blog post and image before publication.
- [x] Create a controlled commit in the public blog repository.
- [x] Push the approved commit to the remote repository.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-002 — Automate Live Blog Publication: Story 2

**Description**

As a content operator, I want to confirm that the content becomes available on the live site, so that flow a can move a validated post from the public checkout to the live site without manual git intervention.

**Acceptance criteria**

- [x] Confirm that the content becomes available on the live site.
- [x] Prevent duplicate commits and duplicate publication attempts.
- [x] Handle remote divergence and publication conflicts safely.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-002 — Validate the First Real LinkedIn Publication

**Priority:** P1

**Business context:** Prove that the implemented LinkedIn integration can publish one real post safely and capture the resulting publication identifier.

### US-003 — Validate the First Real LinkedIn Publication: Story 1

**Description**

As a content operator, I want to validate oauth credentials and the member identity, so that one linkedin variant is published successfully, traceably, and without duplicate side effects.

**Acceptance criteria**

- [x] Validate OAuth credentials and the member identity.
- [x] Select one approved LinkedIn variant.
- [x] Move the variant through pending, queued, publishing, and published states.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-11 — [phase3-us003 report](../operations/phase3-us003-linkedin-publication-validation-2026-07-11.md) (`executive-recruiter` on bounded-context campaign).

### US-004 — Validate the First Real LinkedIn Publication: Story 2

**Description**

As a content operator, I want to store the linkedin post urn, so that one linkedin variant is published successfully, traceably, and without duplicate side effects.

**Acceptance criteria**

- [x] Store the LinkedIn post URN.
- [x] Confirm the post is visible on LinkedIn.
- [x] Prevent duplicate publication.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-11 — URN stored; operator confirmed visibility; idempotent rerun passed. Article image preview not validated (BL-009).

### US-005 — Validate the First Real LinkedIn Publication: Story 3

**Description**

As a content operator, I want to restore publication safeguards after the controlled test, so that one linkedin variant is published successfully, traceably, and without duplicate side effects.

**Acceptance criteria**

- [x] Restore publication safeguards after the controlled test.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-11 — `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED=false` restored in `.env` and worker after validation window.

## BL-003 — Correct LinkedIn Status Summary in the Editorial Calendar

**Priority:** P1

**Business context:** Remove incomplete calendar summaries caused by mismatched LinkedIn package and distribution status fields.

### US-006 — Correct LinkedIn Status Summary in the Editorial Calendar: Story 1

**Description**

As a content operator, I want to show the actual package-generation status, so that the calendar accurately reflects package and scheduling status for completed campaigns.

**Acceptance criteria**

- [x] Show the actual package-generation status.
- [x] Show the actual distribution-scheduling status.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15 — unit tests plus operational smoke on `192.168.0.194`: reconcile-close of `2026-07-10-a-bounded-context-is-not-a-folder` persisted `linkedin_package_status=completed` and `linkedin_distribution_status=completed` from `package_status: generated` / `distribution_id`; remaining legacy null rows operator-patched once. Deploy `BUILD_REVISION=1784088086`.

### US-007 — Correct LinkedIn Status Summary in the Editorial Calendar: Story 2

**Description**

As a content operator, I want to keep completed campaign facts immutable, so that the calendar accurately reflects package and scheduling status for completed campaigns.

**Acceptance criteria**

- [x] Keep completed campaign facts immutable.
- [x] Preserve reconciliation idempotency.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15 — unit tests for conflict/idempotency/repair; operational reconcile-close closed scheduled item to completed without republish/package/schedule/lifecycle side effects (`execution_status=reconciled`, `calendar_update_status=reconciled`).

### US-008 — Correct LinkedIn Status Summary in the Editorial Calendar: Story 3

**Description**

As a content operator, I want to avoid changing unrelated campaign or calendar data, so that the calendar accurately reflects package and scheduling status for completed campaigns.

**Acceptance criteria**

- [x] Avoid changing unrelated campaign or calendar data.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15 — unit tests preserve notes/unrelated fields; operational smoke preserved item notes on reconcile-close and touched only LinkedIn summary fields (plus required completion canonical fields) without Flow A republish/package/schedule/lifecycle.

## BL-004 — Activate Flow A Orchestration in n8n

**Priority:** P1

**Business context:** Move Flow A from manually triggered orchestration to a controlled, scheduled n8n workflow.

### US-009 — Activate Flow A Orchestration in n8n: Story 1

**Description**

As a content operator, I want to identify the canonical flow a workflow, so that flow a runs on schedule through n8n without duplicate processing or unintended publication.

**Acceptance criteria**

- [x] Identify the canonical Flow A workflow.
- [x] Confirm correct import and configuration.
- [x] Define execution frequency.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15 — [us-009 validation report](../operations/us-009-canonical-flow-a-n8n-identity-validation-2026-07-15.md). Workflow inactive; proposed schedule 09:00 UTC docs-only. LinkedIn flag temporarily `false` for verify, then restored `true` per operator.

### US-010 — Activate Flow A Orchestration in n8n: Story 2

**Description**

As a content operator, I want to activate the workflow, so that flow a runs on schedule through n8n without duplicate processing or unintended publication.

**Acceptance criteria**

- [x] Activate the workflow.
- [x] Prevent duplicate or concurrent processing.
- [x] Validate restart and recovery behavior.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15 — [us-010 activation validation](../operations/us-010-flow-a-n8n-activation-validation-2026-07-15.md). Server `active: true`, Schedule `0 9 * * *` UTC, single-flight skip + TTL recovery with empty ready. Repo export remains `active: false`. Not BL-005.

### US-011 — Activate Flow A Orchestration in n8n: Story 3

**Description**

As a content operator, I want to keep linkedin publication disabled until separately approved, so that flow a runs on schedule through n8n without duplicate processing or unintended publication.

**Acceptance criteria**

- [x] Keep LinkedIn publication disabled until separately approved.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15 — [us-011 LinkedIn publication-guard validation](../operations/us-011-linkedin-publication-guard-validation-2026-07-15.md). Baseline `true` → temporary `false` → fail-closed `linkedin_publish_not_enabled` → restore `true`. Flow A has no LinkedIn API nodes/paths. Not permanent LinkedIn-off. At US-011 close, BL-005 was still open (closed separately 2026-07-16).

## BL-005 — Run a Fully Unattended Flow A Test

**Priority:** P1

**Business context:** Demonstrate that a new approved blog post can move through Flow A without technical intervention.

### US-012 — Run a Fully Unattended Flow A Test: Story 1

**Description**

As a content operator, I want to accept a new markdown post from the ready folder, so that a new post completes the full unattended flow a path with traceable evidence.

**Acceptance criteria**

- [x] Accept a new Markdown post from the ready folder.
- [x] Generate and validate the image.
- [x] Publish the blog post to the live site.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15/16 — Manual Post A + Schedule Post B. Evidence: [bl-005 validation](../operations/bl-005-unattended-flow-a-validation-2026-07-15.md). Not LinkedIn API publish.

### US-013 — Run a Fully Unattended Flow A Test: Story 2

**Description**

As a content operator, I want to generate linkedin variants, so that a new post completes the full unattended flow a path with traceable evidence.

**Acceptance criteria**

- [x] Generate LinkedIn variants.
- [x] Schedule distribution.
- [x] Complete the source lifecycle.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15/16 — both campaigns `flow_a_complete` with package + staggered schedule + processed sources. Evidence: [bl-005 validation](../operations/bl-005-unattended-flow-a-validation-2026-07-15.md).

### US-014 — Run a Fully Unattended Flow A Test: Story 3

**Description**

As a content operator, I want to complete campaign and calendar records, so that a new post completes the full unattended flow a path with traceable evidence.

**Acceptance criteria**

- [x] Complete campaign and calendar records.
- [x] Require no technical intervention during execution.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-15/16 — campaign + calendar completed for both posts; Schedule fire unattended (no mid-run intervention); post-Pages-lag resume between executions only (same US-002 pattern as Post A). Evidence: [bl-005 validation](../operations/bl-005-unattended-flow-a-validation-2026-07-15.md). BL-006 closed; BL-007 closed 2026-07-17.

## BL-006 — Define the LinkedIn Variant Review Process

**Priority:** P2

**Business context:** Establish a clear business process for reviewing, approving, rejecting, or retaining generated LinkedIn variants.

### US-015 — Define the LinkedIn Variant Review Process: Story 1

**Description**

As a content operator, I want to define whether all variants may eventually be published, so that each linkedin variant has a clear review decision and publication purpose.

**Policy artifact:** [linkedin-variant-review-policy.md](../operations/linkedin-variant-review-policy.md)

**Acceptance criteria**

- [x] Define whether all variants may eventually be published.
- [x] Define when review is mandatory.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-16 — US-015 policy defined (docs/spec); BL-006 remains open until US-016 and US-017.

### US-016 — Define the LinkedIn Variant Review Process: Story 2

**Description**

As a content operator, I want to establish quality and differentiation criteria, so that each linkedin variant has a clear review decision and publication purpose.

**Policy artifact:** [linkedin-variant-review-policy.md](../operations/linkedin-variant-review-policy.md)

**Criteria artifact:** [linkedin-variant-quality-criteria.md](../operations/linkedin-variant-quality-criteria.md)

**Acceptance criteria**

- [x] Establish quality and differentiation criteria.
- [x] Associate each variant with an audience and objective.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-16 — US-016 criteria defined (docs/spec + campaign `variants[]` `objective` metadata); BL-006 remains open until US-017.

### US-017 — Define the LinkedIn Variant Review Process: Story 3

**Description**

As a content operator, I want to support correction or rejection before queueing, so that each linkedin variant has a clear review decision and publication purpose.

**Mechanics artifact:** [linkedin-variant-supervision-mechanics.md](../operations/linkedin-variant-supervision-mechanics.md)

**Acceptance criteria**

- [x] Support correction or rejection before queueing.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-16 — US-017 supervision mechanics implemented (worker routes + docs + tests); BL-006 closed when combined with US-015 and US-016.

## BL-007 — Implement Scheduled LinkedIn Publication Execution

**Priority:** P2

**Business context:** Publish due LinkedIn variants automatically according to the approved editorial schedule.

**Implementation handoff:** Construction WIP for opt-in `auto_queue_pending` on `POST /publish-linkedin-due-variants` exists locally (not on `main`, not OpenSpec-approved). Absorb under this backlog item — see [bl-007-auto-queue-pending-handoff.md](bl-007-auto-queue-pending-handoff.md). Do not mark US-018–US-020 complete from that WIP alone.

### US-018 — Implement Scheduled LinkedIn Publication Execution: Story 1

**Description**

As a content operator, I want to identify due variants, so that due variants are published once, in order, with complete publication evidence.

**Acceptance criteria**

- [x] Identify due variants.
- [x] Move only eligible variants to queued state.
- [x] Publish each variant once.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Validated:** 2026-07-16 — deploy `BUILD_REVISION=c7bce02` on `192.168.0.194`; dry-run smoke with zero campaign mutation; controlled real window published `engineering-leadership` of `flow-a-2026-07-06-why-i-did-not-start-with-the-database` once (URN `urn:li:share:7483618197204770818`), repeat run idempotent. Evidence: [us-018 validation](../operations/us-018-scheduled-linkedin-publication-validation-2026-07-16.md).

### US-019 — Implement Scheduled LinkedIn Publication Execution: Story 2

**Status:** Accepted (operationally validated 2026-07-17).

**Description**

As a content operator, I want to store the external publication identifier, so that due variants are published once, in order, with complete publication evidence.

**Acceptance criteria**

- [x] Store the external publication identifier. — Unit/integration: `test_us019_complete_evidence_after_real_publish_success`, `test_us019_response_carries_evidence_for_published_and_already_published`, `test_us019_auto_queue_results_carry_evidence_including_cross_campaign_scan`; operator contract in [linkedin-publication-prerequisites.md](../deployment/linkedin-publication-prerequisites.md#publication-evidence-and-failure-taxonomy-us-019). Operational: real publish wrote URN `urn:li:share:7483704861348519936` with `linkedin_publication.http_status=201`.
- [x] Record failures clearly. — Demonstrated: `test_us019_failure_context_shape_api_and_transport_errors`, `test_us019_content_rejection_uses_dedicated_stable_code`, `test_us019_success_without_post_identifier_treated_as_failure`.
- [x] Avoid retries that could create duplicates. — Unit: `test_us019_idempotency_preserves_evidence_across_rerun_modes`, `test_us019_no_automatic_retry_after_failed_real_attempt`. Operational: replay warned `linkedin_publish_already_published` with identical URN/`published_at`.
- [x] The outcome is visible and understandable to the intended user. — Response `results[]` / `auto_queue_results[]` carry `linkedin_post_urn` / `published_at`; dry-run published skips surfaced preserved evidence.
- [x] Failures or blocked states are clearly communicated. — Unit failure/blocked tests; operational cadence/sequence blocks left `publish_state` non-`published` with null URN.
- [x] Existing completed work is not duplicated or unintentionally changed. — Existing US-018 auto-queue path preserved; enablement baseline unchanged.

**Validated:** 2026-07-17 — deploy `BUILD_REVISION=3c4d9f5` on `192.168.0.194`; controlled real publish of `executive-recruiter` on `flow-a-2026-07-10-deferring-is-not-avoiding-it-can-be-architecture` with complete success evidence; replay idempotent. Evidence: [us-019/us-020 validation](../operations/us-019-us-020-linkedin-publication-validation-2026-07-17.md).

### US-020 — Implement Scheduled LinkedIn Publication Execution: Story 3

**Status:** Accepted (operationally validated 2026-07-17). **BL-007 closed.**

**Description**

As a content operator, I want to respect audience cadence and sequence, so that due variants are published once, in order, with complete publication evidence.

**Acceptance criteria**

- [x] Respect audience cadence and sequence. — Unit suite (`test_us020_*`); operator contract in [linkedin-publication-prerequisites.md](../deployment/linkedin-publication-prerequisites.md#publish-time-sequence-and-cadence-guard-us-020). Operational: dry-run + real `linkedin_publish_blocked_cadence`; real `linkedin_publish_auto_queue_skipped_sequence`; post-publish cadence after sequence release.
- [x] The outcome is visible and understandable to the intended user. — Distinct stable reasons in dry-run and real responses; blocking vs releasing table in docs.
- [x] Failures or blocked states are clearly communicated. — Unit: failed/cancelled release, evidence fail-closed, cross-campaign independence. Operational: cadence/sequence blocks without LinkedIn calls and without falsely marking `published`.
- [x] Existing completed work is not duplicated or unintentionally changed. — US-018/US-019 paths preserved; dry-run zero campaign mutation (`dbb07a527033e277…`).

**Validated:** 2026-07-17 — same deploy/window as US-019. Evidence: [us-019/us-020 validation](../operations/us-019-us-020-linkedin-publication-validation-2026-07-17.md).

## BL-008 — Define LinkedIn Retry and Recovery Rules

**Priority:** P2

**Business context:** Create safe business rules for handling LinkedIn publication failures and uncertain outcomes.

### US-021 — Define LinkedIn Retry and Recovery Rules: Story 1

**Status:** Accepted (policy defined 2026-07-16; uncertain-class classification and duplicate-prevention procedure operationally exercised 2026-07-17; operator-accepted 2026-07-17). Evidence: [us-021/us-022 validation](../operations/us-021-us-022-linkedin-retry-recovery-validation-2026-07-17.md).

**Description**

As a content operator, I want to classify recoverable and non-recoverable errors, so that linkedin failures can be recovered without losing traceability or duplicating content.

**Policy artifact:** [linkedin-retry-recovery-classification.md](../operations/linkedin-retry-recovery-classification.md)

**Acceptance criteria**

- [x] Classify recoverable and non-recoverable errors. — Spec requirement "Recovery classification of failure outcomes" (`linkedin-retry-recovery-classification`); classification table keyed on `last_error_code` + `http_status` (incl. `null` and `201`; unlisted combinations fail safe to uncertain) in [linkedin-retry-recovery-classification.md](../operations/linkedin-retry-recovery-classification.md) and summarized in [linkedin-publication-prerequisites.md](../deployment/linkedin-publication-prerequisites.md#retry-and-recovery-classification-us-021).
- [x] Define token-renewal behavior. — Spec requirement "Token-renewal behavior": existing OAuth refresh/reauthorization mechanics as only token recovery paths; never a reaction within a failed request; renewal precedes manual re-queue for token-class failures.
- [x] Prevent duplicate posts after timeouts. — Spec requirement "Duplicate prevention after timeouts and uncertain outcomes": mandatory operator verification on LinkedIn before re-queue of uncertain outcomes; post exists → manual evidence repair to `published` (re-queue forbidden); post absent → manual re-queue safe. Defined policy only — no automatic mechanism added.
- [x] The outcome is visible and understandable to the intended user. — Spec requirement "Operator-visible classification and recovery documentation": policy document plus classification summary and verification step at the manual re-queue touchpoint in the prerequisites doc.
- [x] Failures or blocked states are clearly communicated. — Spec requirement "Blocked outcomes are a separate non-failure class": blocked codes listed with no-`publish_state`-change statement and per-condition recovery, distinct from the four failure classes.
- [x] Existing completed work is not duplicated or unintentionally changed. — No modified capabilities; zero changes under `src/`, `tests/`, `n8n/`, `deploy/`; US-018/US-019/US-020 contracts referenced additively (BL-007 stays closed).

**Defined:** 2026-07-16 — US-021 policy defined (docs + canonical spec); acceptance criteria demonstrated at policy-definition scope only, not operationally validated. Known divergence recorded for US-022 (manual re-queue of a `failed` variant cleared stored `linkedin_publication` failure evidence) — resolved by the US-022 implementation: re-queue now preserves evidence.

### US-022 — Define LinkedIn Retry and Recovery Rules: Story 2

**Status:** Accepted (operationally validated 2026-07-17 on `192.168.0.194`, `BUILD_REVISION=d15d85b`; operator-accepted 2026-07-17). **BL-008 closed.** Primary recovery chain demonstrated end-to-end on a real variant (controlled transport failure → `uncertain` classification → guardrail rejections → attested re-queue → successful retry with append-only evidence → idempotent replay); correction/cancellation/exhaustion paths remain at unit-test scope. Evidence: [us-021/us-022 validation](../operations/us-021-us-022-linkedin-retry-recovery-validation-2026-07-17.md).

**Description**

As a content operator, I want to set retry limits, so that linkedin failures can be recovered without losing traceability or duplicating content.

**Policy artifact:** [linkedin-retry-recovery-classification.md](../operations/linkedin-retry-recovery-classification.md) (US-022 sections)

**Acceptance criteria** (demonstrated at implemented + unit-test scope only)

- [x] Set retry limits. — Per-variant budget of 3 real LinkedIn API attempts (initial + 2 manual retries); only real API calls count (dry-runs, queue ops, blocked outcomes, corrections, cancellations never consume); no shared campaign pool; exhausted re-queue fails with `linkedin_publish_retry_limit_exhausted`. Unit evidence: `test_us022_two_manual_retries_allowed_third_requeue_blocked`, `test_us022_blocked_dry_run_and_queue_operations_consume_no_attempts`, `test_us022_variants_do_not_share_campaign_retry_pool`, `test_us022_no_automatic_retry_and_failed_excluded_from_auto_queue`.
- [x] Preserve operational evidence. — Append-only `linkedin_publication_attempts` (one immutable entry per real API call) and `linkedin_recovery_history` (one event per mutating failed-state action); re-queue no longer clears `linkedin_publication` (US-021 divergence resolved); legacy failed variants lazily normalized, invalid evidence fails closed (`linkedin_publish_recovery_evidence_invalid`). Unit evidence: `test_us022_failure_then_success_retains_both_attempts`, `test_us022_requeue_preserves_latest_failure_context`, `test_us022_legacy_failed_variant_normalizes_on_first_requeue`, `test_us022_invalid_legacy_evidence_fails_closed`.
- [x] Support safe manual intervention. — Class-aware re-queue confirmations (`remediation_completed`, `linkedin_post_absence_verified`), content correction of failed content-invalid variants via `POST /correct-linkedin-variant` (stays `failed`, never auto-queued), `failed → cancelled` with full evidence preservation and no LinkedIn call. Unit evidence: `test_us022_class_specific_requeue_authorization`, `test_us022_correct_failed_content_invalid_keeps_failed_and_audits`, `test_us022_cancel_exhausted_failed_variant_preserves_all_evidence`, `test_cancel_failed_variant_now_supported_preserves_evidence`.
- [x] The outcome is visible and understandable to the intended user. — Additive `publication_attempt_count` / `manual_retries_used` / `manual_retries_remaining` on queue and per-variant publish results, `recovery_classification` on failed-state results; operator procedures with per-class HTTP examples in [linkedin-publication-prerequisites.md](../deployment/linkedin-publication-prerequisites.md#retry-recovery-classification-and-bounded-manual-retry-us-021--us-022). Unit evidence: `test_us022_queue_endpoint_exposes_counters_and_requires_auth`, `test_us022_pending_queue_reports_zero_counters_and_no_class`.
- [x] Failures or blocked states are clearly communicated. — Stable codes `linkedin_publish_retry_limit_exhausted`, `linkedin_publish_recovery_confirmation_required` / `_invalid`, `linkedin_publish_content_correction_required`, `linkedin_publish_recovery_evidence_invalid`; unknown `recovery_confirmation` values → HTTP 422; third failed publish reports zero retries remaining. Unit evidence: `test_us022_class_specific_requeue_authorization`, `test_us022_queue_endpoint_rejects_unknown_confirmation_with_422`.
- [x] Existing completed work is not duplicated or unintentionally changed. — No new endpoints/env vars/`publish_state` values; enablement guard fail-closed; US-018/US-019/US-020 suites pass unmodified except two assertions superseded by the approved failed-cancellation contract; full pytest green (1033 passed). BL-007 unchanged.

**Implemented:** 2026-07-16 — worker code + unit suites (`tests/test_linkedin_publication.py`, `tests/test_linkedin_supervision_flow.py`); acceptance demonstrated at implemented/unit-test scope only. Story acceptance and BL-008 closure require a separate business review and operational validation.

## BL-009 — Validate LinkedIn Article Preview Rendering

**Priority:** P2

**Business context:** Confirm that LinkedIn renders the expected title, description, image, and link preview.

### US-023 — Validate LinkedIn Article Preview Rendering: Story 1

**Status:** Accepted (operationally validated 2026-07-17 on `192.168.0.194`, `BUILD_REVISION=d15d85b`; operator-accepted 2026-07-17).

**Description**

As a content operator, I want to verify title and description, so that published linkedin posts display the intended article preview.

**Operator procedure:** [linkedin-publication-prerequisites.md](../deployment/linkedin-publication-prerequisites.md#article-preview-input-verification-us-023)

**Acceptance criteria**

- [x] Verify title and description. — Unit: `test_full_pass_all_checks`, `test_checkout_title_and_description_mismatch`, `test_og_per_field_mismatch_codes`, `test_og_whitespace_normalization_passes` (`tests/test_linkedin_preview_validation.py`). Operational: real `og_description_mismatch` detected on both 2026-07-15 campaigns, remediated (blog template commit `e4d10de`), re-verified passing against the live site.
- [x] Verify image availability. — Unit: `test_public_image_unreachable`, `test_public_image_not_image_content_type`. Operational: missing `og:image` detected on live pages (`og_tags_missing`), remediated, passing after remediation; `public_image_availability` HTTPS 2xx `image/*` confirmed.
- [x] The outcome is visible and understandable to the intended user. — Unit: `test_endpoint_dry_run_defaults_true_and_returns_structured_response`, `test_dry_run_leaves_campaign_document_byte_identical`, `test_real_run_persists_evidence_and_changes_no_other_field`. Operational: structured `status`/`checks{}`/`codes[]` responses; real runs persisted `linkedin_article_preview_validation` evidence (`validated_at` 2026-07-17T18:11Z).
- [x] Failures or blocked states are clearly communicated. — Unit: `test_unreachable_public_url_is_not_reported_as_mismatch`, `test_blocked_campaign_not_found_makes_no_http_calls`, `test_blocked_package_not_generated_makes_no_http_calls`, `test_multi_failure_single_pass_reports_all_codes`. Operational: stable codes `linkedin_preview_validation_og_tags_missing` + `linkedin_preview_validation_og_description_mismatch` reported on a real failure.
- [x] Existing completed work is not duplicated or unintentionally changed. — Unit: existing suites unmodified (full pytest 1058 passed at implementation). Operational: dry-run campaign documents byte-identical (sha256); real runs changed only the evidence block; zero LinkedIn API calls.

**Validated:** 2026-07-17 — deploy `BUILD_REVISION=d15d85b` on `192.168.0.194`; real failure detection → live-site remediation (`silverberdi.github.io` commit `e4d10de`: `og:image`, description source, canonical site url) → passing dry-run and real runs with persisted evidence on `flow-a-2026-07-15-keep-contracts-boring` and `flow-a-2026-07-15-search-is-not-one-model`. Evidence: [us-023 validation](../operations/us-023-linkedin-preview-input-validation-2026-07-17.md). Validated ≠ US-024 rendering confirmation: passing means the inputs LinkedIn scrapes are correct.

### US-024 — Validate LinkedIn Article Preview Rendering: Story 2

**Status:** Accepted (operationally demonstrated 2026-07-17 on a real campaign; operator-accepted 2026-07-17). No worker code: US-024 is an operator procedure + evidence-capture story (docs + canonical procedure-spec only).

**Description**

As a content operator, I want to confirm preview behavior on linkedin, so that published linkedin posts display the intended article preview.

**Operator procedure:** [linkedin-preview-rendering-confirmation.md](../operations/linkedin-preview-rendering-confirmation.md)

**Acceptance criteria**

- [x] Confirm preview behavior on LinkedIn. — Demonstrated 2026-07-17 via the post-publish observation point: real post `urn:li:share:7483953784612786177` (`keep-contracts-boring :: executive-recruiter`) observed against recorded `article_preview` metadata; no article card rendered. Pre-publish Post Inspector attempt honestly recorded as `confirmation_blocked` (tool unavailable — app crash across browsers). Evidence: [blocked attempt](../operations/us-024-preview-confirmation-blocked-2026-07-17.md), [post-publish confirmation](../operations/us-024-preview-confirmation-keep-contracts-boring-2026-07-17.md).
- [x] Identify cache or metadata issues. — Demonstrated via the decision matrix: US-023 `passed` (real run `2026-07-17T18:11:32Z`) × no card observed → `preview_not_rendered_post_format` (not cache, not inputs). The earlier same-day US-023 failure (`og_tags_missing`, `og_description_mismatch`) exercised the `preview_inputs_incorrect` remediation loop end-to-end before any LinkedIn observation.
- [x] The outcome is visible and understandable to the intended user. — Two completed evidence records using the fixed outcome vocabulary (`confirmation_blocked`, `preview_not_rendered_post_format`) and the per-confirmation template (campaign id, `public_url`, US-023 run reference, UTC timestamps, outcome label, operator).
- [x] Failures or blocked states are clearly communicated. — Post Inspector outage recorded as `confirmation_blocked` with the named condition and next action, never guessed as a confirmation and never recorded as an input or rendering failure.
- [x] Existing completed work is not duplicated or unintentionally changed. — Zero changes under `src/`, `tests/`, `n8n/`, `deploy/`; campaign metadata never edited by confirmation recording; publication evidence untouched.

**Demonstrated:** 2026-07-17 — procedure executed end-to-end on a real campaign with completed evidence records; the fallback reaction to `preview_not_rendered_post_format` is US-025 scope.

### US-025 — Validate LinkedIn Article Preview Rendering: Story 3

**Status:** Accepted (operationally demonstrated 2026-07-17 on a real campaign; operator-accepted 2026-07-17). **BL-009 closed.** US-025 itself is an operator fallback-policy story (docs + canonical procedure-spec only). Demonstrated business outcome caveat: the v1 text post rendered no article card — accepted per policy at the time. Corrective implementation added after acceptance: available preview metadata now publishes through explicit REST Posts API `content.article` with a LinkedIn Images API thumbnail upload, and fails closed if the image cannot be read or uploaded instead of silently publishing text-only.

**Description**

As a content operator, I want to define a fallback when the preview is incorrect, so that published linkedin posts display the intended article preview.

**Operator policy:** [linkedin-preview-fallback-policy.md](../operations/linkedin-preview-fallback-policy.md)

**Acceptance criteria**

- [x] Define a fallback when the preview is incorrect. — Policy defined (canonical spec `linkedin-article-preview-fallback` + [policy doc](../operations/linkedin-preview-fallback-policy.md)) and demonstrated 2026-07-17: recorded triggering US-024 outcome (`preview_not_rendered_post_format` on `keep-contracts-boring`) → post-publish default decision **accept and record** executed with zero endpoint calls → completed evidence record with fixed label `fallback_accept_rendering`; escalation recorded as `fallback_format_change_deferred` naming the `content.article` future-change preconditions. Evidence: [us-025 fallback decision](../operations/us-025-preview-fallback-decision-keep-contracts-boring-2026-07-17.md).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: completed per-decision evidence records using the fixed vocabulary and template (campaign id, variant `publish_state`, US-024/US-023 references, action + classification, endpoint calls (none), resulting state, outcome label, operator + UTC timestamp).
- [x] Failures or blocked states are clearly communicated. — The blocked-state discipline was exercised upstream in the same demonstration chain: the Post Inspector outage was recorded as `confirmation_blocked` (US-024) with named condition and next action rather than improvising a fallback without a recorded trigger.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: campaign document sha256 unchanged by the decision; `publication_attempt_count`/`manual_retries_used` unchanged (zero retry-budget consumption); no `recovery_confirmation` used; publication evidence untouched; guard/cadence/idempotency contracts unmodified.

**Demonstrated:** 2026-07-17 — fallback decision executed end-to-end on a real campaign with completed evidence records. BL-009 closure requires US-023, US-024, and US-025 to be accepted.

## BL-010 — Add Operational Observability

**Priority:** P3

**Business context:** Provide a consolidated view of Flow A execution health and campaign status.

### US-026 — Add Operational Observability: Story 1

**Status:** Accepted (operator-accepted 2026-07-17 on `192.168.0.194`,
`BUILD_REVISION=b67c538` after controlled live smoke of
`GET /flow-a/operational-status`). Evidence:
[flow-a-operational-status.md](../operations/flow-a-operational-status.md).

**Description**

As a system operator, I want to identify successful and failed executions, so that operators can understand system health and campaign progress from one clear operational view.

**Acceptance criteria**

- [x] Identify successful and failed executions. — Live smoke: 46 successful / 0 failed persisted runs in one authenticated response (`now_utc=2026-07-17T22:55:00Z`).
- [x] Identify blocked or stale campaigns. — Live smoke: 6 campaigns with `failed_campaigns=1`, `blocked_campaigns=1`, `stale_campaigns=0`, `in_progress_campaigns=1`, `successful_campaigns=4`.
- [x] Show delayed calendar items. — Live smoke: `delayed_calendar_items` present (count 0 at observation instant; field and summary exposed).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: consolidated JSON with counts, LinkedIn publish_state breakdown, and secret-safe campaign/run summaries; no raw multi-file inspection required.
- [x] Failures or blocked states are clearly communicated. — Live smoke: `status=partial` with 16 `data_issues`; failed/blocked campaign counts and `github_pages_checkout` dependency failure for an existing failed campaign.
- [x] Existing completed work is not duplicated or unintentionally changed. — Live smoke: byte-for-byte zero mutation across 128 editorial files; auth 401; invalid `now_utc` 422; deterministic repeat GET.

### US-027 — Add Operational Observability: Story 2

**Status:** Accepted (operator-accepted 2026-07-17 on `192.168.0.194`,
`BUILD_REVISION=b67c538` after controlled live smoke of
`GET /flow-a/operational-status`). Evidence:
[flow-a-operational-status.md](../operations/flow-a-operational-status.md).

**Description**

As a system operator, I want to capture stage duration, so that operators can understand system health and campaign progress from one clear operational view.

**Acceptance criteria**

- [x] Capture stage duration. — Live smoke: `summary.stage_durations` reported `campaigns_with_stage_durations=6`, `executions_with_duration=46`, `stage_intervals_reported=47`; all 6 campaigns included `stage_durations`.
- [x] Surface failures by external dependency. — Live smoke: top-level `dependency_failures` and summary buckets; `github_pages_checkout` count 1 with `blog_publish_target_exists`.
- [x] Allow status review without opening multiple raw files. — Demonstrated: single authenticated GET returns executions, campaigns, calendar delay, stage durations, and dependency buckets together.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: whole-second durations and named dependency buckets in the same response as US-026 classifications.
- [x] Failures or blocked states are clearly communicated. — Live smoke: dependency failure entry names campaign id and error codes; `data_issues` counted in summary.
- [x] Existing completed work is not duplicated or unintentionally changed. — Live smoke: zero mutation; no alert ledger write; no external integration calls as part of status.

## BL-011 — Add Operational Alerts

**Priority:** P3

**Business context:** Notify the operator when the system requires attention.

### US-028 — Add Operational Alerts: Story 1

**Status:** Accepted (operator-accepted 2026-07-17 on `192.168.0.194`, `BUILD_REVISION=b67c538` after controlled live smoke). Evidence: [flow-a-operational-alerts.md](../operations/flow-a-operational-alerts.md).

**Description**

As a system operator, I want to alert on items moved to error, so that important failures and blocked states generate timely, actionable alerts.

**Acceptance criteria**

- [x] Alert on items moved to error. — Demonstrated via controlled fixtures and live smoke: failed campaigns with `source_file_status.location=error` produce `item_moved_to_error` from `POST /flow-a/operational-alerts/evaluate` (live evaluate returned this type from existing evidence).
- [x] Alert on image-generation failure. — Demonstrated: `comfyui` / `blog_image_generation_*` dependency evidence produces `image_generation_failure` (controlled fixtures).
- [x] Alert on blog publication failure. — Demonstrated: `blog_publish_*` / `blog_git_publication_*` codes produce `blog_publication_failure`; LinkedIn-preview checkout codes are excluded (fixtures + live smoke returned this type).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: secret-safe alert objects include type, severity, fingerprint, identifiers, codes, dependency, and short summary.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: evaluate responses label alert types and emission status (`not_requested` / `disabled` / `misconfigured` / emitted); evaluate-only leaves lifecycle bytes unchanged.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: derivation reuses operational-status evidence; evaluate-only and emit paths do not mutate campaign/run/editorial lifecycle.

### US-029 — Add Operational Alerts: Story 2

**Description**

As a system operator, I want to alert on partial calendar execution, so that important failures and blocked states generate timely, actionable alerts.

**Status:** Accepted (operator-accepted 2026-07-17 on `192.168.0.194`, `BUILD_REVISION=b67c538` after controlled live smoke + prior fixture demonstration). Evidence: [flow-a-operational-alerts.md](../operations/flow-a-operational-alerts.md).

**Acceptance criteria**

- [x] Alert on partial calendar execution. — Demonstrated via controlled fixtures: delayed calendar items produce `partial_calendar_execution` (severity `warning`, reason `calendar_item_past_due`, `calendar_item_id`; titles omitted) from `POST /flow-a/operational-alerts/evaluate`.
- [x] Alert on LinkedIn token or publication failure. — Demonstrated: `linkedin` dependency-bucket / LinkedIn progress `failure_codes` produce `linkedin_token_or_publication_failure` (`dependency=linkedin`, severity `error`); preview checkout codes excluded.
- [x] Alert on stale campaigns. — Demonstrated: campaigns with `stale=true` produce `stale_campaign` (severity `warning`).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: structured alert type, severity, fingerprint, safe identifiers, codes/reasons, and short summaries without secrets or content bodies; eight-type `summary.counts` on live evaluate.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: severity differentiation (`warning` vs `error`); emission status remains explicit when emit is requested (`disabled` on live fail-closed smoke).
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: reuses operational-status evidence and the US-028 evaluate/emit path; evaluate-only zero lifecycle mutation; US-028 types still produced on live smoke.

### US-030 — Add Operational Alerts: Story 3

**Status:** Accepted (operator-accepted 2026-07-17 on `192.168.0.194`, `BUILD_REVISION=b67c538` after controlled live smoke). **BL-011 closed 2026-07-17.** Evidence: [flow-a-operational-alerts.md](../operations/flow-a-operational-alerts.md).

**Description**

As a system operator, I want to alert on unhealthy worker or failed n8n workflow, so that important failures and blocked states generate timely, actionable alerts.

**Acceptance criteria**

- [x] Alert on unhealthy worker or failed n8n workflow. — Demonstrated: degraded folder readiness produces `unhealthy_worker` (fixtures); live report ingest produced `failed_n8n_workflow`; failed runs alone do not; healthy live folders correctly yield `unhealthy_worker=0`.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: secret-safe alert objects include type, severity, fingerprint, `workflow_id` / optional `execution_id`, sorted reason codes, and short summaries; eight-type `summary.counts`.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: evaluate responses label alert types and emission status; report returns structured acknowledgment; evaluate-only leaves lifecycle bytes unchanged; live emit fail-closed → `disabled`.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: reuses evaluate/emit/ledger; US-028 types still produced on live smoke; no BL-015 UI; no parallel alerts channel.

**Follow-ups (completed 2026-07-17):** production webhook enablement (`SILVERMAN_FLOW_A_OPERATIONAL_ALERTS_ENABLED=true`, internal `http://n8n:5678/webhook/silverman-flow-a-operational-alerts`); n8n Error Trigger → `report-orchestration-failure` via `silvermanFlowAErrorReport01` as Flow A `errorWorkflow`; daily evaluate/emit schedule `silvermanFlowAAlertsEvaluate01`.

## BL-012 — Consolidate Recovery for Incomplete Campaigns

**Priority:** P3

**Business context:** Provide a consistent recovery model for campaigns that stop before completion.

### US-031 — Consolidate Recovery for Incomplete Campaigns: Story 1

**Description**

As a system operator, I want to identify the last valid stage, so that incomplete campaigns can be resumed or repaired safely and predictably.

**Status:** Implemented, automated-tested, deployed (`BUILD_REVISION=018aa36` on `192.168.0.194`), and acceptance criteria validated against fixture evidence (2026-07-18). **BL-012 closed 2026-07-18**. Evidence: [bl-012 acceptance](../operations/bl-012-incomplete-campaign-recovery-acceptance-2026-07-18.md), [flow-a-incomplete-campaign-recovery.md](../operations/flow-a-incomplete-campaign-recovery.md).

**Acceptance criteria**

- [x] Identify the last valid stage.
- [x] Resume without repeating successful work.
- [x] Repair inconsistent metadata.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-032 — Consolidate Recovery for Incomplete Campaigns: Story 2

**Description**

As a system operator, I want to classify recovery actions, so that incomplete campaigns can be resumed or repaired safely and predictably.

**Status:** Implemented, automated-tested, deployed (`BUILD_REVISION=018aa36` on `192.168.0.194`), and acceptance criteria validated against fixture evidence (2026-07-18). **BL-012 closed 2026-07-18**. Evidence: [bl-012 acceptance](../operations/bl-012-incomplete-campaign-recovery-acceptance-2026-07-18.md), [flow-a-incomplete-campaign-recovery.md](../operations/flow-a-incomplete-campaign-recovery.md).

**Acceptance criteria**

- [x] Classify recovery actions.
- [x] Preserve attempt history.
- [x] Support safe cancellation when recovery is not appropriate.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-013 — Validate Concurrency and Duplicate Execution Protection

**Priority:** P3

**Business context:** Ensure that simultaneous or repeated triggers cannot process the same content twice.

### US-033 — Validate Concurrency and Duplicate Execution Protection: Story 1

**Description**

As a system operator, I want to prevent duplicate post processing, so that concurrent triggers do not create duplicate artifacts or external publications.

**Status:** Implemented, automated-tested, acceptance criteria validated against fixture evidence (2026-07-18), and **deployed** on `192.168.0.194` (`BUILD_REVISION=018aa36`). **BL-013 closed 2026-07-18**. See [flow-a-concurrency-duplicate-execution-protection-us-033.md](../operations/flow-a-concurrency-duplicate-execution-protection-us-033.md).

**Acceptance criteria**

- [x] Prevent duplicate post processing.
- [x] Prevent duplicate image generation.
- [x] Prevent duplicate blog publication.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-034 — Validate Concurrency and Duplicate Execution Protection: Story 2

**Description**

As a system operator, I want to prevent duplicate scheduling, so that concurrent triggers do not create duplicate artifacts or external publications.

**Status:** Implemented, automated-tested, acceptance criteria validated against fixture evidence (2026-07-18), and **deployed** on `192.168.0.194` (`BUILD_REVISION=018aa36`). **BL-013 closed 2026-07-18**. See [flow-a-concurrency-duplicate-execution-protection-us-034.md](../operations/flow-a-concurrency-duplicate-execution-protection-us-034.md).

**Acceptance criteria**

- [x] Prevent duplicate scheduling.
- [x] Prevent duplicate LinkedIn publication.
- [x] Recover abandoned processing claims.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-035 — Validate Concurrency and Duplicate Execution Protection: Story 3

**Description**

As a system operator, I want to validate behavior during restarts, so that concurrent triggers do not create duplicate artifacts or external publications.

**Status:** Implemented, automated-tested, acceptance criteria validated against restart-interruption fixture evidence (2026-07-18), and **deployed** on `192.168.0.194` (`BUILD_REVISION=018aa36`). US-033 and US-034 remain accepted. **BL-013 closed 2026-07-18**. See [flow-a-concurrency-duplicate-execution-protection-us-035.md](../operations/flow-a-concurrency-duplicate-execution-protection-us-035.md).

**Acceptance criteria**

- [x] Validate behavior during restarts.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-014 — Establish Backup and Restore for Editorial State

**Priority:** P3

**Business context:** Protect the files and metadata required to recover the editorial system.

### US-036 — Establish Backup and Restore for Editorial State: Story 1

**Description**

As a system operator, I want to define backup scope, so that editorial state can be restored from a verified backup.

**Operator policy:** [editorial-backup-scope-retention-integrity.md](../operations/editorial-backup-scope-retention-integrity.md) (scope, retention, integrity — US-036; restore is US-037).

**Status:** Implemented, automated-tested, and acceptance criteria validated against fixture evidence (2026-07-18). Not a live production restore execution. **BL-014 closed 2026-07-18**. Evidence: [bl-014 acceptance](../operations/bl-014-editorial-backup-restore-acceptance-2026-07-18.md).

**Acceptance criteria**

- [x] Define backup scope.
- [x] Define retention.
- [x] Verify backup integrity.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-037 — Establish Backup and Restore for Editorial State: Story 2

**Description**

As a system operator, I want to test restoration, so that editorial state can be restored from a verified backup.

**Operator recovery procedure:** [editorial-backup-restore-recovery.md](../operations/editorial-backup-restore-recovery.md) (restore drills + recovery — US-037; integrity verify remains US-036).

**Status:** Implemented, automated-tested, and acceptance criteria validated against fixture restore drills + recovery procedure (2026-07-18). Live production restore remains operator-gated; not required for acceptance. **BL-014 closed 2026-07-18**. Evidence: [bl-014 acceptance](../operations/bl-014-editorial-backup-restore-acceptance-2026-07-18.md).

**Acceptance criteria**

- [x] Test restoration.
- [x] Document the recovery procedure.
- [x] Protect calendar, campaigns, runs, posts, images, and LinkedIn artifacts.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-015 — Implement Flow A LinkedIn Variant Supervision Console

**Priority:** P3

**Business context:** Provide an operator-facing console to supervise Flow A LinkedIn variants after distribution scheduling and before LinkedIn API publication, per [linkedin-variant-review-policy.md](../operations/linkedin-variant-review-policy.md).

**Prerequisites:** BL-006 US-015 (policy defined). US-017 SHOULD supply persisted edit/cancel/defer mechanics before console actions constrain BL-007 eligibility.

### US-038 — Implement Flow A LinkedIn Variant Supervision Console: Story 1

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted).

**Description**

As a content operator, I want to see Flow A LinkedIn variants on a calendar or campaign view while they are pending, so that I can supervise scheduled publication without inspecting raw files.

**Acceptance criteria**

- [x] Present `pending` variants with campaign id, variant id, audience, `scheduled_at_utc`, and `publish_state`. — Demonstrated by `GET /flow-a/linkedin-variants/pending-supervision` + `tests/test_linkedin_variant_pending_supervision.py`.
- [x] Align the view with the editorial calendar where applicable. — Demonstrated: calendar join fields when calendar loads; missing/invalid calendar still lists pending rows with issues.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: static console at `GET /flow-a/console/linkedin-variant-supervision` (same-origin HTML; no raw mount inspection).
- [x] Failures or blocked states are clearly communicated. — Demonstrated: `issues[]` / `status=partial` for campaign/calendar read failures; enablement-off as display-only context.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: separate read paths; no US-017 mutation UI; publication enablement guard unchanged.

### US-039 — Implement Flow A LinkedIn Variant Supervision Console: Story 2

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted).

**Description**

As a content operator, I want to edit variant text and adjust scheduled timing before queue, so that I can correct derivatives during the optional supervision window.

**Acceptance criteria**

- [x] Edit variant content before queue authorization. — Demonstrated: console Edit control calls `POST /correct-linkedin-variant` (`tests/test_linkedin_variant_pending_supervision.py`).
- [x] Defer or reschedule relative to distribution strategy rules. — Demonstrated: console Defer control calls `POST /defer-linkedin-variant` with `new_scheduled_at_utc`.
- [x] Persist operator changes traceably (aligned with US-017 when implemented). — Demonstrated: persistence via existing US-017 POSTs only; no parallel mutation SoT.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: dry-run vs real banners; list refresh after real success; `draft_content` on pending-supervision GET.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: US-017 codes surfaced in console (`linkedin_supervision_variant_not_pending`, `linkedin_supervision_defer_time_invalid`, etc.).
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: no cancel UI; no new mutation endpoints; secrets audit still passes; BL-007 / publication guards untouched.

### US-040 — Implement Flow A LinkedIn Variant Supervision Console: Story 3

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted).

**Description**

As a content operator, I want to cancel or defer variants and see why publication is blocked, so that operator overrides constrain future BL-007 auto-queue eligibility.

**Acceptance criteria**

- [x] Cancel or defer variants before queue per the LinkedIn variant review policy. — Demonstrated: console Cancel calls `POST /cancel-linkedin-publication`; Defer retained from US-039 (`tests/test_linkedin_variant_pending_supervision.py`).
- [x] Surface blocked states (publication enablement, integration failures, deferred capabilities). — Demonstrated: enablement display-only banner; deferred/`auto_queue_eligible`/`operator_supervision_reason` on rows; `integration_failures[]` for failed siblings.
- [x] Invoke worker capabilities over HTTP only (ADR-0001); do not bypass publication guards. — Demonstrated: browser calls existing US-017 cancel/defer/edit POSTs; GET remains non-mutating; no enablement bypass.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: dry-run vs real cancel banners; real cancel refreshes list; eligibility exclusion copy; `pending`/`cancelled`/`flow_a_complete` ≠ LinkedIn API published.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: cancel codes (`linkedin_publish_cancel_not_allowed`, not-pending/action-not-allowed/idempotency, 401/422) plus retained edit/defer mapping.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: no new mutation SoT; edit/defer preserved; secrets audit still passes; BL-007 / publication guards untouched.

**US-040 variants**

These variants extend US-040 inside BL-015. They are not a new backlog item and MUST NOT be treated as Flow B implementation scope. They improve the same Flow A supervision console as a dark, mobile-friendly operational product ready for a future public URL protected by Google authentication.

**UX direction after US-040F (operator feedback 2026-07-18):** US-040A–F delivered stack, dual List+Month views, ScheduleEditor, auth readiness, polish, and a first redesign pass. Operator review rejected list-first triage and day-agenda dumps as the mental model. Subsequent variants (US-040G onward) **supersede list-as-first-class-view** for the product UX: the console MUST become **calendar-first** (Week default, Month secondary), **event-modal** driven, **local-time** oriented, with **toast** feedback, **cancelled-item** handling, and a **max 2 publications per local day** density rule. **US-040L** further collapses the always-visible filters dock into a header Search/Filters control + modal so metric chips and advanced filters are not a permanent second strip. **US-040M** shows completed blog calendar items as **Published on blog** (not Planned), without implying LinkedIn API published. Prior List-preserving language in US-040A–F remains historical for those stories’ demonstrated scope; it MUST NOT block US-040G+ from removing the list surface.

**Shared UX Definition of Done (US-040G–US-040M — normative)**

These rules apply to every US-040G–M story. Automated tests and OpenSpec task checkboxes are **necessary but not sufficient**.

- **Product-quality bar:** The delivered UI MUST read as a modern, responsive, operational calendar product (clear hierarchy, balanced density, calm empty/loading/error states, usable on laptop and phone). Checkbox completion alone MUST NOT imply Story accepted.
- **Visual evidence:** Each story’s OpenSpec change MUST require desktop + mobile evidence (screenshots or equivalent browser-driven capture) for that story’s Visual DoD scenes — not only Vitest/component assertions.
- **Operator walkthrough gate:** **Story accepted** for US-040G–M MUST NOT be marked until the content operator completes a live walkthrough on the deployed (or explicitly agreed preview) console and confirms the UX meets the story’s intent. “Business outcome demonstrated” / implementation commit is allowed before that gate; **Acceptance criteria validated** and **Story accepted** are not.
- **Partial UX is incomplete:** If the walkthrough finds the UI still feels like a technical status page, empty/broken, or cognitively heavy, the story stays in progress — follow-up OpenSpec work, not silent AC re-interpretation.
- **BL-015 stays open** until the backlog completion outcome is operator-validated; shipping G–M code does not close BL-015 by itself.

**Additional prerequisites:** BL-021 remains the home for full editorial cadence policy; US-040K may ship an interim console/worker density cap (max 2/local day) that BL-021 MAY later supersede. Future Google authentication stays out of scope, but API boundaries MUST remain ready for it.

### US-040A — Implement Flow A LinkedIn Variant Supervision Console: Modern Frontend Stack Without Rebuild

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted).

**Description**

As a system owner, I want the supervision console to use a maintainable modern frontend stack incrementally, so that the operator experience can improve without rewriting the existing worker, n8n workflows, or publication pipeline.

**Acceptance criteria**

- [x] Define the frontend stack decision in the OpenSpec proposal before implementation; the default recommendation SHOULD be React + TypeScript + Vite, or an explicitly justified equivalent modern stack. — Demonstrated: proposal + `frontend/linkedin-variant-supervision-console/` is React + TypeScript + Vite.
- [x] Treat the stack change as a console-layer modernization only; do not rewrite the worker business logic, n8n workflows, Python utilities, file contracts, publication guards, or existing HTTP mutation semantics as part of this variant. — Demonstrated: worker change is static-asset serving only; US-017 POSTs unchanged.
- [x] Preserve the existing same-origin console route or provide a compatible replacement route so current operator access remains understandable during migration. — Demonstrated: `GET /flow-a/console/linkedin-variant-supervision` serves Vite `index.html` + same-origin `/assets/*`.
- [x] Preserve the existing list-oriented pending-variant supervision experience as a first-class view in the modernized console. — Demonstrated: `ListView` with edit/defer/cancel; calendar is scaffold-only via view switcher.
- [x] Build the UI as componentized operational screens, including list view, month calendar view, item detail, schedule editor, status summary, filters, confirmation flows, and shared API/error handling. — Demonstrated: components under `frontend/.../src/components/` + `api/` (calendar/schedule/filters are scaffolds).
- [x] Keep the browser API access centralized behind a typed client or equivalent boundary so future Google/OIDC authentication can be added without changing business components. — Demonstrated: `SupervisionApiClient` + injectable `AuthProvider` (in-memory Bearer; no browser storage).
- [x] Produce static build artifacts that can be served by the existing worker or deployment path without requiring a separate frontend server in production. — Demonstrated: build output under `src/silverman_blog_linkedin/static/linkedin-variant-supervision-console/`; Docker still one worker process (`npm ci && npm run build` before image build).
- [x] Avoid introducing a backend-for-frontend, database, user-management system, or public hosting change unless a separate OpenSpec change explicitly approves it. — Demonstrated: browser → worker HTTP only; no BFF/DB/user-mgmt/public hosting.
- [x] Keep list and calendar views backed by the same worker read models or a clearly shared normalized frontend model so they cannot disagree about item identity, state, schedule, or available actions. — Demonstrated: `SupervisionItem` / `SupervisionSnapshot` shared store; calendar scaffold consumes it.
- [x] Keep dependency additions small, documented, and justified by usability, maintainability, accessibility, or calendar interaction needs. — Demonstrated: production deps are `react` + `react-dom` only; see frontend README.
- [x] Include frontend validation appropriate to the chosen stack, covering build success, key component behavior, API error mapping, desktop viewport, and mobile viewport. — Demonstrated: `npm run build`, Vitest ListView + error-mapping + viewport tests; pytest console/secrets audit updated.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: console shell copy, dry-run default, enablement display-only, qualified `pending` / `cancelled` / `flow_a_complete` language.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: `ApiError` mapping for 401/422 and known US-017 codes; banners for status/actions.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: Stories 1–3 mutation SoT reused; legacy monolithic HTML removed; US-040B–US-040E / Flow B not implemented.

### US-040B — Implement Flow A LinkedIn Variant Supervision Console: List and Month Schedule Visibility

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted).

**Description**

As a content operator, I want to switch between a list view and a dark month calendar of upcoming Flow A blog posts and LinkedIn variants, so that I can inspect operational detail quickly and also understand what will be published each day from my laptop or phone.

**Acceptance criteria**

- [x] Provide two first-class views in the same console: `List` and `Month calendar`; neither view replaces, hides permanently, or weakens the other.
- [x] Preserve the list view as the detail-heavy operational view for pending variants, including campaign id, variant id, audience, `scheduled_at_utc`, publication state, draft content visibility where supported, issues, integration failures, and available actions.
- [x] Provide a clear, persistent view switcher suitable for desktop and mobile; switching views MUST NOT clear filters, selected campaign context, dry-run mode, or unsaved schedule edits without warning.
- [x] Present a month view with current month, next/previous month navigation, today marker, selected-day state, and clear empty-day states.
- [x] Show each scheduled blog post and LinkedIn variant on the correct calendar day, including title or campaign label, campaign id where available, variant id where available, audience, channel, publication state, and scheduled time.
- [x] Distinguish planned, pending, queued, published, deferred, cancelled, blocked, and failed states without implying that `pending` or `queued` content has already been published.
- [x] Make the same item recognizable across both views by preserving stable labels, ids, status colors, and detail fields.
- [x] Surface blocking issues and partial-data warnings when campaign, calendar, variant, or integration state cannot be read completely.
- [x] Provide filters or toggles for channel, campaign, publication state, blocked items, and due-soon items without hiding critical failure indicators silently.
- [x] Apply filters consistently to both list and calendar views, while making hidden critical failures discoverable through a count, warning, or reset affordance.
- [x] Display dates and times with explicit timezone handling, including the stored UTC schedule and the operator-local interpretation where useful.
- [x] Work comfortably on phone and laptop viewports: the list view SHOULD become readable stacked rows/cards on mobile, and the calendar SHOULD provide an agenda-style day expansion or equivalent mobile pattern instead of forcing horizontal table scrolling.
- [x] Use a dark visual theme with readable contrast, stable spacing, clear hierarchy, and touch targets suitable for mobile operation.
- [x] Read data through worker HTTP capabilities only; the browser MUST NOT read raw mounted files or infer state from filesystem paths.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-040C — Implement Flow A LinkedIn Variant Supervision Console: Schedule Modification From Calendar

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted).

**Description**

As a content operator, I want to modify future Flow A publication timing from the calendar without losing the existing list workflow, so that I can adjust the editorial plan where I notice conflicts or better publishing windows.

**Acceptance criteria**

- [x] Allow the operator to select a future unpublished item from the month view, mobile agenda view, or list view and open the same schedule editor.
- [x] Preserve existing list-based edit, defer, reschedule, and cancel affordances where they are already supported; calendar actions MUST reuse the same business rules and worker semantics.
- [x] Support changing the scheduled date and time for future unpublished blog and LinkedIn items only; published historical items MUST be read-only.
- [x] For LinkedIn variants, reuse or extend the existing worker supervision semantics for deferring or rescheduling pending variants instead of introducing a second mutation source of truth.
- [x] For editorial calendar items, update the canonical calendar through an explicit worker API contract with validation, idempotency, and conflict protection; the browser MUST NOT write raw calendar files directly.
- [x] Validate schedule changes against approved cadence and rescheduling rules, including past dates, invalid time formats, saturation, duplicate slots, and unsupported publication states.
- [x] Make dry-run behavior visible before any real mutation and require explicit confirmation for committed schedule changes.
- [x] After a successful change, refresh the calendar and show the previous schedule, new schedule, affected item, and whether related LinkedIn variants were changed or left as separate overrides.
- [x] After a successful change, refresh the list view with the same updated schedule and state so both views remain consistent.
- [x] Persist a traceable audit record with actor/source, timestamp, previous value, new value, reason when supplied, idempotency key, and worker result.
- [x] Do not call the LinkedIn publication API or publish blog content as part of a schedule edit.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-040D — Implement Flow A LinkedIn Variant Supervision Console: Public URL and Google Auth Readiness

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted).

**Description**

As a system owner, I want the Flow A supervision console architecture to be ready for a future public URL protected by Google authentication, so that later security work can add login without rewriting the calendar experience.

**Acceptance criteria**

- [x] Keep authentication and authorization concerns behind a clear frontend API client and backend middleware boundary.
- [x] Represent anonymous, authenticated, expired-session, forbidden, and service-unavailable states in the UI, even if the current local implementation uses the existing worker auth mechanism.
- [x] Avoid hardcoding API keys, tokens, operational secrets, mount paths, or local-only assumptions in frontend source, rendered HTML, logs, or browser storage.
- [x] Use same-origin calls or an explicitly documented CORS strategy that can be safely restricted when the console is exposed publicly.
- [x] Design the API request layer so a later Google/OIDC bearer token or secure session cookie can replace the current auth header without changing calendar components.
- [x] Prevent unauthenticated or read-only sessions from executing schedule mutations.
- [x] Handle mobile session expiry gracefully by preserving visible context and guiding the operator back to authentication without losing unsaved edits.
- [x] Document that public deployment and Google authentication activation are out of scope for this BL and require a separate security change before internet exposure. — Activation home is **BL-035** (US-097–US-099).
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-040E — Implement Flow A LinkedIn Variant Supervision Console: Operational Usability and Safety

**Description**

As a content operator, I want the Flow A supervision console to make attention, risk, and next actions obvious in both list and calendar views, so that I can operate the publishing schedule confidently from anywhere.

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted). Implemented in console layer (US-040E polish demonstrated via Vitest + rebuilt static assets). Public URL hosting and Google/OIDC IdP remain not activated.

**Acceptance criteria**

- [x] Provide at-a-glance counts for upcoming, pending, due soon, deferred, blocked, failed, and recently published items. — Demonstrated: `deriveOperationalCounts` + AppShell `StatusSummary` count strip (filter-scope; recently published uses `published` / `linkedinApiPublished` only; Vitest `us040e.polish.test.tsx`).
- [x] Prioritize actionable states visually so blocked or failed items are noticeable without overwhelming normal scheduled content. — Demonstrated: List `row-risk-blocked` / `row-risk-failed`; Month compact badges (not diagnostic walls).
- [x] Use concise operator-facing labels for technical states and preserve detailed diagnostic codes in expandable details when needed. — Demonstrated: `publicationStateLabel`; ItemDetail / failure / agenda `<details>` diagnostics.
- [x] Provide clear affordances for switching view, filtering, inspecting, rescheduling, deferring, cancelling where supported, refreshing, and dry-run/commit mode. — Demonstrated: AppShell affordance groups (`affordance-nav` / filters / content); List inspect/reschedule/cancel; shell dry-run default.
- [x] Keep the list view optimized for scanning and bulk operational triage, and keep the month calendar optimized for schedule comprehension; do not force one view to carry both jobs poorly. — Demonstrated: List retains triage actions; Month keeps day placement + compact status + agenda.
- [x] Keep destructive or irreversible actions protected by confirmation and avoid placing them next to routine navigation controls. — Demonstrated: real cancel still uses `confirmRealMutation`; cancel not in `affordance-nav` with Refresh/ViewSwitcher.
- [x] Preserve keyboard accessibility for laptop use and touch accessibility for mobile use. — Demonstrated: `:focus-visible` rings; Escape closes overlays with draft warn; `--touch-min: 44px` retained; no hover-only critical actions.
- [x] Validate visual behavior with desktop and mobile screenshots or equivalent UI checks that cover dense lists, empty lists, dense months, empty months, blocked items, long titles, switching views, and schedule editing. — Demonstrated: Vitest visual matrix in `us040e.polish.test.tsx` at 1280px and 375px.
- [x] Keep the dark theme consistent across loading, empty, error, detail, confirmation, and success states. — Demonstrated: shared dark tokens for banners/panels/count strip/diagnostics; empty zero counts not treated as failures.
- [x] Do not introduce a marketing-style landing page; the first screen MUST be the usable operational calendar experience. — Demonstrated: `App`/`AppShell` first paint is operational console shell (auth banners inside shell).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: count strip, labels, banners, qualified publication language.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: actionable count chips, risk rows, expandable failure codes; mutations not shown as success on failure.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: no new mutation SoT; US-040A–D stack/views/ScheduleEditor/`canMutate` preserved; public URL/Google not activated; BL-015 left open; no Flow B.

### US-040F — Implement Flow A LinkedIn Variant Supervision Console: Modern Operational UX Redesign

**Description**

As a content operator, I want the Flow A supervision console to feel like a modern, purpose-built operational product instead of a technical status page, so that I can understand risk, review the publication plan, and take safe action from a laptop or phone with minimal cognitive load.

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted). Implemented in console layer (US-040F first-pass UX redesign demonstrated via Vitest + rebuilt static assets; OpenSpec change `redesign-flow-a-linkedin-variant-supervision-console-us-040f`). Further UX iteration continues via US-040L/M. Public URL hosting and Google/OIDC IdP remain not activated.

**UX direction**

- The console SHOULD use the available desktop width intentionally with a modern application layout, not a narrow document-like column.
- The first viewport SHOULD behave like an operations dashboard: top navigation, actionable metrics, primary view content, and a clear detail/action area.
- The UI SHOULD reduce visible explanatory prose and move technical disclaimers, endpoint names, diagnostic codes, and policy reminders into contextual help, tooltips, expandable diagnostics, or documentation links.
- The visual language SHOULD be contemporary, dark, accessible, and product-like: sans-serif typography, balanced density, clear spacing rhythm, strong hierarchy, restrained color, modern controls, and professional empty/loading/error states.
- The redesign SHOULD be mobile-first for real operation from a public URL in the future, while still taking advantage of wide laptop screens.

**Acceptance criteria**

- [x] Redesign the shell into a modern dark operational app layout that uses desktop width effectively. The page MUST NOT feel like a centered documentation page; it SHOULD provide a structured workspace with header/navigation, metric summary, primary content, and contextual detail/action area. — Demonstrated: `AppShell` app bar/session strip/filter dock + `main.console-shell` wide workspace up to 1680px.
- [x] Preserve React + TypeScript + Vite, same-origin static asset delivery, typed API client, shared normalized model, List view, Month calendar view, `ScheduleEditor`, session states, and `canMutate` gating from US-040A–US-040E. — Demonstrated: same frontend package, store/API boundaries, views, ScheduleEditor and rebuilt worker static assets.
- [x] Do not rewrite worker business logic, n8n workflows, publication guards, mutation endpoints, schedule mutation source of truth, public hosting, Google/OIDC activation, BFF/database/user-management, or Flow B as part of this UX redesign. — Demonstrated: frontend-only source changes plus static asset rebuild; no worker/n8n/API contract changes.
- [x] Replace the current text-heavy first screen with an at-a-glance command surface. Primary visible content SHOULD be actionable status, calendar/list content, and safe next actions; long explanations about endpoints, policy, and publication semantics MUST move out of the main scan path. — Demonstrated: concise shell, compact banners, shortened footer, diagnostics retained behind details.
- [x] Provide a concise top app bar suitable for future public operation: console name, current session/auth state, refresh, dry-run/commit mode, and view navigation. Session/auth controls SHOULD be visible but visually secondary to operational work. — Demonstrated: sticky `.app-bar`, `.session-strip`, view switcher, refresh and dry-run/commit mode.
- [x] Make operational metrics interactive where useful: blocked, failed, due soon, pending, upcoming, deferred, and recently published counts SHOULD support filtering or navigation to the relevant items without requiring the operator to manually configure filters. — Demonstrated: `StatusSummary` count buttons drive filters; covered by `us040f.ux-redesign.test.tsx`.
- [x] Preserve both first-class views and make their purpose immediately obvious: `List` for triage/review/action and `Calendar` for schedule comprehension. Switching views MUST preserve filters, selected context, dry-run mode, and unsaved draft protections. — Demonstrated: retained `ViewSwitcher`, `ListView`, `MonthCalendarView`, store state preservation and existing tests.
- [x] Redesign the List view for fast scanning rather than table-like technical inspection. Each item SHOULD expose title/campaign identity, channel/audience, schedule, state, risk, and primary action clearly; raw ids, source states, and diagnostic codes SHOULD be available in detail, not dominate every row. — Demonstrated: card-based `.variant-card-list`, concise row actions and detail drawer diagnostics.
- [x] On desktop, use a master-detail pattern or equivalent modern layout so selecting an item opens detail/actions in a side panel or drawer without pushing the entire list/calendar downward. — Demonstrated: `.triage-layout` + sticky `.detail-drawer` selected detail/action panel.
- [x] On mobile, avoid desktop tables and horizontal scrolling. The operator SHOULD be able to review items as cards, open detail/actions in a bottom sheet or full-screen panel, and return to the previous context without losing filters or drafts. — Demonstrated: list table hidden; card layout and drawer stack under responsive breakpoints.
- [x] Redesign the Month calendar so it communicates publication density and risk per day at a glance. Days SHOULD show compact channel/state indicators, blocked/failed emphasis, selected/today states, and overflow handling without turning cells into diagnostic walls. — Demonstrated: compact month heading, day badges, selected/today styling, blocked/failed classes retained.
- [x] On mobile calendar, provide a usable month overview plus agenda-style day detail. The selected day’s items and actions SHOULD be reachable with thumb-friendly controls. — Demonstrated: retained mobile agenda pattern and responsive calendar breakpoints.
- [x] Provide modern controls appropriate to the action: segmented control or tabs for List/Calendar, icon buttons with accessible labels for navigation/refresh where appropriate, toggles for dry-run/commit, chips for quick filters, menus for secondary actions, and confirmation dialogs/sheets for destructive actions. — Demonstrated: segmented view switcher, refresh aria label, dry-run mode toggle, metric/filter chips and confirmation flows.
- [x] Keep destructive actions visually separated from routine navigation and protected by confirmation. `Cancel` and real committed changes MUST remain impossible to trigger accidentally from the main toolbar. — Demonstrated: cancel remains row/detail destructive action with confirmation; not in app bar.
- [x] Keep blocked/failed states highly noticeable without making routine scheduled content look alarming. Visual priority SHOULD combine color, iconography or shape, label, and placement rather than relying on color alone. — Demonstrated: card borders, tinted backgrounds, status pills and calendar badges.
- [x] Use concise operator-facing language in primary chrome. Technical language such as endpoint paths, worker codes, `flow_a_complete`, raw mount/path wording, and source-state diagnostics MUST be hidden by default unless needed to understand a failure, debug issue, or confirm semantics. — Demonstrated: endpoint-heavy visible footer removed; codes retained in diagnostics/details.
- [x] Preserve qualified publication language: `pending`, `queued`, `cancelled`, campaign `flow_a_complete`, and blog handoff MUST NOT be presented as LinkedIn API published. — Demonstrated: existing label/count semantics and tests preserved.
- [x] Improve empty, loading, error, success, read-only, expired-session, unauthenticated, blocked, and confirmation states so they are visually consistent, short, actionable, and understandable on desktop and mobile. — Demonstrated: consolidated dark tokens/banners/panels; prior US-040D/E tests still pass.
- [x] Meet practical accessibility expectations for an operational web app: keyboard navigation, visible focus, semantic controls, non-hover-only actions, readable contrast, mobile touch targets, and text that does not overflow or overlap at tested viewport widths. — Demonstrated: focus styles, semantic buttons/regions, 44px touch minimum and responsive tests.
- [ ] Validate the redesign visually with desktop and mobile screenshots or equivalent browser-driven evidence, not only component assertions. Required evidence MUST cover: first screen, dense list, empty list, dense month, empty month, selected day agenda, item detail, schedule editor, destructive confirmation, blocked/failed states, long titles, read-only/session-expired state, and view switching. — Partially demonstrated: inherited US-040E viewport matrix plus new `us040f.ux-redesign.test.tsx`; browser screenshots / browser-driven capture could not be run because no in-app browser, Playwright, Puppeteer, Chromium, or Chrome CLI is available in this environment.
- [x] Include a before/after UX review note or evidence summary that explicitly explains how the redesign reduces cognitive load, improves scanability, improves mobile operation, and uses the modern frontend stack more effectively. — Demonstrated: CURRENT-STATE US-040F summary plus this checklist evidence.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: app-like shell, metric-driven focus, cards, calendar and detail drawer.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: blocked/failed visual classes, banners and expandable diagnostics retained.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: no new mutation SoT; US-040A–E contracts preserved; no public URL/Google activation; no Flow B.

### US-040G — Implement Flow A LinkedIn Variant Supervision Console: Calendar-First Week and Month (Remove List)

**Description**

As a content operator, I want the supervision console to open on a clear **week** calendar with **month** as a secondary view and **no list**, so that I immediately understand what publishes when without learning a second triage surface that often looks empty or unexplained.

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted). Implemented and deployed (US-040G calendar-first Week + Month; List removed; empty-grid follow-up redeployed; Vitest ~1280/~375 + live assets historically `index-SFvEuRPX.js` / `index-DTJ5Tm4v.css` on `192.168.0.194:8010`; superseded assets later by H–K deploys). Operator accepted 2026-07-19 (walkthrough gate closed by operator). Interim event panel superseded by US-040H EventModal. Filters dock removal remains US-040L.

**UX intent (normative)**

- The first paint MUST feel like a **calendar product**, not a status page and not an empty data table.
- Week is the **default home**: the operator should grasp “this week’s plan” in under three seconds.
- Month is for **density and horizon**, not for dumping full diagnostics into cells.
- Removing the list MUST NOT remove capability — every previous list action MUST remain reachable from the event modal (US-040H) or equivalent calendar entry points.
- Empty weeks/months MUST explain themselves (“No publications this week/month”) with a calm empty cue **while keeping the Week day columns / Month day grid visible** (Outlook-like blank days) — never a blank white/void panel or a gridless substitute panel that looks broken.
- View switching MUST be obvious: segmented control or equivalent with labels `Week` / `Month`, Week selected by default on first load and after hard refresh unless a deep-link says otherwise.

**Visual DoD / Story acceptance gate**

Required scenes (desktop + mobile): Week first paint; empty week (**day columns still visible** with empty cue); dense week; Month switch; empty month (**day grid still visible** with empty cue); dense month; Today/This-week control; proof that List chrome is gone.
**MUST NOT** mark Story accepted without operator walkthrough confirming the console feels like a modern calendar product (shared DoD above).

**Acceptance criteria**

- [x] Remove the List view from the operator-facing console chrome (no List tab, no list-first landing, no empty list as the default workspace). — Demonstrated: ViewSwitcher is Week|Month only; Vitest asserts List chrome absent.
- [x] Provide **Week** as the default first-class view and **Month** as the secondary first-class view; switching MUST preserve filters, dry-run/commit mode, and unsaved modal drafts with warning. — Demonstrated via Vitest (filters survive Week↔Month; draft-warn path preserved in store).
- [x] Week view MUST show a readable local-week grid or column layout with day headers, today emphasis, and events as scannable chips/cards (title or campaign label, channel, local time, state) — not raw ids as the primary label. — Demonstrated: day-column Week (not hour grid); local time on chips; local-day placement delivered in US-040I (console-layer).
- [x] Month view MUST remain density-oriented: compact event indicators per day, overflow handling, today/selected styling, without turning cells into diagnostic forms. — Demonstrated: agenda dump removed as primary surface; light day focus + event chips.
- [x] Navigation: previous/next week, previous/next month, and a one-click “Today / This week” affordance MUST be visible and thumb-friendly on mobile. — Demonstrated via Vitest + CSS touch targets.
- [x] When a week or month has zero items after filters, show a deliberate empty state with short copy and a path to clear filters if filters hid everything — never an unexplained blank content area. — Demonstrated via Vitest: empty cue + persistent `week-columns` / `calendar-grid` (Outlook-like); filter-zero clear path; operator-accepted 2026-07-19.
- [x] Metric chips (if retained) MUST navigate/focus within Week/Month (e.g. jump to next blocked event week), not reopen a list. — Demonstrated: `navigateMetricFocus` stays on calendar; Vitest asserts no List.
- [x] Preserve React + TypeScript + Vite, same-origin static delivery, typed API client, shared normalized model, ScheduleEditor mutation SoT, session/`canMutate`, and worker HTTP-only access. — Demonstrated: stack unchanged; ScheduleEditor + interim path; session suites pass.
- [x] Do not activate public URL hosting, Google/OIDC, BFF/DB/user-management, LinkedIn API publish, or Flow B. — Demonstrated: out of scope; no activation.
- [x] Capture Visual DoD evidence — operator-accepted 2026-07-19 (formal screenshot pack waived/closed by operator; Vitest viewport evidence retained).
- [x] Operator walkthrough completed — operator-accepted 2026-07-19 (gate closed by operator).
- [x] The outcome is visible and understandable to the intended user. — Operator-accepted 2026-07-19.
- [x] Failures or blocked states are clearly communicated without restoring a list as the primary recovery UI. — Demonstrated: calendar empty/filter states + interim detail; metrics stay on Week/Month.
- [x] Existing completed work is not duplicated or unintentionally changed beyond the deliberate removal of list-first UX (US-017 mutation contracts reused). — Demonstrated: no new mutation SoT; H/I/J/K products not shipped.

### US-040H — Implement Flow A LinkedIn Variant Supervision Console: Event Modal and Toast Feedback

**Description**

As a content operator, I want to click a **specific event** and work inside a focused **modal**, with success/info feedback as brief **toasts**, so that I never face a confusing split of “day dump below + detail above” or large green banners that steal the calendar.

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted). Implemented and deployed to `192.168.0.194:8010` (OpenSpec change `redesign-flow-a-linkedin-variant-supervision-console-us-040h`; Vitest + rebuilt static assets; live `index-P0TKf1cr.js` / `index-BGvbD0Jm.css`; git `3aa9394`). Operator accepted 2026-07-19.

**UX intent (normative)**

- **Primary interaction:** click the **event**, not the day.
- Clicking a day MUST NOT open a full multi-event diagnostic agenda that competes with item detail. Days MAY show a light hover/focus affordance only; event chips remain the actionable targets.
- The modal is the **single focus surface** for view + edit + reschedule + cancel (where allowed): identity, local schedule, state, risk, draft/content when applicable, and safe actions.
- Success, dry-run results, and non-blocking info MUST appear as **toasts** (top-right or equivalent), auto-dismiss after a few seconds, stack sensibly, and never permanently push the calendar down.
- Persistent full-width green “everything is fine” banners MUST be removed from the primary scan path.
- Destructive confirmations remain modal/dialog — not toast-only.
- Escape / backdrop click / close control MUST dismiss the modal with draft-loss warning when unsaved edits exist.
- Mobile: modal SHOULD be a full-screen sheet or near-full sheet with large touch targets; desktop: centered or anchored modal with clear hierarchy (title → state → schedule → actions).

**Visual DoD / Story acceptance gate**

Required scenes (desktop + mobile): event open; modal hierarchy; edit/reschedule in modal; toast success + auto-dismiss; toast stack; cancel confirmation; mobile sheet; proof of no day-agenda dump; proof of no persistent green success banner on happy path.
**MUST NOT** mark Story accepted without operator walkthrough confirming modal + toast interaction feels focused and modern (shared DoD above).

**Acceptance criteria**

- [x] Clicking an event opens an event modal with view and edit affordances appropriate to state; clicking empty day space MUST NOT open the multi-item agenda dump pattern.
- [x] The modal MUST present operator-facing fields first (title/campaign, channel/audience, local datetime, publication state, risk) and bury raw ids, endpoint names, and worker codes in expandable diagnostics.
- [x] Edit content, reschedule, defer, and cancel (where supported) MUST be reachable from the modal without returning to a list.
- [x] Replace persistent success/enablement/status green banners with ephemeral toasts for non-blocking feedback; toasts MUST auto-dismiss (target ~4–6s) and be dismissible manually.
- [x] LinkedIn publish-guard / session context MAY remain as a compact chip or quiet status in the app bar — not a full-width green banner.
- [x] Dry-run vs real commit MUST remain visually obvious inside the modal and in toast copy after actions.
- [x] Keep destructive cancel behind explicit confirmation separate from toast success feedback.
- [x] Preserve keyboard access: focus trap in modal, Escape closes (with draft warn), visible focus rings, no hover-only critical actions.
- [x] Capture Visual DoD evidence — operator-accepted 2026-07-19 (formal screenshot pack waived/closed by operator; Vitest viewport evidence retained).
- [x] Operator walkthrough completed — operator-accepted 2026-07-19 (gate closed by operator).
- [x] The outcome is visible and understandable to the intended user. — Operator-accepted 2026-07-19.
- [x] Failures or blocked states are clearly communicated (error toasts or in-modal errors; not silent failure).
- [x] Existing completed work is not duplicated or unintentionally changed (reuse ScheduleEditor / US-017 semantics inside the modal shell).

### US-040I — Implement Flow A LinkedIn Variant Supervision Console: Operator-Local Time Experience

**Description**

As a content operator, I want the week/month grids, event times, and reschedule controls to work in **my local timezone**, so that I do not have to translate UTC or “another part of the world’s” calendar days while planning posts.

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted). Implemented and deployed to `192.168.0.194:8010` (OpenSpec change `redesign-flow-a-linkedin-variant-supervision-console-us-040i` archived; Vitest with `TZ=America/Chicago` + ~1280/~375; live `index-DV0R4K8U.js` / `index-BGvbD0Jm.css`; git `a1bd3cd`). Operator accepted 2026-07-19.

**UX intent (normative)**

- The operator’s mental model is **local wall time** and **local calendar days**.
- UTC MAY remain the storage and wire format, but MUST NOT be the primary visible clock for routine work.
- Week and Month day columns/cells MUST bucket events by **local calendar date**, not UTC date (avoid “event appears on the wrong day”).
- Reschedule pickers MUST default to and display local time; labels SHOULD show the timezone abbreviation (e.g. `CST`) so the operator knows which clock is in force.
- “Must be in the future” validation MUST be explained in local terms (“must be after now in your local time”) while the worker continues to enforce absolute-time safety.
- Moving an event earlier than its previous schedule MUST be allowed when the new local time is still after now (UI MUST NOT falsely imply “only later than the old schedule”).

**Visual DoD / Story acceptance gate**

Required scenes (desktop + mobile): local times on Week/Month/modal with timezone cue; near-midnight day placement; reschedule earlier-but-still-future; proof that routine UI does not force UTC thinking.
**MUST NOT** mark Story accepted without operator walkthrough confirming local-time UX feels coherent in the operator’s timezone (shared DoD above).

**Acceptance criteria**

- [x] All primary schedule displays in Week, Month, and event modal use operator-local date/time with visible timezone cue. — Demonstrated via Vitest DOM (Week/Month/EventModal local formatting + timezone cue; not Visual DoD).
- [x] Week/Month placement uses local-day bucketing; document any remaining UTC-only diagnostics as secondary. — Demonstrated: near-midnight fixture places on local day; UTC day only under EventModal diagnostics.
- [x] Schedule editor datetime controls are local-first; conversion to `*_utc` fields happens at the API boundary. — Demonstrated: picker round-trip Vitest (`new_scheduled_at_utc`).
- [x] Validation copy and client-side guards match “strictly after now” in absolute time, presented as local; earlier-than-previous-schedule moves are allowed when still future. — Demonstrated via Vitest.
- [x] Empty/error states never instruct the operator to “think in UTC” for routine edits. — Demonstrated: ScheduleEditor help + error map assertions.
- [x] Capture Visual DoD evidence — operator-accepted 2026-07-19 (formal screenshot pack waived/closed by operator; Vitest viewport evidence retained).
- [x] Operator walkthrough completed — operator-accepted 2026-07-19 (gate closed by operator).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated at console-layer via Vitest; operator confirmation still gated.
- [x] Failures or blocked states are clearly communicated (`*_time_invalid` mapped to plain language). — Demonstrated: error map remapped to local-language copy.
- [x] Existing completed work is not duplicated or unintentionally changed (worker UTC contracts preserved unless a paired OpenSpec change extends them). — Demonstrated: prior Week/Month/EventModal/ScheduleEditor/session suites still pass; `*_utc` wire fields unchanged.

### US-040J — Implement Flow A LinkedIn Variant Supervision Console: Cancelled Event Handling

**Description**

As a content operator, I want cancelled calendar events to be visually honest and actionable (or clearly non-actionable), so that when I see a cancelled item on today/this week I understand **why** and what I can do next — including reopen/reschedule when product allows — instead of a mute grey chip with no path.

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted). Implemented and deployed to `192.168.0.194:8010` (OpenSpec change `redesign-flow-a-linkedin-variant-supervision-console-us-040j` archived; Vitest ~1280/~375 + pytest + static rebuild; live `index-BJwARkPN.js` / `index-BLiwrDxd.css`; git `ec2d000`; OpenAPI `/reopen-linkedin-variant`). Operator accepted 2026-07-19.

**UX intent (normative)**

- Cancelled events MUST remain visible on Week/Month with a distinct but calm treatment (not alarming like failed/blocked).
- Opening a cancelled event modal MUST answer three questions in plain language: **What is this?** **Why is it cancelled?** **What can I do now?**
- If reopen is not yet available mid-implementation, the modal MUST say so explicitly and avoid fake Edit controls.
- When reopen/reschedule is implemented, the happy path MUST feel like restoring a planned publication: confirm → choose new local time (respecting future + density rules) → toast success → event returns to an editable pending/planned state on the calendar.
- Never imply cancelled ≡ LinkedIn API published or unpublished confusion; keep qualified language.

**Visual DoD / Story acceptance gate**

Required scenes (desktop + mobile): cancelled chip on Week/Month; cancelled modal answering what/why/what next; reopen/reschedule happy path (or explicit interim read-only copy); failure toast; mobile cancelled modal.
**MUST NOT** mark Story accepted without operator walkthrough confirming cancelled items are understandable and the approved next action is obvious (shared DoD above).

**Acceptance criteria**

- [x] Cancelled events are visible on Week/Month with clear cancelled styling and label. — Demonstrated: calm cancelled chip classes on Week/Month; Vitest ~1280/~375.
- [x] Event modal for cancelled items explains cancellation (reason/source/timestamp when available) in operator language; raw codes only in diagnostics. — Demonstrated: cancelled EventModal what/why/what-next; diagnostics hold machine fields.
- [x] Define and implement an approved **reopen or reschedule-from-cancelled** path via worker HTTP (new or extended contract under OpenSpec) OR, if temporarily deferred inside the same change, ship an explicit read-only cancelled modal — do not leave “mystery cancelled” UX. Prefer shipping the reopen/reschedule path as the business outcome of this story. — Demonstrated: `POST /reopen-linkedin-variant` + console reopen panel (reopen shipped; read-only escape hatch unused).
- [x] Reopened items MUST reappear as editable supervision targets (pending/planned as applicable) and respect dry-run/confirm, local time, and density limits (US-040I/K). — Demonstrated: real reopen → `pending` + future schedule + dry-run/confirm + local ScheduleEditor fields; US-040K density enforced on reopen in a separate change (not Story accepted).
- [x] Cancel from an active event remains destructive, confirmed, and irreversible except through the new reopen path. — Demonstrated: cancel confirmation retained; defer refused on cancelled; reopen is the restore path.
- [x] Capture Visual DoD evidence — operator-accepted 2026-07-19 (formal screenshot pack waived/closed by operator; Vitest viewport evidence retained).
- [x] Operator walkthrough completed — operator-accepted 2026-07-19 (gate closed by operator).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated at console-layer via Vitest; operator confirmation still gated.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: `linkedin_reopen_not_allowed` and time-invalid family mapped to failure toasts.
- [x] Existing completed work is not duplicated or unintentionally changed (no silent bypass of publication guards; no n8n Execute Command). — Demonstrated: prior Week/Month/EventModal/ScheduleEditor/session suites still pass; no LinkedIn API publish from reopen; ADR-0001 preserved.
### US-040K — Implement Flow A LinkedIn Variant Supervision Console: Max Two Publications Per Local Day

**Description**

As a content operator, I want the console and schedule rules to **cap publications at two per local calendar day**, so that I cannot accidentally look like a spammer by stacking three or more posts on the same day.

**Status:** **Story accepted** (operator-accepted 2026-07-19). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted). Implemented and deployed to `192.168.0.194:8010` (OpenSpec change `redesign-flow-a-linkedin-variant-supervision-console-us-040k` archived; pytest + Vitest ~1280/~375 + production static rebuild; live `index-CoeIIs9v.js` / `index-CfjReggH.css`; git `0d90b3d`; `BUILD_REVISION=0d90b3daacee…`). Operator accepted 2026-07-19. Interim product rule for BL-015; BL-021 MAY later supersede with richer cadence windows.

**UX intent (normative)**

- Density is a **first-class UX concern**: days at/over the limit MUST be visually readable on Week and Month (e.g. subtle full/warn treatment) without alarm fatigue.
- When rescheduling would create a **third** publication on a local day, the modal MUST block or require an explicit resolution path **before** commit — with plain language (“This day already has 2 publications”).
- Counting rules MUST be operator-obvious: which channels/states count (at minimum LinkedIn variants that are still part of the live plan — pending/queued/deferred/planned as defined in the OpenSpec change; cancelled and published-historical handling MUST be specified explicitly so counts do not surprise the operator).
- Prefer prevention in the picker (disable or warn on saturated days) over cryptic worker codes after submit.
- Toast/modal errors for saturation MUST be human, not only `*_saturation` codes.

**Visual DoD / Story acceptance gate**

Required scenes (desktop + mobile): local day at 2 publications (full cue); attempt to place a 3rd (plain-language block); Month density cue; existing 3+ day still visible with fix path; local-midnight boundary.
**MUST NOT** mark Story accepted without operator walkthrough confirming the density rule is obvious and prevents a spammy plan (shared DoD above).

**Acceptance criteria**

- [x] Enforce a maximum of **2** publications per **operator-local** calendar day for items in scope of the supervision plan (exact inclusion set defined in the OpenSpec change; default intent: live planned LinkedIn — and blog if shown — excluding cancelled unless reopen restores them). — Demonstrated: shared `evaluate_local_day_density`; codes `linkedin_supervision_local_day_density` / `calendar_schedule_local_day_density`; wired into defer/reopen/blog schedule-update; pytest coverage.
- [x] Week/Month MUST surface day density so a day with 2 items looks “full” and a conflict attempt is understandable before commit. — Demonstrated: Vitest full cue at 2; over-capacity at 3+ still visible.
- [x] Reschedule/defer/reopen flows MUST validate the cap client-side and server-side; exceeding 2 MUST fail closed with actionable messaging. — Demonstrated: ScheduleEditor/reopen prevention + worker fail-closed; plain-language “This day already has 2 publications.”
- [x] Existing days that already have 3+ items MUST remain visible (do not hide history) and SHOULD offer a clear path to fix density by moving events (modal actions), not silent data loss. — Demonstrated: over cue + EventModal move path; grandfather reduce pytest.
- [x] Interim duplicate-slot / 72h sibling rules MAY remain until BL-021 supersedes; this story’s **2/local-day** cap is additive and MUST be documented as interim product policy. — Demonstrated: additive coexistence; documented vs BL-021.
- [x] Do not call LinkedIn API publish as part of density enforcement. — Demonstrated: density path reads metadata/calendar only; pytest asserts no LinkedIn HTTP client.
- [x] Capture Visual DoD evidence — operator-accepted 2026-07-19 (formal screenshot pack waived/closed by operator; Vitest viewport evidence retained).
- [x] Operator walkthrough completed — operator-accepted 2026-07-19 (gate closed by operator).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated at console-layer via Vitest; operator confirmation still gated.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: density + timezone codes mapped to plain language.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: prior Week/Month/EventModal/ScheduleEditor/session/local-time/reopen suites still pass; G–J Story accepted not closed; BL-015 left open.

### US-040L — Implement Flow A LinkedIn Variant Supervision Console: Search/Filters Header Modal

**Description**

As a content operator, I want a **Search / Filters** control in the console header that opens a modal with the current filter controls, so that Week/Month stay calendar-first without a permanent FOCUS/Filters strip that duplicates the metric chips above.

**Status:** **Story accepted** (operator-accepted 2026-07-19). OpenSpec change archived: `redesign-flow-a-linkedin-variant-supervision-console-us-040l` (implement `bd98995` / archive `143a40b`; modal-width polish `8f82089`). Deployed `192.168.0.194:8010` — live `index-DfOv3r_J.js` / `index-IGjH0V3D.css`; `BUILD_REVISION=8f820894dfad…`. Operator confirmed filters-in-modal UX after wider-modal polish. **BL-015 closed 2026-07-19** (all US-038–US-040M Story accepted).

**UX intent (normative)**

- Remove the always-visible **FOCUS / Filters** dock from the primary chrome.
- Add a clear header control (label **Search** or **Filters** — prefer **Filters** if the modal is the full filter set; **Search** only if campaign/label search is the primary affordance with filters secondary).
- On click, open a modal containing the **current** filter controls unchanged in capability: Channel, Campaign / label, Blocked only, Due soon (48h), Publication state checkboxes, Reset.
- When filters are active, the header control MUST show a calm active cue (badge/count or equivalent) so operators know the calendar is filtered.
- Metric chips MAY remain one-click focus shortcuts that write the same filter state; they MUST NOT require the modal to apply a focus, but opening the modal SHOULD reflect the resulting filter state.
- Preserve Week/Month empty-state **Clear filters** paths.
- Preserve session/`canMutate`, dry-run/confirm, EventModal, local-time, density cues (US-040K), cancelled reopen (US-040J), ADR-0001, `*_utc` wire fields.
- Do not restore List as primary chrome.

**Visual DoD / Story acceptance gate**

Required scenes (desktop + mobile): header Filters/Search control visible; modal opens with full filter set; active-filter badge when filtered; Week/Month uncluttered without permanent dock; metric chip focus still works; Reset/clear paths remain obvious.
**MUST NOT** mark Story accepted without operator walkthrough confirming the calendar feels cleaner and filters remain discoverable (shared DoD above).

**Acceptance criteria**

- [x] Remove the always-visible FOCUS/Filters dock from the primary console chrome so Week/Month are not permanently preceded by a full filter strip. — Demonstrated: Vitest asserts `.filter-dock` / `affordance-filters` absent; Week default without permanent strip (~1280/~375).
- [x] Provide a header **Search** or **Filters** button that opens a modal containing the existing filter controls (Channel, Campaign/label, Blocked only, Due soon, publication states, Reset) without reducing filter capability. — Demonstrated: `header-filters-btn` → `filters-modal` with full control set including `filter-state-completed`.
- [x] When any non-default filter is active, the header control MUST surface a calm active cue (badge/count or equivalent). — Demonstrated: `filters-active-badge` + `countActiveFilters`; clears on Reset / Clear filters.
- [x] Metric chips remain usable one-click focus shortcuts on the same filter state; the modal MUST show the resulting filters when opened after a chip focus. — Demonstrated: chip applies without modal; modal reflects `filter-blocked` when opened.
- [x] Week/Month empty states that offer Clear filters MUST continue to work. — Demonstrated: empty Clear filters resets shared state and clears badge without requiring modal.
- [x] Preserve Week default + Month secondary, EventModal + toasts, local-time, cancelled reopen, density cues, session/`canMutate`, dry-run/confirm, worker HTTP-only (ADR-0001), `*_utc` wire fields. — Demonstrated: prior suites still pass (103 Vitest); no worker contract changes.
- [x] Do not restore List as primary operator chrome; do not activate public URL / Google OIDC / BFF / user-management; do not call LinkedIn API publish from the console. — Demonstrated: no List chrome; filters UX uses existing worker HTTP only.
- [x] Capture Visual DoD evidence (desktop + mobile) for the scenes listed above; Vitest alone is insufficient for Story accepted. — Operator-accepted 2026-07-19 on deployed console (wider modal polish confirmed).
- [x] Operator walkthrough completed on deployed or agreed preview; operator confirms filters-in-modal UX meets intent before Story accepted. — Operator-accepted 2026-07-19 (“mucho mejor” after width polish).
- [x] The outcome is visible and understandable to the intended user. — Operator-confirmed on deployed console.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: hidden-critical banner remains inside Filters modal; header active cue when filtered.
- [x] Existing completed work is not duplicated or unintentionally changed (US-040G–K/M Story accepted not unset as a side effect). — Demonstrated: prior Story accepted left in place; US-040M mapping untouched; BL-015 closed after full US-038–US-040M set.

### US-040M — Show Completed Blogs as Published on Blog in Schedule Visibility

**Status:** **Story accepted** (operator-accepted 2026-07-19). OpenSpec change archived: `show-completed-blog-as-published-on-console-us-040m` (`2d46649`; deployed `192.168.0.194:8010`, assets `index-DXmpFC-X.js` / `index-CfjReggH.css`). Operator confirmed on deployed console (incognito hard-refresh after stale-bundle cache). **BL-015 closed 2026-07-19** (US-038–US-040M Story accepted). **Successor control-center work is BL-032 (US-083–US-086), not a reopen of BL-015.**

**Description**

As a content operator, I want completed Flow A blog calendar items to show as **Published on blog** (not Planned), so that the calendar matches reality when posts are already live on silverman.pro without implying LinkedIn API publication.

**Visual DoD / Story acceptance gate**

Required scenes (desktop + mobile): Week/Month show completed blogs with “Published on blog” (or equivalent); LinkedIn published still shows API-evidence label; completed blogs filterable; completed blogs not schedule-editable; no false LinkedIn API published cue on blog channel.
Operator walkthrough gate closed 2026-07-19 (incognito confirmation on deployed worker).

**Acceptance criteria**

- [x] `GET /flow-a/schedule-visibility` maps editorial-calendar blog `status: completed` to display `publication_state: completed` (not `planned`). — Demonstrated: July 2026 six blogs `publication_state: completed` on live worker.
- [x] Blog-channel items keep `linkedin_api_published: false`; console label is distinct from LinkedIn “Published (API evidence)” (e.g. “Published on blog”). — Demonstrated: API + operator console (incognito).
- [x] Remove the legacy title suffix `(blog handoff completed — not LinkedIn API published)` once the display state/label carries that meaning. — Demonstrated: titles clean on schedule-visibility.
- [x] Publication-state filters include the completed / published-on-blog state; completed blogs remain schedule-read-only. — Demonstrated: console filters + non-editable completed blogs.
- [x] Upcoming/Pending-style metric helpers MUST NOT treat blog `completed` as unfinished upcoming work. — Demonstrated: Vitest + console behavior.
- [x] No calendar DB status mutation required for items already `completed`; no Flow B; no US-040L in this story. — Demonstrated: display-only mapping; US-040L/Flow B untouched.
- [x] Capture Visual DoD evidence (desktop + mobile); Vitest alone is insufficient for Story accepted. — Operator confirmed on deployed console (incognito); formal screenshot pack waived by operator acceptance.
- [x] Operator walkthrough completed on deployed or agreed preview before Story accepted. — Operator-accepted 2026-07-19.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: Week chips show Published on blog after fresh assets.
- [x] Failures or blocked states are clearly communicated. — Preserved prior console failure/session patterns.
- [x] Existing completed work is not duplicated or unintentionally changed (US-040G–L Story accepted not closed as a side effect; BL-015 remains open). — US-040L later Story accepted 2026-07-19; BL-015 closed with full US-038–US-040M set.

## BL-032 — Turn the LinkedIn Console Into an Operator Control Center

**Priority:** P2

**Business context:** BL-015 closed as a pre-send supervision console. The operator needs a **control center**: after LinkedIn variants are created and scheduled, they must see honest status and actively postpone, reschedule, cancel, or publish immediately — without SSH, deploy scripts, or spectator-only UX. Prefer existing worker publication capabilities; do not invent a second publication pipeline.

**Apply order:** US-083 → US-084 → US-085 → US-086.

### US-083 — Show Honest LinkedIn Publication Status and Available Actions

**Status:** Implemented and deployed 2026-07-20 on `192.168.0.194:8010` (OpenSpec archive `2026-07-20-show-honest-linkedin-publication-status-and-actions-us-083`; git `801f1cb`; live assets `index-C4S9vr3i.js` / `index-BEnefPLS.css`; deploy verify OVERALL PASS). Vitest `us083.honest-status-actions.test.tsx`. **Story accepted** (operator-accepted 2026-07-20). **BL-032 closed 2026-07-20** (US-083–US-086 Story accepted).

**Description**

As a content operator, I want each LinkedIn variant on the console to show plain-language status and which actions I can take right now, so that I am commanding publication — not guessing what `pending` / `queued` mean or whether something already went live.

**Acceptance criteria**

- [x] For LinkedIn variants, the console distinguishes at least: scheduled (not yet authorized to send), waiting to send (authorized but not yet on LinkedIn), live on LinkedIn, failed, and cancelled — in operator language (technical `publish_state` MAY remain secondary).
- [x] The console makes clear that waiting-to-send / `queued` is **not** LinkedIn API published.
- [x] For each opened LinkedIn item, show which control actions are available now vs unavailable (and why, in plain language when blocked).
- [x] Preview/dry-run vs real change is unmistakable before and after an action (operator never believes a schedule or publish happened when only a preview ran).
- [x] Blog published-on-site remains visually distinct from LinkedIn live.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (BL-015 Story accepted remains; this story extends product intent toward control-center, not spectator mode).

### US-084 — Postpone and Reschedule LinkedIn Variants From the Console

**Status:** Implemented and deployed 2026-07-20 on `192.168.0.194:8010` (OpenSpec archive `2026-07-20-postpone-and-reschedule-linkedin-variants-from-console-us-084`; git `8184d2d`; live assets `index-DzxHvZB-.js` / `index-BEnefPLS.css`; deploy verify OVERALL PASS). Vitest `us084.postpone-reschedule.test.tsx`. **Story accepted** (operator-accepted 2026-07-20). **BL-032 closed 2026-07-20** (US-083–US-086 Story accepted).

**Description**

As a content operator, I want to postpone or reschedule a LinkedIn variant from the console to a new local time I choose, so that I control when it is eligible to go out without fighting the UI or leaving the calendar lying about the new time.

**Acceptance criteria**

- [x] From the console, postpone/reschedule a LinkedIn variant that is not yet live on LinkedIn to a new future local time the operator chooses.
- [x] After a real reschedule, the console calendar and the variant’s authoritative schedule agree on the new time (no stale “old slot” as the operator truth).
- [x] Reschedule is a deliberate control action with clear real vs preview behavior — not an accidental-looking single lever that the operator must misuse to get any control.
- [x] Density / cadence / other product rules that refuse a new time are explained in plain language with a usable next step.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-085 — Cancel LinkedIn Variants That Are Not Yet Live

**Status:** Implemented and deployed 2026-07-20 on `192.168.0.194:8010` (OpenSpec archive `2026-07-20-cancel-linkedin-variants-not-yet-live-from-console-us-085`; live with rebuild git `7b4561b`; assets `index-DjTtqvO6.js` / `index-BEnefPLS.css`; deploy verify OVERALL PASS). Vitest `us085.cancel-not-yet-live.test.tsx`. **Story accepted** (operator-accepted 2026-07-20). **BL-032 closed 2026-07-20** (US-083–US-086 Story accepted).

**Description**

As a content operator, I want to cancel a LinkedIn variant from the console while it is still not live on LinkedIn — including after it has been authorized to send — so that I can stop a post without leaving the control center.

**Acceptance criteria**

- [x] From the console, cancel a LinkedIn variant that is scheduled but not yet live on LinkedIn.
- [x] From the console, cancel a LinkedIn variant that is authorized/waiting to send (`queued`) but not yet live on LinkedIn.
- [x] Real cancel requires explicit confirmation; preview/dry-run cannot be mistaken for a completed cancel.
- [x] After real cancel, status shows cancelled and publish actions for that variant are no longer offered (reopen remains the approved restore path where product already allows it).
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-086 — Publish a LinkedIn Variant Immediately From the Console

**Status:** Implemented and deployed 2026-07-20 on `192.168.0.194:8010` (OpenSpec archive `2026-07-20-publish-linkedin-variant-immediately-from-console-us-086`; git `7b4561b`; live assets `index-DjTtqvO6.js` / `index-BEnefPLS.css`; deploy verify OVERALL PASS). Vitest `us086.publish-now.test.tsx`. **Story accepted** (operator-accepted 2026-07-20). **BL-032 closed 2026-07-20** (US-083–US-086 Story accepted). AC checkboxes closed by operator acceptance 2026-07-20.

**Description**

As a content operator, I want to publish a chosen LinkedIn variant immediately from the console when I decide it should go out now, so that “sí o sí” is an operator action — not a hope that a hidden delay or remote script will eventually send it.

**Acceptance criteria**

- [x] From the console, for an eligible LinkedIn variant, the operator can run **publish now** (send to LinkedIn API on this action, not merely re-label status).
- [x] Real publish now requires explicit confirmation and MUST respect LinkedIn publication enablement (fail closed when disabled) and existing duplicate-publication / once-only safeguards.
- [x] On success, the console shows live-on-LinkedIn status with traceable publication identity (e.g. URN) suitable for operator verification.
- [x] On block or failure, the console shows a plain-language reason (not enabled, cadence, sequence, content/platform failure, etc.) and does not claim published.
- [x] Publish now is available without requiring SSH or deploy-script operation for the routine happy path.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (does not reopen BL-015 scope as “supervision only”; does not bypass ADR-0001 or secret-safety rules).

## BL-016 — Define Simplified Flow B

**Priority:** P4

**Business context:** Lock the simplified Flow B process: AI topic discovery → AI blog draft → one human blog-approval gate → then Flow A. Career north star: authority for senior leadership / architecture / transformation / AI roles (≥ ~USD 7,000). Operator surface: **Silverman Authority Manager**. Planning notes: [planning-notes-flow-b-simplification.md](planning-notes-flow-b-simplification.md).

**Status note:** P4 stories **US-074–US-082**. IDs renumbered 2026-07-19 to match apply order. Apply order: **US-074 → US-075 → US-076 → US-077 → US-078 → US-079 → US-080 → US-081 → US-082**. First OpenSpec change (done): US-074 + US-075 (docs/policy). US-076–US-082 **Story accepted** 2026-07-20; BL-017 / BL-018 / BL-019 closed 2026-07-20.

### US-074 — Define Simplified Flow B Process and Approval Boundary

**Status:** **Story accepted** 2026-07-19 (docs OpenSpec `define-simplified-flow-b-us-074-075`; operator verify + US AC contrast). Policy: [flow-b-simplified-policy.md](../operations/flow-b-simplified-policy.md).

**Description**

As a content operator, I want Flow B defined as AI-generated blog content with a single blog-approval gate and Flow A reuse after approval, so that we do not build a second LinkedIn review system or a revision CMS.

**Acceptance criteria**

- [x] Document Flow B as: weekly gap / explicit trigger → AI topic discovery (DeepSeek v1) → AI blog draft in `blog-posts/pending-approval/` → operator approve/reject in **Silverman Authority Manager** → on approve, promote to `blog-posts/ready/` → same path as Flow A.
- [x] State that the **only** mandatory human gate is **blog approval** for AI-authored posts.
- [x] State that after blog approval there is **no** mandatory LinkedIn review (optional Flow A supervision only).
- [x] List P4 non-goals: revision-history CMS, structured feedback loops, thematic duplication engines, audience-balancing schedulers, BL-020 as a prerequisite, news-spreader discovery.
- [x] Encode the career/authority objective (senior leadership / Solutions Architect / digital transformation / AI; ≥ ~USD 7,000 positioning) as normative context for discovery and drafting — **authority/referent**, not news rebroadcast.
- [x] Name the operator product surface **Silverman Authority Manager** (extends existing console; approve UI is an extension, not a separate app).
- [x] Update glossary / Flow A vs Flow B policy artifacts (`GLOSSARY.md`, editorial `#flow-a-vs-flow-b`, operations policy) so they match this simplified model.
- [x] Cross-link weekly gap policy and operator-settings intent (US-075 / US-076) without implementing runtime sensor/settings in this story.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (Flow A supervision and publication guards remain as-is).

### US-075 — Define Flow B Eligibility and Calendar-Gap Trigger Policy

**Status:** **Story accepted** 2026-07-19 (docs OpenSpec `define-simplified-flow-b-us-074-075`; operator verify + US AC contrast). Policy: [flow-b-simplified-policy.md](../operations/flow-b-simplified-policy.md).

**Description**

As a content operator, I want publication eligibility and the calendar gap-trigger policy written down, so that unapproved drafts never publish and empty upcoming LinkedIn days correctly request new blog drafts.

**Acceptance criteria**

- [x] Define eligibility: unapproved drafts in `blog-posts/pending-approval/` MUST NOT publish blog or LinkedIn; Flow A MUST NOT consume that folder; on approve, promote to `blog-posts/ready/` then Flow A MAY run.
- [x] Define the calendar **gap sensor** as a **next-week** scan (operator-local Mon–Sun): gap day = **0** LinkedIn posts (`pending`/`queued`/`published`); days with ≥1 are not gaps for trigger.
- [x] Document default run intent: **Friday afternoon** (local) builds for the following week; `min_lead_days` default **5**; knobs are **DB + UI** (US-076); orchestration is **n8n Schedule → worker HTTP** (ADR-0001), worker no-ops outside configured window / when `gap_trigger_enabled=false`.
- [x] Document `max_drafts_per_weekly_run` default **2** and ISO-week idempotency key `flow_b_gap_week:{operator_tz}:{YYYY}-W{ww}`.
- [x] Document **spill algorithm A** (US-081): (1) target-week gap days chronological → (2) other days in target week with capacity under max 2 → (3) forward day-by-day after the week.
- [x] Document discovery posture: authority thesis (not news); DeepSeek-only v1 with provider-pluggable path for later models.
- [x] Publish the normative policy into repo docs (operations + glossary) referenced by US-077/US-082 — **documentation story**, not runtime sensor.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-017 — Discover Topics and Generate Flow B Blog Drafts

**Priority:** P4

**Business context:** AI discovers objective-aligned **authority** topics (not news) and generates approval-ready blog drafts (with image) without publishing. v1 model: **DeepSeek**; provider interface MUST allow other models soon. BL-020 optional. Weekly gap runs MAY request up to two drafts (US-082).

### US-078 — Discover Current Objective-Aligned Topics With AI

**Status:** Implemented and deployed 2026-07-19 on `192.168.0.194:8010` (`BUILD_REVISION=18b6bec…`; OpenSpec archive `2026-07-19-discover-flow-b-topics-with-ai-us-078`). Automated AC coverage via `tests/test_flow_b_topic_discovery.py`; OpenAPI exposes `POST /flow-b/discover-topics`. **Story accepted** (operator-accepted 2026-07-20). **BL-017 closed 2026-07-20.** US-079–US-082 Story accepted 2026-07-20.

**Description**

As a content operator, I want AI to propose authority-aligned topics for senior-leadership positioning, so that new posts establish me as a referent — not as a news spreader — without a mandatory topic CMS first.

**Acceptance criteria**

- [x] Provide an AI topic-discovery step whose brief is constrained by the career/authority objective (leadership / architecture / transformation / AI); MUST NOT optimize for “X vs Y”, “what’s new”, or headline rebroadcast.
- [x] **v1 uses DeepSeek only** for discovery calls; implement (or leave a clear seam for) a **provider-pluggable** client so additional models can be enabled later without rewriting Flow B.
- [x] Discovery inputs v1: authority brief + editorial canon topic spaces + soft anti-dup vs recent published blogs; optional durable primary material for thesis formation — **not** RSS/news APIs as primary driver.
- [x] Do not require a hand-curated BL-020 backlog to run.
- [x] When invoked from a gap batch (US-082), accept optional context: target ISO week and `empty_days[]` (informational; MUST NOT invent filesystem inventory requirements).
- [x] Support producing up to N distinct topic choices in one batch (N ≤ `max_drafts_per_weekly_run`, default 2).
- [x] Surface the chosen topic (thesis + why it positions as referent + brief rationale) with each draft package for operator review. *(attachable `topics[]` payload returned now; draft-package filesystem write remains US-079)*
- [x] Fail closed with a clear operator-visible error when discovery cannot produce an objective-aligned topic.
- [x] The outcome is visible and understandable to the intended user. *(operator walkthrough pending)*
- [x] Failures or blocked states are clearly communicated. *(auth 401 / validation 422 / provider 502 structured `error_code`; operator UX confirmation pending)*
- [x] Existing completed work is not duplicated or unintentionally changed. *(gap-detect and settings GET/PUT contracts unchanged aside from consuming `max_drafts_per_weekly_run`)*

### US-079 — Generate Flow B Blog Draft and Image Without Publishing

**Status:** Implemented and deployed 2026-07-19 on `192.168.0.194:8010` (`BUILD_REVISION=c69b603…`; OpenSpec archive `2026-07-19-generate-flow-b-blog-draft-and-image-us-079`). Automated AC coverage via `tests/test_flow_b_blog_draft_generation.py`; OpenAPI exposes `POST /flow-b/generate-blog-drafts`. **Story accepted** (operator-accepted 2026-07-20). **BL-017 closed 2026-07-20.** US-080–US-082 Story accepted 2026-07-20.

**Description**

As a content operator, I want a complete blog draft (and hero image) generated from the discovered topic into `pending-approval/`, so that I can approve real content before any publication side effects.

**Acceptance criteria**

- [x] Generate a complete blog draft that follows the editorial canon and includes required metadata/structure; **v1 generation uses DeepSeek**; keep provider-pluggable seam consistent with US-078. *(automated: `BlogDraftGenerationProvider` + DeepSeek adapter; prompt assembly from editorial canon)*
- [x] Create or request a hero image as part of the draft package. *(automated: ComfyUI via `ensure_editorial_blog_image`; mocked in unit tests)*
- [x] Persist the draft as a Markdown + image pair under **`blog-posts/pending-approval/`** (same pair rules as `ready/`), including durable link to gap batch / ISO week when created from US-082. *(automated: `.md` + `.png` + `.flow-b.json` sidecar with optional `target_week` / `empty_days`)*
- [x] MUST NOT write to `blog-posts/ready/` on this path; MUST NOT auto-publish; MUST NOT run Flow A publish/package/schedule; MUST NOT call LinkedIn API publish. *(automated write-guard + import/source guards)*
- [x] Preserve Silverio voice / anti-AI-writing rules per editorial canon at draft time (warnings or blocking per canon for Flow B drafts). *(automated: blocking heuristics; blocked drafts not successful packages)*
- [x] A single weekly gap batch MAY create up to **`max_drafts_per_weekly_run` (default 2)** drafts in `pending-approval/` without skipping the blog gate. *(automated: clamp via `load_gap_operator_settings()`)*
- [x] The outcome is visible and understandable to the intended user. *(operator walkthrough / Story accepted gate)*
- [x] Failures or blocked states are clearly communicated. *(automated: structured `error_code` / per-draft `image_status` / `anti_ai_status`)*
- [x] Existing completed work is not duplicated or unintentionally changed. *(discover-topics / calendar-gaps / settings GET/PUT unchanged aside from consuming `max_drafts_per_weekly_run`)*

## BL-018 — Approve Flow B Blog Drafts Into Flow A

**Priority:** P4

**Business context:** Simple approve/reject in **Silverman Authority Manager**; promote `pending-approval/` → `ready/`; spill LinkedIn slots with algorithm A.

### US-080 — Present Flow B Blog Drafts for Approve or Reject

**Status:** Implemented and deployed 2026-07-19 on `192.168.0.194:8010` (`BUILD_REVISION=cb36fa9…`; OpenSpec archive `2026-07-19-present-flow-b-blog-drafts-for-approve-or-reject-us-080`). Automated AC coverage via `tests/test_flow_b_blog_draft_approval.py` + Vitest `us080.pending-drafts.test.tsx`; OpenAPI exposes `GET`/`POST /flow-b/pending-approval-drafts…`. **Story accepted** (operator-accepted 2026-07-20). **BL-018 closed 2026-07-20.** US-081–US-082 Story accepted 2026-07-20.

**Description**

As a content operator, I want pending AI blog drafts presented in Silverman Authority Manager for approve or reject, so that I can gate quality without a mini-CMS of revisions and feedback threads.

**Acceptance criteria**

- [x] Present pending drafts from `blog-posts/pending-approval/` (title/topic, body, image, discovery summary; gap week / empty-days when present) by **extending Silverman Authority Manager** — not a separate Flow B-only application. *(automated: list/detail API + Authority Manager Flow B drafts panel)*
- [x] Support **approve** and **reject** actions. *(automated: `POST …/approve` / `…/reject` + console affordances; approve does not promote to `ready/`)*
- [x] Do **not** require a revision-history CMS, structured multi-round feedback capture, or mandatory edit-apply loop (operator MAY edit files offline; out of band). *(automated: UI/API omit revision CMS / multi-round feedback / edit-apply)*
- [x] Communicate rejected/blocked state clearly; rejected drafts MUST remain non-publishable (MUST NOT promote to `ready/`). *(automated: reject sidecar status + no `ready/` writes; UI rejected/blocked copy)*
- [x] The outcome is visible and understandable to the intended user. *(operator walkthrough / Story accepted gate)*
- [x] Failures or blocked states are clearly communicated. *(automated: auth/validation/missing-draft errors + UI failure messaging)*
- [x] Existing completed work is not duplicated or unintentionally changed. *(generate-blog-drafts / discover-topics / calendar-gaps / settings contracts unchanged aside from consuming pending-approval packages)*

### US-081 — Promote Approved Flow B Blogs Onto the Flow A Path

**Status:** Implemented and deployed 2026-07-19 on `192.168.0.194:8010` (`BUILD_REVISION=34eb531…`; OpenSpec archive `2026-07-19-promote-approved-flow-b-blogs-onto-flow-a-path-us-081`). Automated AC coverage via `tests/test_flow_b_blog_draft_promotion.py`, spill cases in `tests/test_linkedin_distribution_scheduling.py`, publish rejection in `tests/test_blog_publish_flow.py`, Vitest promote cases. OpenAPI exposes `POST /flow-b/pending-approval-drafts/{draft_id}/promote`. **Story accepted** (operator-accepted 2026-07-20). **BL-018 closed 2026-07-20.** US-082 Story accepted 2026-07-20.

**Description**

As a content operator, I want an approved AI blog promoted from `pending-approval/` to `ready/` with recorded approval, so that Flow A packaging/scheduling applies — with LinkedIn spill algorithm A.

**Acceptance criteria**

- [x] On approve, record operator approval (who/when/draft id) in durable metadata. *(US-080 approve fields preserved on promote; promote requires `approved_at_utc`)*
- [x] Promote/move the approved pair from **`blog-posts/pending-approval/`** to **`blog-posts/ready/`** (Flow A eligibility contract). *(automated: `POST …/promote` moves `.md` + `.png` + `.flow-b.json`)*
- [x] After promotion, blog publish / LinkedIn package / schedule / optional supervision MUST reuse Flow A behavior — no second mandatory LinkedIn approval queue for Flow B. *(promote does not invent a second LinkedIn gate; campaign `flow` stays `flow_a`)*
- [x] When scheduling LinkedIn variants from an approved Flow B blog, apply **spill algorithm A**: (1) target-week gap days chronological (max 2) → (2) other days in target week with remaining capacity → (3) forward day-by-day after the week under US-040K max 2. *(strategy `flow_b_spill_a`; auto-select on provenance)*
- [x] Unapproved drafts in `pending-approval/` MUST NOT be accepted by Flow A publish paths. *(automated: `blog_publish_pending_approval_not_allowed`)*
- [x] The outcome is visible and understandable to the intended user. *(operator walkthrough / Story accepted gate)*
- [x] Failures or blocked states are clearly communicated. *(automated: not-approved / rejected / incomplete / collision / auth + UI failure messaging)*
- [x] Existing completed work is not duplicated or unintentionally changed (Flow A guards and density rules remain authoritative after promotion). *(US-080 approve remains decision-only; US-040K max 2; no US-082)*

## BL-019 — Trigger Flow B From Calendar Publication Gaps

**Priority:** P4

**Business context:** Weekly gap sensor + settings + n8n→HTTP trigger. Policy: [planning-notes-flow-b-simplification.md](planning-notes-flow-b-simplification.md). **Apply order within BL-019:** US-076 → US-077 → US-082.

### US-076 — Persist and Edit Flow B Gap Operator Settings

**Status:** Implemented and deployed 2026-07-19 on `192.168.0.194:8010` (`BUILD_REVISION=b89c429…`; OpenSpec archive `2026-07-19-persist-flow-b-gap-operator-settings-us-076`). Automated AC coverage via pytest + Vitest; live authenticated GET smoke returned defaults. **Story accepted** (operator-accepted 2026-07-20). **BL-019 closed 2026-07-20.**

**Description**

As a content operator, I want Flow B gap and cadence knobs stored in the editorial database and editable from Silverman Authority Manager, so that Friday runs and look-ahead behavior are not buried in env-only config.

**Acceptance criteria**

- [x] Persist operator settings in Postgres (`silverman_linkedin_db` or documented sibling store on the same deployment), not as the long-term SoT in env files. *(local implementation + `memory://` tests; live Postgres cutover pending deploy)*
- [x] Support at least: `operator_timezone`, `gap_trigger_enabled` (default false), `gap_scan_mode` (`next_week`), `weekly_run_local_day` / `weekly_run_local_time` (defaults friday / 15:00), `min_lead_days` (default 5), `gap_posts_threshold` (0), `max_drafts_per_weekly_run` (default 2), `density_max_per_local_day` (default 2).
- [x] Provide authenticated UI in **Silverman Authority Manager** to view and update these settings with validation (IANA timezone, time-of-day, non-negative integers, enums). *(console Gap settings modal; Vitest)*
- [x] Worker/sensor paths MUST read DB settings when present; documented defaults apply when a row is missing. *(`load_gap_operator_settings()`)*
- [x] MUST NOT expose secrets; MUST NOT enable LinkedIn API publish merely by saving settings; `gap_trigger_enabled=false` keeps auto-trigger fail-closed.
- [x] The outcome is visible and understandable to the intended user. *(operator walkthrough pending)*
- [x] Failures or blocked states are clearly communicated. *(422/auth messaging in API + UI; operator UX confirmation pending)*
- [x] Existing completed work is not duplicated or unintentionally changed (calendar SoT / US-041 contracts remain authoritative for schedule rows).

### US-077 — Detect Upcoming LinkedIn Calendar Gaps

**Status:** Implemented and deployed 2026-07-19 on `192.168.0.194:8010` (`BUILD_REVISION=52fa1c7…`; OpenSpec archive `2026-07-19-detect-flow-b-calendar-gaps-us-077`). Automated AC coverage via `tests/test_flow_b_calendar_gap_detect.py`; deploy verify OVERALL PASS; OpenAPI exposes `GET /flow-b/calendar-gaps`. **Story accepted** (operator-accepted 2026-07-20). **BL-019 closed 2026-07-20.** US-078–US-082 Story accepted 2026-07-20.

**Description**

As a content operator, I want the system to detect when the next local week has days with zero LinkedIn publications, so that cadence can be restored before that week starts.

**Acceptance criteria**

- [x] Scan the **next** operator-local week (Mon–Sun) and list days with **0** LinkedIn posts as gaps; apply configurable `min_lead_days` (default 5).
- [x] Treat days with ≥1 LinkedIn post as non-gaps for trigger; still respect US-040K max **2** as the scheduling capacity ceiling elsewhere.
- [x] Return a clear result (`gaps[]` / no-gap, target ISO week, operator timezone used) suitable for orchestration, without mutating campaigns on the detect-only path.
- [x] Read sensor knobs from DB-backed operator settings (US-076) when present (with documented defaults).
- [x] Document that empty coverage is a proxy for needing upstream content (not a filesystem inventory of `ready/` or `pending-approval/`).
- [x] Expose an authenticated worker endpoint (and/or dry-run diagnostic) so operators can inspect the next-week gap result without triggering drafts.
- [x] The outcome is visible and understandable to the intended user. *(operator walkthrough pending)*
- [x] Failures or blocked states are clearly communicated. *(auth 401 / invalid `now_utc` 422 / blocked settings status; operator UX confirmation pending)*
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-082 — Trigger Flow B Draft Generation on Calendar Gaps

**Status:** Implemented and deployed 2026-07-19 on `192.168.0.194:8010` (`BUILD_REVISION=652b73d…`; OpenSpec archive `2026-07-19-trigger-flow-b-draft-generation-on-calendar-gaps-us-082`). Automated AC coverage via `tests/test_flow_b_calendar_gap_trigger.py`; OpenAPI exposes `POST /flow-b/gap-trigger`. **Story accepted** (operator-accepted 2026-07-20). `gap_trigger_enabled` remains default **false**. n8n export remains `active: false`. **BL-019 closed 2026-07-20.**

**Description**

As a content operator, I want a detected next-week LinkedIn gap batch to start Flow B topic discovery and blog draft generation (up to two blogs), so that I get approvable drafts instead of a silent empty week.

**Acceptance criteria**

- [x] When `gap_trigger_enabled` is true and the sensor reports one or more gaps for the target week, trigger Flow B discovery + draft generation up to **`max_drafts_per_weekly_run` (default 2)** into `pending-approval/` without auto-publishing. *(automated)*
- [x] When there is no gap, trigger is disabled, or an idempotent batch already exists for that ISO week (`flow_b_gap_week:{operator_tz}:{YYYY}-W{ww}`), perform a clean no-op (no duplicate draft spam). *(automated)*
- [x] Orchestration MUST use **n8n Schedule → worker HTTP** (no Execute Command); worker enforces local day/time / enablement from US-076 (no-op outside window); repo export stays `active: false` until operator activation. *(automated: inactive HTTP-only export)*
- [x] Pass gap context (ISO week, `empty_days[]`) into US-078/US-079; leave drafts for US-080/US-081; do not skip the blog gate. *(automated)*
- [x] Surplus LinkedIn scheduling after approve is owned by US-081 (spill algorithm A); this story MUST NOT mark LinkedIn API published. *(automated: no publish/promote imports)*
- [x] The outcome is visible and understandable to the intended user. *(operator walkthrough pending)*
- [x] Failures or blocked states are clearly communicated. *(automated statuses + error_code; operator UX confirmation pending)*
- [x] Existing completed work is not duplicated or unintentionally changed. *(composes US-076–US-079; settings save side-effect test updated)*

## BL-020 — Create the Editorial Content Backlog

**Priority:** P5

**Business context:** Optional hand-curated topic backlog. **Not** a prerequisite for Flow B AI discovery (BL-017 / BL-019).

### US-049 — Create the Editorial Content Backlog: Story 1

**Status:** **Story accepted** (operator-accepted 2026-07-21). Implemented and deployed on `192.168.0.194:8010` (`BUILD_REVISION=be27655…`; OpenAPI `/editorial/content-backlog`). OpenSpec `create-editorial-content-backlog-us-049`. **BL-020 closed 2026-07-21.**

**Description**

As a editorial manager, I want to capture topic, audience, objective, format, priority, status, and target date, so that I can optionally maintain a hand-curated topic queue without blocking Flow B.

**Acceptance criteria**

- [x] Capture topic, audience, objective, format, priority, status, and target date. *(automated: store + HTTP create/list/update; operator-accepted 2026-07-21)*
- [x] Link blog topics to potential LinkedIn derivatives. *(automated: `linkedin_derivatives` planning notes; no package/publish; operator-accepted 2026-07-21)*
- [x] MUST NOT be required before Flow B AI discovery (BL-017) or gap trigger (BL-019) can run. *(automated: import independence + empty-backlog discovery/gap-trigger regression; operator-accepted 2026-07-21)*
- [x] The outcome is visible and understandable to the intended user. *(console Content backlog modal + authenticated JSON; operator-accepted 2026-07-21)*
- [x] Failures or blocked states are clearly communicated. *(automated 401/422/503 + console plain-language errors; operator-accepted 2026-07-21)*
- [x] Existing completed work is not duplicated or unintentionally changed. *(no Flow A route changes; no gap-trigger default changes; no discovery seed wiring; operator-accepted 2026-07-21)*

### US-050 — Create the Editorial Content Backlog: Story 2

**Status:** **Story accepted** (operator-accepted 2026-07-21). Implemented and deployed on `192.168.0.194:8010` (`BUILD_REVISION=be27655…`; OpenAPI `/editorial/content-backlog/reorder`). OpenSpec `add-editorial-content-backlog-dependencies-us-050`. **BL-020 closed 2026-07-21.** Discovery seed/override remains out of scope.

**Description**

As a editorial manager, I want to identify dependencies, so that the optional content topic queue can be prioritized and reprioritized.

**Acceptance criteria**

- [x] Identify dependencies. *(automated: `depends_on_item_ids` persist + cycle/dangling/self rejection; console dependency multi-select; operator-accepted 2026-07-21)*
- [x] Support prioritization and reprioritization. *(automated: `priority` + `queue_rank` + `PUT …/reorder`; console Earlier/Later + priority select; operator-accepted 2026-07-21)*
- [x] MAY later seed or override AI discovery; MUST NOT block P4 Flow B. *(automated: Flow B modules do not import backlog; empty/unused deps/ranks non-blocking; no discovery seed routes; operator-accepted 2026-07-21)*
- [x] The outcome is visible and understandable to the intended user. *(console dependency labels + queue rank + move controls; operator-accepted 2026-07-21)*
- [x] Failures or blocked states are clearly communicated. *(automated 4xx cycle/dangling + console plain-language errors; operator-accepted 2026-07-21)*
- [x] Existing completed work is not duplicated or unintentionally changed. *(extends US-049; no Flow A route changes; no gap-trigger default changes; no discovery seed wiring; operator-accepted 2026-07-21)*

## BL-021 — Define Editorial Calendar and Publishing Cadence

**Priority:** P5

**Business context:** Formal cadence policy plus operator-facing enforcement so Scheduled calendar times are not lies relative to US-020 publish-time cadence. Interim US-040K density (max 2/local day) and BL-019 gap sensor MAY remain until this item supersedes or ratifies them.

**Operator decisions (2026-07-20):** Scope = console visual warning **and** schedule-time prevention (shift forward) **and** replan of already-Scheduled conflicts. Cadence conflict = the same gate that blocks send today (`linkedin_publish_blocked_cadence` / related auto-queue cadence skip): **≥72h between successful LinkedIn publications in the same campaign** (US-020). Sequence blocks remain distinct (may be messaged separately; this backlog item’s conflict UX targets cadence unless a story explicitly expands).

**Apply order:** US-051 → US-087 → US-088 → US-089.

### US-051 — Define Editorial Calendar and Publishing Cadence: Story 1

**Status:** **Story accepted** (operator-accepted 2026-07-20). Policy/docs shipped; BL-021 closed with sibling stories.
**Description**

As an editorial manager, I want LinkedIn spacing and frequency rules written down and aligned with what the worker already enforces, so that the calendar, scheduler, and console share one cadence meaning.

**Acceptance criteria**

- [x] Ratify US-020 as the normative LinkedIn **campaign** spacing rule: minimum **72 hours** between successful publications (`published` with evidence) within the **same** campaign; cross-campaign independence unchanged.
- [x] Define or reaffirm LinkedIn frequency planning assumption (default ≈ fill toward ~2 publications per operator-local day via US-040K density unless this story explicitly changes the number).
- [x] Define or reaffirm blog frequency expectations at strategy level (need not automate blog cadence in this story).
- [x] Clarify relationship to US-040K density and BL-019 gap trigger: **ratify as interim coexisting controls** unless this story documents a supersession (density ≠ cadence 72h; gap trigger does not bypass cadence).
- [x] Document that “cadence conflict” for console/scheduler stories means: at the variant’s `scheduled_at_utc` (or proposed slot), a real publish-due / auto-queue path would refuse or skip for **cadence** the same way operators saw in live simulation (`linkedin_publish_blocked_cadence` / cadence skip) — not density-full alone, not OAuth, not enablement-off.
- [x] The outcome is visible and understandable to the intended user (policy doc or CURRENT-STATE / ops contract pointer operators can open).
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (US-020 / BL-007 stay closed; no weaken of publish-time cadence guard).

### US-052 — Define Editorial Calendar and Publishing Cadence: Story 2

**Status:** **Story accepted** (operator-accepted 2026-07-20). Policy/docs shipped; BL-021 closed with sibling stories.
**Description**

As an editorial manager, I want publishing windows and rescheduling rules (including shift-forward when cadence blocks a slot), so that cadence stays sustainable without Flow B owning audience-balancing logic.

**Acceptance criteria**

- [x] Define preferred publishing windows (local-day / clock guidance) for LinkedIn variant placement at strategy level.
- [x] Balance audience segments at strategy level (variant packaging remains Flow A).
- [x] Define rescheduling rules: when a candidate `scheduled_at_utc` is cadence-infeasible, the system MUST **shift forward** to the next feasible slot (also respecting US-040K max 2/local day and existing distribution strategy constraints); MUST NOT silently keep an infeasible time as if it will send.
- [x] State that if a Scheduled item remains cadence-conflicted after placement (edge case), the console MUST still show the US-087 warning.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

**Note:** Executable shift-forward in `schedule-linkedin-distribution` / spill paths is **US-088**. US-052 is the policy story; it MAY ship as docs-only if US-088 implements the mechanics in the same change set, but Story accepted for US-052 still requires the written rules.

### US-087 — Show Cadence Conflicts Visually in the LinkedIn Console

**Description**

As a content operator, I want Scheduled (and other not-yet-Live) LinkedIn items that would fail US-020 cadence at their current slot to show a clear visual warning, so that I do not assume “Scheduled” means “will send at that time.”

**Prerequisites:** US-051 (cadence conflict definition ratified).

**Status:** **Implemented and deployed 2026-07-20** on `192.168.0.194:8010` (OpenSpec archive `2026-07-20-show-linkedin-console-cadence-conflict-warning-us-087`; git `f97920a`; live assets `index-DW7TiD4B.js` / `index-VJdhmMw8.css`; deploy verify OVERALL PASS). **Story accepted** (operator-accepted 2026-07-20; Visual DoD waived by operator). **BL-021 closed 2026-07-20** with sibling cadence stories.

**Acceptance criteria**

- [x] Silverman Authority Manager Week and Month views show a **red or equivalent warning indicator** on LinkedIn items whose current slot is cadence-infeasible under the US-051/US-020 rule (same meaning as live `linkedin_publish_blocked_cadence` / cadence skip at that `scheduled_at_utc`).
- [x] EventModal (or equivalent detail) explains the conflict in plain language, including a usable next step (e.g. earliest feasible time or “postpone / wait for replan”).
- [x] Warning MUST NOT imply Live on LinkedIn, MUST NOT imply density-full alone, and MUST remain distinct from Failed / Cancelled / Waiting to send labels.
- [x] If schedule-visibility needs additive fields for the indicator, expose them via authenticated worker HTTP (no browser filesystem SoT; ADR-0001).
- [x] Items that are cadence-feasible at their slot MUST NOT show the cadence-conflict warning.
- [x] The outcome is visible and understandable to the intended user (desktop + mobile readable).
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (BL-032 control-center labels remain; no second publish pipeline; enablement guard untouched).

### US-088 — Schedule LinkedIn Variants With Cadence-Aware Shift Forward

**Description**

As a content operator, I want distribution scheduling to place variants only on slots that respect US-020 cadence (shifting forward when needed), so that new schedules do not land on times the automatic publisher will refuse for cadence.

**Prerequisites:** US-051; US-052 policy for shift-forward. Prefer after or with US-087 so residual edge conflicts stay visible.

**Status:** **Implemented and deployed 2026-07-20** on `192.168.0.194:8010` (OpenSpec archive `2026-07-20-schedule-linkedin-variants-with-cadence-aware-shift-forward-us-088`; git `fa90a7f`; `BUILD_REVISION=fa90a7fd86a7…`; deploy verify OVERALL PASS; pytest coverage in `tests/test_linkedin_distribution_scheduling.py`). **Story accepted** (operator-accepted 2026-07-20). **BL-021 closed 2026-07-20** with sibling cadence stories. Does not call LinkedIn API publish or bypass `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.

**Acceptance criteria**

- [x] `schedule-linkedin-distribution` (and Flow B spill-A / related placement paths that set LinkedIn `scheduled_at_utc`) MUST evaluate same-campaign 72h cadence when choosing slots.
- [x] When a preferred slot is cadence-infeasible, the scheduler MUST **shift forward** to the next feasible slot that also respects US-040K density max 2/local day and existing strategy constraints (stagger / empty-day spill rules as applicable).
- [x] Scheduling MUST fail closed with a structured error if no feasible slot can be found within documented bounds (no infinite scan; no silent infeasible placement).
- [x] Scheduling MUST NOT call LinkedIn API publish and MUST NOT bypass `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.
- [x] If an item is still cadence-conflicted after placement (should be rare), US-087 warning MUST still apply.
- [x] The outcome is visible and understandable to the intended user (schedule results / calendar times reflect shifted slots).
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (US-020 publish-time guard remains authoritative at send time).

### US-089 — Replan Already-Scheduled LinkedIn Variants That Conflict With Cadence

**Description**

As a content operator, I want existing Scheduled LinkedIn variants that are cadence-infeasible at their current `scheduled_at_utc` moved forward to feasible slots, so that this week’s calendar matches what the automatic publisher can actually send.

**Prerequisites:** US-088 shift-forward mechanics (reuse the same placement rules). US-087 SHOULD show conflicts before/during replan and clear them after success.

**Status:** **Implemented and deployed 2026-07-20** on `192.168.0.194:8010` (OpenSpec archive `2026-07-20-replan-already-scheduled-linkedin-cadence-conflicts-us-089`; git `e603b20`; `BUILD_REVISION=e603b200b4d9…`; live assets `index-DPqdVRPa.js` / `index-VJdhmMw8.css`; deploy verify OVERALL PASS; pytest `tests/test_linkedin_cadence_replan.py` + Vitest `us089.replan-cadence-conflicts.test.tsx`). **Story accepted** (operator-accepted 2026-07-20). **BL-021 closed 2026-07-20** (US-051–US-052 / US-087–US-089 Story accepted).

**Acceptance criteria**

- [x] Provide an operator-safe, authenticated way to **replan** already-Scheduled (`pending`, and Waiting to send / `queued` if still cadence-tied to `scheduled_at_utc` / publish timing) variants that are cadence-infeasible at their current slot — preferably a worker HTTP endpoint or documented one-shot ops path that updates campaign schedule metadata and calendar SoT consistently. — Demonstrated: `POST /replan-linkedin-cadence-conflicts` + ops curl in publishing-windows policy; console EventModal control.
- [x] Replan MUST use the same shift-forward + density rules as US-088; MUST NOT invent a second cadence engine. — Demonstrated: reuses `find_feasible_slot_forward` / `CADENCE_MINIMUM_INTERVAL` / `project_cadence_conflict_at`.
- [x] After successful replan, affected items’ calendar slots move; cadence-conflict warnings clear when the new slot is feasible. — Demonstrated: metadata update + Vitest refresh clears indicator when feasible.
- [x] Dry-run / preview MUST be available (or default) so operators can see proposed moves before commit; real replan requires explicit confirmation semantics consistent with the console (preview ≠ Live). — Demonstrated: `dry_run` default true; Preview vs Make real.
- [x] Replan MUST NOT publish to LinkedIn API and MUST NOT bypass enablement. — Demonstrated in pytest.
- [x] Demonstrate on the live conflict set (or equivalent fixture): items that simulation marked delayed/blocked for cadence are shifted; non-conflicting Scheduled items are not needlessly moved. — Demonstrated on equivalent fixtures (live conflict-set walkthrough still open for Story accepted).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: structured previous→proposed response + console toast / refresh.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: `linkedin_schedule_no_feasible_slot` fail-closed.
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: no second engine; US-020/US-087/US-088 semantics preserved.

## BL-022 — Define Business and Content Metrics

**Priority:** P5

**Business context:** Measure whether the content program supports Silverio's professional goals.

### US-053 — Define Business and Content Metrics: Story 1

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Definition artifacts: [business-and-content-metrics.md](../operations/business-and-content-metrics.md); log template [business-and-content-metrics-log-TEMPLATE.md](../operations/business-and-content-metrics-log-TEMPLATE.md); AC walk [us-053-business-and-content-metrics-doc-walk-2026-07-21.md](../operations/us-053-business-and-content-metrics-doc-walk-2026-07-21.md). **BL-022 closed 2026-07-21.**

**Description**

As a business owner, I want to define blog traffic metrics, so that the content program has measurable business and editorial outcomes.

**Acceptance criteria**

- [x] Define blog traffic metrics.
- [x] Define LinkedIn reach and engagement metrics.
- [x] Track profile visits and audience growth.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-054 — Define Business and Content Metrics: Story 2

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Outcome definition artifacts: extended [business-and-content-metrics.md](../operations/business-and-content-metrics.md) §§6–8 / §11; log template [business-and-content-metrics-log-TEMPLATE.md](../operations/business-and-content-metrics-log-TEMPLATE.md); AC walk [us-054-business-outcome-metrics-doc-walk-2026-07-21.md](../operations/us-054-business-outcome-metrics-doc-walk-2026-07-21.md). **BL-022 closed 2026-07-21.**

**Description**

As a business owner, I want to track recruiter and executive conversations, so that the content program has measurable business and editorial outcomes.

**Acceptance criteria**

- [x] Track recruiter and executive conversations.
- [x] Track job and consulting opportunities.
- [x] Identify high-performing topics and formats.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-023 — Use Performance Feedback to Improve Future Content

**Priority:** P5

**Business context:** Turn performance data into better editorial decisions.

### US-055 — Use Performance Feedback to Improve Future Content: Story 1

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Collection procedure: [business-and-content-metrics.md](../operations/business-and-content-metrics.md) §§14–16; log template [business-and-content-metrics-log-TEMPLATE.md](../operations/business-and-content-metrics-log-TEMPLATE.md); AC walk [us-055-performance-feedback-collection-doc-walk-2026-07-21.md](../operations/us-055-performance-feedback-collection-doc-walk-2026-07-21.md). **BL-023 closed 2026-07-21.**

**Description**

As a business owner, I want to collect metrics consistently, so that future editorial decisions are informed by evidence rather than intuition alone.

**Acceptance criteria**

- [x] Collect metrics consistently.
- [x] Compare themes and variants.
- [x] Identify effective formats.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-056 — Use Performance Feedback to Improve Future Content: Story 2

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Planning-feedback procedure: [business-and-content-metrics.md](../operations/business-and-content-metrics.md) §§17–19; log template [business-and-content-metrics-log-TEMPLATE.md](../operations/business-and-content-metrics-log-TEMPLATE.md); AC walk [us-056-planning-feedback-doc-walk-2026-07-21.md](../operations/us-056-planning-feedback-doc-walk-2026-07-21.md). **BL-023 closed 2026-07-21.**

**Description**

As a business owner, I want to feed insights into future planning, so that future editorial decisions are informed by evidence rather than intuition alone.

**Acceptance criteria**

- [x] Feed insights into future planning.
- [x] Reduce repetition of low-performing content.
- [x] Keep human oversight over strategic changes.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-024 — Rotate and Review Operational Secrets

**Priority:** P6

**Business context:** Ensure operational credentials remain secure and appropriately managed.

### US-057 — Rotate and Review Operational Secrets: Story 1

**Status note:** **Closed / waived** (operator decision 2026-07-21). Key rotation **not performed** at this time — deferred by system owner. Secure-storage verified via US-058. **BL-024 closed 2026-07-21** after US-058 + US-059 Story accepted.

**Description**

As a system owner, I want to rotate keys that may have been exposed during testing, so that operational secrets are current, protected, and auditable.

**Acceptance criteria**

- [x] Rotate keys that may have been exposed during testing. — **Waived** (operator 2026-07-21): no rotation executed now; deferred.
- [x] Verify secure storage. — Satisfied via US-058 live review 2026-07-21 (`.env`/`secrets/` modes; absence checks; remediations recorded).
- [x] The outcome is visible and understandable to the intended user. — Decision recorded in product docs / progress checklist.
- [x] Failures or blocked states are clearly communicated. — Explicit “not rotated / deferred” status (not a silent skip).
- [x] Existing completed work is not duplicated or unintentionally changed. — No secret mutation, no enablement changes, no worker/n8n credential edits from this close.

### US-058 — Rotate and Review Operational Secrets: Story 2

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Procedure + live permissions/secrets-absence review completed; n8n-imports live-key copies removed; deploy-key/`known_hosts` file layout fixed and GitHub deploy key registered/verified. Evidence: [operational-secrets-permissions-review.md](../operations/operational-secrets-permissions-review.md), [us-058-permissions-review-2026-07-21.md](../operations/us-058-permissions-review-2026-07-21.md). Independent of US-057 rotation (deferred). **BL-024 closed 2026-07-21** after US-059 Story accepted.

**Description**

As a system owner, I want to review permissions, so that operational secrets are current, protected, and auditable.

**Acceptance criteria**

- [x] Review permissions.
- [x] Confirm secrets are absent from Git, logs, and workflow exports.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-059 — Rotate and Review Operational Secrets: Story 3

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Ownership + cadence procedure published at [operational-secrets-ownership-cadence.md](../operations/operational-secrets-ownership-cadence.md) (OpenSpec `define-operational-secrets-ownership-cadence-us-059`) matching operator-approved intervals (90/180/365 + on-suspicion). **BL-024 closed 2026-07-21.**

**Description**

As a system owner, I want to define ownership and rotation cadence, so that operational secrets are current, protected, and auditable.

**Acceptance criteria**

- [x] Define ownership and rotation cadence.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-025 — Formalize LinkedIn Token Management

**Priority:** P6

**Business context:** Define the full lifecycle of LinkedIn authentication tokens.

### US-060 — Formalize LinkedIn Token Management: Story 1

**Status note:** **Story accepted** (operator-accepted 2026-07-21). SoT: [linkedin-token-management.md](../operations/linkedin-token-management.md) (OpenSpec `formalize-linkedin-token-management-us-060-061`). **BL-025 closed 2026-07-21.**

**Description**

As a content operator, I want to store tokens securely, so that linkedin token management is secure, predictable, and recoverable.

**Acceptance criteria**

- [x] Store tokens securely.
- [x] Handle renewal and expiration.
- [x] Support revocation.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-061 — Formalize LinkedIn Token Management: Story 2

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Same SoT as US-060; detection/recovery documented without requiring a live invalid token. **BL-025 closed 2026-07-21.**

**Description**

As a content operator, I want to detect invalid tokens, so that linkedin token management is secure, predictable, and recoverable.

**Acceptance criteria**

- [x] Detect invalid tokens.
- [x] Separate development and production credentials.
- [x] Document recovery.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-026 — Review Service Permissions and Exposure

**Priority:** P6

**Business context:** Reduce the attack surface of the worker, n8n, ComfyUI, Docker, shared filesystem, and public checkout.

**Status:** **Closed 2026-07-21** — US-062 + US-063 Story accepted.

**SoT:** [service-permissions-and-exposure.md](../operations/service-permissions-and-exposure.md). Evidence: [us-062-us-063-service-exposure-review-2026-07-21.md](../operations/us-062-us-063-service-exposure-review-2026-07-21.md).

### US-062 — Review Service Permissions and Exposure: Story 1

**Description**

As a system owner, I want to apply least privilege, so that services and files are exposed only as required for operation.

**Acceptance criteria**

- [x] Apply least privilege.
- [x] Review open ports.
- [x] Review authentication.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-063 — Review Service Permissions and Exposure: Story 2

**Description**

As a system owner, I want to review allowed paths, so that services and files are exposed only as required for operation.

**Acceptance criteria**

- [x] Review allowed paths.
- [x] Separate secrets.
- [x] Document accepted exposure.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-027 — Correct Stale Flow A Readiness Defaults

**Priority:** P7

**Business context:** Remove obsolete revision assumptions from readiness validation.

### US-064 — Correct Stale Flow A Readiness Defaults: Story 1

**Description**

As a content operator, I want to identify stale expected revisions, so that flow a readiness checks remain accurate as the repository evolves.

**Acceptance criteria**

- [x] Identify stale expected revisions.
- [x] Replace brittle commit assumptions.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-065 — Correct Stale Flow A Readiness Defaults: Story 2

**Description**

As a content operator, I want to avoid false failures, so that flow a readiness checks remain accurate as the repository evolves.

**Acceptance criteria**

- [x] Avoid false failures.
- [x] Preserve valid readiness checks.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-066 — Correct Stale Flow A Readiness Defaults: Story 3

**Description**

As a content operator, I want to document the new baseline, so that flow a readiness checks remain accurate as the repository evolves.

**Acceptance criteria**

- [x] Document the new baseline.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-028 — Establish a Warning and Test Quality Baseline

**Priority:** P7

**Business context:** Create a known baseline for test-suite warnings and code-quality signals.

**Status:** **Closed 2026-07-21** — US-067 + US-068 Story accepted.

**SoT:** [warning-and-test-quality-baseline.md](../operations/warning-and-test-quality-baseline.md). Evidence: [us-067-us-068-warning-test-quality-baseline-2026-07-21.md](../operations/us-067-us-068-warning-test-quality-baseline-2026-07-21.md).

### US-067 — Establish a Warning and Test Quality Baseline: Story 1

**Description**

As a content operator, I want to run the full suite, so that the team can identify whether a change introduces new quality problems.

**Acceptance criteria**

- [x] Run the full suite.
- [x] Inventory warnings.
- [x] Correct root causes where possible.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-068 — Establish a Warning and Test Quality Baseline: Story 2

**Description**

As a content operator, I want to separate inherited warnings from new warnings, so that the team can identify whether a change introduces new quality problems.

**Acceptance criteria**

- [x] Separate inherited warnings from new warnings.
- [x] Document the baseline.
- [x] Maintain zero new warnings.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-033 — Clear Pytest Suite Debt and Inherited Warnings

**Priority:** P7

**Business context:** The BL-028 baseline recorded **11 failing pytest nodes** and **1 inherited** `StarletteDeprecationWarning`. CI (BL-029) should not start against a red suite or a known third-party warning treated as “OK forever.”

**Status:** **Closed 2026-07-21** — US-090 Story accepted.

**Baseline evidence (historical debt):** [us-067-us-068-warning-test-quality-baseline-2026-07-21.md](../operations/us-067-us-068-warning-test-quality-baseline-2026-07-21.md).
**Clearance evidence:** [us-090-pytest-suite-debt-clearance-2026-07-21.md](../operations/us-090-pytest-suite-debt-clearance-2026-07-21.md).

### US-090 — Clear Pytest Failures and Inherited Suite Warnings

**Description**

As a system owner, I want the full pytest suite green and free of the inherited Starlette/httpx deprecation warning, so that quality gates and continuous integration start from a clean, measurable baseline.

**Acceptance criteria**

- [x] Resolve all pytest failures listed in the BL-028 baseline evidence (canon, markdown-only connector claim/release, console static dry-run copy, compose volume/path and `postgres:` false positive) by fixing product/docs/tests appropriately — do not weaken assertions to hide real regressions.
- [x] Eliminate the inherited `StarletteDeprecationWarning` (FastAPI/Starlette TestClient + `httpx`) via root-cause remediation (preferred: compatible upgrade / supported TestClient path); broad global warning filters are not an acceptable sole fix.
- [x] Re-run full pytest with warnings visible (`.venv/bin/python -m pytest -q -W default`) and demonstrate **0 failed** and **0 warnings** attributable to the suite (environment-only noise, if any, must be explained and not counted as inherited product debt).
- [x] Confirm frontend Vitest remains green (`npm test` in the LinkedIn console package).
- [x] Refresh the warning/test quality baseline evidence (and SoT pointer as needed) so W1 and the open failure list are cleared or explicitly closed.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (BL-028 stays closed as the historical baseline; BL-029 remains separate).

## BL-029 — Establish Continuous Integration

**Priority:** P7

**Business context:** Run repository validation automatically on proposed changes.

### US-069 — Establish Continuous Integration: Story 1

**Description**

As a content operator, I want to run tests, so that invalid changes are detected before they reach the main branch.

**Acceptance criteria**

- [ ] Run tests.
- [ ] Validate specifications.
- [ ] Validate YAML and JSON.
- [ ] The outcome is visible and understandable to the intended user.
- [ ] Failures or blocked states are clearly communicated.
- [ ] Existing completed work is not duplicated or unintentionally changed.

### US-070 — Establish Continuous Integration: Story 2

**Description**

As a content operator, I want to check whitespace and repository consistency, so that invalid changes are detected before they reach the main branch.

**Acceptance criteria**

- [ ] Check whitespace and repository consistency.
- [ ] Scan for secrets.
- [ ] Block invalid changes.
- [ ] The outcome is visible and understandable to the intended user.
- [ ] Failures or blocked states are clearly communicated.
- [ ] Existing completed work is not duplicated or unintentionally changed.

## BL-030 — Maintain Current Project and Runtime Context

**Priority:** P7

**Business context:** Keep business, technical, and operational documentation aligned with reality.

### US-071 — Maintain Current Project and Runtime Context: Story 1

**Status note:** **Story accepted** (operator-accepted 2026-07-21). SoT: [project-runtime-context-maintenance.md](../operations/project-runtime-context-maintenance.md); live RUNTIME-STATE refresh `verified_at_utc=2026-07-21T19:32:13Z`; evidence [us-071-us-073-context-maintenance-audit-2026-07-21.md](../operations/us-071-us-073-context-maintenance-audit-2026-07-21.md). **BL-030 closed 2026-07-21.** **BL-029 remains open.**

**Description**

As a content operator, I want to update current-state documentation when capabilities change, so that project context remains accurate, current, and trustworthy.

**Acceptance criteria**

- [x] Update current-state documentation when capabilities change.
- [x] Update runtime state after deployment or live validation.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-072 — Maintain Current Project and Runtime Context: Story 2

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Same SoT + depth-C audit evidence as US-071; historical banners on `docs/context/*`; status-header remediations. **BL-030 closed 2026-07-21.**

**Description**

As a content operator, I want to detect contradictions, so that project context remains accurate, current, and trustworthy.

**Acceptance criteria**

- [x] Detect contradictions.
- [x] Prevent historical documents from being treated as current.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

### US-073 — Maintain Current Project and Runtime Context: Story 3

**Status note:** **Story accepted** (operator-accepted 2026-07-21). Cursor rules verified as subordinate pointers to CONTEXT-AUTHORITY / CURRENT-STATE / GLOSSARY / RUNTIME-STATE (no volatile inventory embedded). **BL-030 closed 2026-07-21.**

**Description**

As a content operator, I want to keep cursor and repository guidance aligned, so that project context remains accurate, current, and trustworthy.

**Acceptance criteria**

- [x] Keep Cursor and repository guidance aligned.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed.

## BL-031 — Persist Editorial Calendar in Database

**Priority:** P1

**Business context:** After the 2026-07-18 deploy wipe of `calendar.json`, master calendar schedule state must not live solely on the editorial filesystem.

### US-041 — Persist Editorial Calendar in `silverman_linkedin_db`

**Status:** **Story accepted** (operator-accepted 2026-07-19). Implemented and cutover-smoked on `192.168.0.194:8010` (DB `silverman_linkedin_db`; health `calendar_store=postgres:silverman_linkedin_db`, `calendar_store_ready=true`; ADR-0004; checklist [silverman-linkedin-db-calendar-cutover.md](../operations/silverman-linkedin-db-calendar-cutover.md)). **BL-031 closed 2026-07-19.** Does **not** restore historically wiped calendar rows. Fresh LAN re-probe not required for this acceptance (operator closed from documented cutover + ongoing console use; not on same network at close time).

**Description**

As a system operator, I want the master editorial calendar stored in PostgreSQL database `silverman_linkedin_db`, so that schedule state survives editorial mount wipe and code deploy sync.

**Acceptance criteria**

- [x] Create/use PostgreSQL database named exactly `silverman_linkedin_db` (not a schema inside another app DB). — Demonstrated: live health `calendar_database=silverman_linkedin_db` after cutover smoke.
- [x] Calendar load/save for plan, status, schedule-update, and schedule-visibility uses the database as source of truth. — Demonstrated: `load_calendar` / `save_calendar_atomic` via Postgres store; schedule-visibility/console operate against DB SoT.
- [x] Calendar APIs fail closed when the database is unavailable (no silent `calendar.json` fallback as SoT). — Demonstrated: ADR-0004 + worker store contract; legacy `calendar.json` import-only.
- [x] Operator-gated import from legacy `calendar.json` works when the DB is empty and refuses to clobber a non-empty DB. — Demonstrated: import path + cutover checklist refuse/clobber rules.
- [x] Secrets (DB URL/password) never appear in HTTP responses or logs. — Demonstrated: env-only `SILVERMAN_CALENDAR_DATABASE_URL`; secrets audit practice retained.
- [x] Existing completed work is not duplicated or unintentionally changed (HTTP paths stable; blog/LinkedIn Markdown remain files). — Demonstrated: n8n/console HTTP contracts stable; Markdown unchanged; wiped historical rows not falsely restored.

## BL-034 — Separate Operator UI from Worker API

**Priority:** P8 — immediate / next (operator 2026-07-21)

**Business context:** Console historically shipped as static assets inside the worker. Operators need independent UI deployability while keeping typed HTTP to the worker API (ADR-0001).

### US-093 — Separate Operator UI from Worker API: Story 1

**Status:** **Implemented and LAN-deployed** on `feat/us-095-regress-separated-operator-ui` (2026-07-22, `BUILD_REVISION=a16fda8…`). ACs demonstrable via distinct UI Dockerfile/compose service, typed client `apiBaseUrl`, CORS allowlist, fail-closed config UI, Vitest + pytest, live `:8011`. **Not Story accepted** (operator gate pending). US-094 / US-095 also LAN-deployed (see below); Story accepted gates remain open.

**Description**

As a system owner, I want the operator UI deployed as a distinct artifact from the worker API, so that UI and API can version and roll out independently.

**Acceptance criteria**

- [x] Publish a deployable UI artifact/service that is not solely “static files inside the API image” as the only supported production path. — Demonstrated: `frontend/.../Dockerfile` + compose `silverman-operator-ui` on `:8011`.
- [x] Browser calls the worker API over HTTP using the typed client boundary (no filesystem SoT in the browser). — Demonstrated: `SupervisionApiClient` + `SILVERMAN_OPERATOR_UI_API_BASE_URL` / Vitest join coverage.
- [x] n8n continues to call the worker API only (ADR-0001); UI separation MUST NOT introduce n8n Execute Command. — Demonstrated: workflow exports unchanged; docs reaffirm n8n → `:8010` only.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: dual-service topology in CURRENT-STATE + ubuntu deploy doc; UI serves SPA shell.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: `ConfigBlockedScreen` when API base URL missing/invalid (Vitest).
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: Flow A/B / LinkedIn / n8n contracts untouched; embedded console retained as compatibility; publication enablement not mutated.

### US-094 — Separate Operator UI from Worker API: Story 2

**Status:** **Implemented and LAN-deployed** on `feat/us-095-regress-separated-operator-ui` (2026-07-22, `BUILD_REVISION=a16fda8…`). ACs demonstrable via UAT/prod env overlays, worker `SILVERMAN_DEPLOYMENT_ENVIRONMENT` + live `/health.deployment_environment=prod`, separated-UI pairing gate + env badge, Vitest + pytest, live `config.js` `envLabel=prod`. **Not Story accepted** (operator gate pending). US-095 also LAN-deployed (see below); Story accepted gates remain open.

**Description**

As a system owner, I want UAT and prod each to pair their UI with the matching API, so that environment separation is preserved after the UI split.

**Acceptance criteria**

- [x] UAT UI is configured to call the UAT API (not prod) by default. — Demonstrated: `deploy/server/env-overlays/uat.pairing.env.example` (`ENV_LABEL=uat`, UAT API base placeholder distinct from prod).
- [x] Prod UI is configured to call the prod API (not UAT) by default. — Demonstrated: `prod.pairing.env.example` + compose/env.example defaults (`prod` → `http://192.168.0.194:8010`).
- [x] Misconfiguration fails closed with a clear operator-visible error (no silent cross-environment writes). — Demonstrated: Vitest mismatch/missing/unreadable health → `ConfigBlockedScreen`; no authenticated client bootstrap when blocked.
- [x] Document topology updates in CURRENT-STATE / RUNTIME-STATE when live. — Demonstrated: CURRENT-STATE + ubuntu deploy pairing model; RUNTIME-STATE unchanged until a live stack applies pairing (honest).
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: env badge when paired; pairing-specific blocked heading/copy (env var names only).
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: n8n exports / LinkedIn enablement / Flow business logic untouched; embedded mode skips pairing.

### US-095 — Separate Operator UI from Worker API: Story 3

**Status:** **Implemented and LAN-deployed** on `feat/us-095-regress-separated-operator-ui` (2026-07-22, `BUILD_REVISION=a16fda8…` after envLabel narrowing fix). ACs demonstrable via focused Vitest matrix R1–R8 (`us095.separated-capability-regression.test.tsx`) plus US-093/US-094 hold suites; separated UI live on `:8011`. **Not Story accepted** (operator gate pending). US-096 is Story accepted separately.

**Description**

As a content operator, I want existing console capabilities to keep working after the UI/API split, so that day-to-day supervision is not regressed.

**Acceptance criteria**

- [x] Core supervision capabilities remain available through the separated UI (schedule visibility and LinkedIn control-center actions already Story accepted under BL-032 remain reachable via API). — Demonstrated: absolute `GET …/schedule-visibility` + `GET …/pending-supervision` + dry-run `POST …/defer-linkedin-variant` against `SILVERMAN_OPERATOR_UI_API_BASE_URL` (Vitest).
- [x] Auth handoff remains compatible with a future Google login path (BL-035) without rewriting business screens. — Demonstrated: `MemoryBearerAuthProvider` sign-in / `canMutate` / clear-session on separated client; injectable `AuthProvider` boundary preserved; no Google/OIDC.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: paired env badge + empty week state + month calendar load on separated client (Vitest R8).
- [x] Failures or blocked states are clearly communicated. — Demonstrated: US-093 config + US-094 pairing `ConfigBlockedScreen` holds remain green (env var names only).
- [x] Existing completed work is not duplicated or unintentionally changed. — Demonstrated: no n8n Execute Command; publication enablement untouched; embedded console retained; US-093 packaging / US-094 pairing not redesigned.

### US-096 — Separate Operator UI from Worker API: Story 4

**Status:** **Story accepted** (operator-accepted 2026-07-22). Implemented and LAN-deployed on `feat/us-096-decommission-embedded-operator-ui` (`BUILD_REVISION=c34cb9f…`; OpenSpec archive `2026-07-22-decommission-embedded-operator-ui-us-096`). Operator verified former console URLs on the API (`:8010`) no longer serve the UI (fail-closed / decommissioned); exclusive console path remains separated UI on `:8011`. BL-034 remains open until US-093 / US-094 / US-095 Story accepted.

**Description**

As a system owner, I want the operator UI and the worker API to be independent projects/artifacts—API with no UI surface, UI with no API internals except the configured HTTP pointer to consume the API—so that deploy, versioning, and ownership match real-world frontend/backend separation.

**Acceptance criteria**

- [x] The worker API image/process does **not** ship operator-console static assets and does **not** serve the former embedded console routes (including `GET /flow-a/console/linkedin-variant-supervision` and its asset paths). Old console URLs fail closed with a clear operator-visible outcome (not a silent partial UI). — Demonstrated: pytest `test_embedded_console_decommission_us096.py` (410 HTML/JSON; no SPA); static tree removed from package.
- [x] The worker build/deploy path does **not** require embedding the SPA (`build:embedded`, copying console assets into `src/.../static/`, or equivalent). API builds succeed without a frontend production build step. — Demonstrated: root `Dockerfile` API-only comments + assertion test; `build:embedded` retired from frontend package.
- [x] The operator UI artifact remains a distinct project/service: it consumes the worker **only** via configured HTTP (`SILVERMAN_OPERATOR_UI_API_BASE_URL` + pairing as applicable). It MUST NOT embed worker Python, editorial/data mounts, API business logic, or secret material belonging to the API. — Demonstrated: separated Dockerfile/compose retained; US-093/094 fail-closed holds; no API secrets in UI.
- [x] Supported production topology is exclusively separated UI → API over HTTP (ADR-0001: n8n → worker only; UI is never an n8n target). Docs (CURRENT-STATE / ubuntu deploy / RUNTIME-STATE when live) no longer present the embedded worker console as a supported or compatibility production path. — Demonstrated: CURRENT-STATE + ubuntu deploy updated; RUNTIME-STATE live snapshot unchanged until post-deploy probe (no false live claim).
- [x] The outcome is visible and understandable to the intended user (operators use `:8011`; API container is API-only). — Demonstrated: decommission HTML names LAN `:8011` / example URL; docs exclusive topology; **live LAN** former console URLs return 410 and UI `:8011` HTTP 200 (`BUILD_REVISION=c34cb9f…`).
- [x] Failures or blocked states are clearly communicated (including decommissioned-route messaging and existing separated-UI config/pairing blocks). — Demonstrated: 410 decommission responses + US-093/094 `ConfigBlockedScreen` holds.
- [x] Existing completed work is not duplicated or unintentionally changed (Flow A/B, LinkedIn publication enablement, n8n HTTP contracts, and US-094 pairing semantics preserved except for intentional removal of the embedded compatibility path). — Demonstrated: no `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` mutation; US-093/094/095 Vitest holds for separated path; n8n Execute Command not introduced.

## BL-035 — Authenticate the Operator Console With Google

**Priority:** Closed (operator 2026-07-23). Follow-up UI polish is separate.

**Business need:** Expose Silverman Authority Manager on the public internet via a Cloudflare Tunnel **front-only** topology while keeping the worker API private, and replace browser API-key paste with Google-authenticated operator access limited to approved emails.

**Apply order:** US-097 → US-098 → US-099.

### US-097 — Authenticate the Operator Console With Google: Story 1

**Status:** **Story accepted** (operator-accepted 2026-07-23). Implemented and live-validated on public UI `https://authority.silverman.pro` with allowlisted Google sign-in (OpenSpec archive `2026-07-22-authenticate-operator-console-google-us-097`; userinfo URL fix `09547be`). Depends on BL-034 separated UI. BL-035 Story 1 of 3.

**Description**

As a system owner, I want operators to sign into Silverman Authority Manager with Google and only allowlisted emails to succeed, so that a publicly reachable console is not open to arbitrary Google accounts.

**Acceptance criteria**

- [x] Operators can start a Google (OIDC) sign-in from the separated operator UI and complete authentication without pasting a worker API key for that sign-in step. — Demonstrated: `GoogleOidcAuthProvider.signIn()` redirects to `/auth/google/start` (no `window.prompt`); Vitest US-097.
- [x] Access is allowlisted to exactly these Google accounts (fail closed for any other authenticated Google identity): `silverio.bernal@gmail.com` and `ltmoralesp84@gmail.com`. — Demonstrated: server allowlist + pytest exact-set / deny cases.
- [x] Non-allowlisted Google accounts receive a clear operator-visible denied/forbidden outcome (no silent empty console that looks authenticated). — Demonstrated: callback `?auth=forbidden` + session banner; Vitest forbidden hold.
- [x] Unauthenticated visitors cannot reach mutating console capabilities; anonymous/blocked states remain understandable (aligned with US-040D session-state vocabulary). — Demonstrated: `canMutate` false for anonymous/forbidden; US-040D vocabulary retained.
- [x] Google client configuration uses env/secrets only (no client secrets, refresh tokens, or API keys in frontend source, rendered HTML, logs, or docs). — Demonstrated: env examples placeholders; secrets audit Vitest; worker responses omit secrets.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: Google session banners + Sign in affordance.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: forbidden / misconfigured / anonymous messaging; `/auth/google/status` fail-closed when enabled but incomplete.
- [x] Existing completed work is not duplicated or unintentionally changed (no Flow/LinkedIn business-screen rewrite; no n8n Execute Command; no `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` mutation; BL-034 separated UI preserved). — Demonstrated: AuthProvider seam only; US-093/094/095 Vitest holds green; dual-accept keeps API-key path.
### US-098 — Authenticate the Operator Console With Google: Story 2

**Status:** **Story accepted** (operator-accepted 2026-07-23). Implemented and live-validated: Google console path uses HttpOnly operator JWT (no worker API key in browser); n8n retains API-key auth (OpenSpec archive `2026-07-22-replace-operator-console-api-key-with-jwt-us-098`). Depends on US-097. BL-035 Story 2 of 3.

**Description**

As a system owner, I want the console to authenticate to the worker with an operator JWT (or equivalent secure session credential) instead of the worker API key in the browser, so that public UI use does not expose the machine credential used by n8n and automation.

**Acceptance criteria**

- [x] On the Google-authenticated console path, browser calls that exercise worker capabilities do **not** send the worker API key; they send an operator JWT or equivalent secure session credential issued/validated for the signed-in allowlisted identity. — Demonstrated: HttpOnly operator JWT cookie + `credentials: "include"`; Vitest US-098 / pytest mint+validate.
- [x] The worker rejects console requests that lack a valid operator credential (expired, tampered, wrong issuer/audience, or email not allowlisted) with a clear auth failure — fail closed. — Demonstrated: pytest `test_operator_jwt_us098.py`.
- [x] Machine clients (n8n → worker HTTP) continue to use existing API-key auth (ADR-0001); enabling Google console auth MUST NOT break that path or make the UI an n8n target. — Demonstrated: pytest API-key hold with Google enabled.
- [x] Business screens keep using the typed client / injectable `AuthProvider` boundary (US-040D / BL-034); Google/JWT replaces the paste-API-key provider without rewriting calendar/control-center components. — Demonstrated: AuthProvider seam only; MemoryBearer not default when Google enabled.
- [x] Operator sign-out / session clear returns the UI to a non-mutating unauthenticated state and stops sending the operator credential. — Demonstrated: `/auth/logout` + Vitest clear-session.
- [x] The outcome is visible and understandable to the intended user. — Demonstrated: session banner vocabulary (authenticated / expired / anonymous).
- [x] Failures or blocked states are clearly communicated (including expired session guidance without losing unsaved-edit context where US-040D already requires it). — Demonstrated: expired-session banner hold + ScheduleEditor US-040D messaging.
- [x] Existing completed work is not duplicated or unintentionally changed (publication enablement untouched; no n8n Execute Command; US-094 pairing semantics preserved unless an explicit documented auth-topology adjustment is required). — Demonstrated: US-093/094/095/097 Vitest holds green; no publication-flag mutation.

### US-099 — Authenticate the Operator Console With Google: Story 3

**Status:** **Story accepted** (operator-accepted 2026-07-23). Implemented and live-validated: front-only public UI via Cloudflare (`https://authority.silverman.pro`), private worker API, same-origin private hop, Google allowlist on public URL (OpenSpec archive `2026-07-22-expose-operator-ui-cloudflare-tunnel-front-only-us-099`). Depends on US-097 / US-098. **BL-035 closed** with this acceptance. Follow-up (out of BL-035): operator console UI polish, especially mobile.

**Description**

As a system owner, I want only the operator frontend exposed through Cloudflare Tunnel while the worker API stays private, so that internet attackers cannot reach the API hostname even if they obtain a browser session cookie/JWT scoped to the UI.

**Acceptance criteria**

- [x] Supported public topology publishes **only** the operator UI via Cloudflare Tunnel (or equivalent); the worker API is **not** published on the public internet (remains LAN / private-network only). — Demonstrated: `cloudflared.operator-ui.example.yml` UI-only ingress; compose/docs forbid public worker API; CURRENT-STATE / exposure inventory.
- [x] The internet-facing console does not require operators to configure a publicly routable worker API base URL in the browser; UI→API use a private hop (same-origin reverse proxy, internal Docker DNS, or equivalent) so the API hostname is not internet-exposed. — Demonstrated: `SILVERMAN_OPERATOR_UI_API_BASE_URL=/` + nginx private hop; Vitest same-origin holds.
- [x] CORS / origin allowlisting and tunnel hostname configuration match the public UI origin; permissive `*` CORS MUST NOT be introduced for this exposure. — Demonstrated: pytest public-origin allowlist + wildcard reject; env examples exact origin only.
- [x] Docs (CURRENT-STATE, ubuntu deploy, RUNTIME-STATE when live) describe front-only public exposure + private API + Google allowlist at a topology level without embedding secrets. — Demonstrated: CURRENT-STATE US-099 note; ubuntu deploy; RUNTIME-STATE records tunnel **not live**; placeholders only.
- [x] Unauthenticated or non-allowlisted access via the public UI URL fails closed with clear messaging; bookmarking or probing the private API from the public internet is out of supported exposure (API not published). — Demonstrated: Vitest anonymous/forbidden holds; exposure docs (API not published).
- [x] The outcome is visible and understandable to the intended user (operators use the Cloudflare UI URL + Google sign-in). — Demonstrated: Google path via proxied `/auth/google/*`; front-only overlay examples.
- [x] Failures or blocked states are clearly communicated. — Demonstrated: US-097/US-098 vocabulary retained on same-origin hop; config fail-closed messaging.
- [x] Existing completed work is not duplicated or unintentionally changed (ADR-0001 n8n→worker on private API retained; no LinkedIn publication-flag mutation; BL-026 least-privilege intent preserved; BL-034 UI/API split retained). — Demonstrated: n8n still private `:8010`; no publication-flag mutation; UI/API split + private hop.

## BL-036 — Polish Operator Console Shell for Daily Use

**Priority:** P8 — immediate / next (operator 2026-07-28). Follow-up after BL-035 UI polish note.

**Business context:** Authenticated console chrome wastes space (full-width session lecture banner), crowds the header with peer-level actions, and on mobile pushes the calendar below a long metric strip. Operators want calm, app-like shell UX without losing auth honesty or dry-run safety.

**Apply order:** US-100 → US-101 → US-102.

### US-100 — Compact Authenticated Session Chrome

**Status:** **Story accepted** (operator-accepted 2026-08-03). Implemented and live on Authority Manager (OpenSpec archive `2026-07-29-compact-operator-console-session-chrome-us-100`). **BL-036 closed 2026-08-03** with US-101 / US-102.

**Description**

As a content operator, I want authenticated session identity to appear as compact account chrome (not a full-width permanent banner), so that after Google sign-in the calendar remains the primary surface.

**Acceptance criteria**

- [x] When session state is `authenticated`, the UI MUST NOT keep a full-width educational session strip as permanent primary chrome (current long ADR/disclaimer copy is not acceptable as always-on layout).
- [x] Authenticated identity is reachable via compact control (avatar, initials, or equivalent account menu) including clear session / sign-out.
- [x] Brief post-login success feedback MAY use toast or short-lived notice; it MUST dismiss without operator hunting for a close control on a permanent banner.
- [x] Non-happy session states that require action (`anonymous`, `expired`, `forbidden`, `service_unavailable`) remain unmistakable and operator-visible — MUST NOT look like a successful idle session.
- [x] ADR-0001 / “pending ≠ LinkedIn API published” honesty remains available on demand or in diagnostics; it MUST NOT dominate the first viewport after login.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (Google allowlist + operator JWT path, US-040D session vocabulary meanings, n8n API-key path, LinkedIn enablement unchanged).

### US-101 — Collapse Secondary Header Actions Into Menus

**Status:** **Story accepted** (operator-accepted 2026-08-03). Implemented and live on Authority Manager (OpenSpec archive `2026-07-29-collapse-operator-console-secondary-header-menus-us-101`). **BL-036 closed 2026-08-03** with US-100 / US-102.

**Description**

As a content operator, I want secondary console actions grouped into menus, so that the header stays scannable and Week/Month supervision stays primary.

**Acceptance criteria**

- [x] Primary header affordances remain immediately visible: Week/Month, Filters, Refresh, and dry-run vs commit (or an equally clear primary safety control).
- [x] Secondary actions (at minimum Gap settings, Content backlog, Flow B drafts) are reached from an overflow / More / Tools menu (or equivalent), not as a permanent peer row of full-width buttons on mobile.
- [x] Long enablement / publish-guard prose is quiet or on-demand (chip, menu detail, or tooltip) — MUST NOT permanently occupy a large header chunk after login.
- [x] Env badge (UAT/prod pairing) remains visible without requiring the educational session banner from US-100.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (modal capabilities remain reachable; no n8n Execute Command; publication enablement semantics unchanged).

### US-102 — Responsive Operational Metrics for Mobile

**Status:** **Story accepted** (operator-accepted 2026-08-03). Implemented and live on Authority Manager (OpenSpec archive `2026-07-29-responsive-operator-console-mobile-metrics-us-102`). **BL-036 closed 2026-08-03** with US-100 / US-101.

**Description**

As a content operator on a phone, I want the operational count strip to reflow so I can reach the Week/Month calendar without excessive scrolling, so that mobile supervision matches desktop usefulness.

**Acceptance criteria**

- [x] On a narrow viewport, the seven operational count cards MUST NOT force a long vertical gauntlet before Week/Month content (reflow, denser strip, collapsible summary, or equivalent — desktop may keep the current strip).
- [x] Metric focus navigation (tap a count to focus/filter) remains available after the mobile reflow.
- [x] Counts remain honest to US-083 vocabulary (Scheduled ≠ Live on LinkedIn; Live recently ≠ blog Published on blog).
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (count meanings and filter wiring preserved; no publish pipeline changes).

## BL-037 — Make Missed LinkedIn Sends Diagnosable and Current in the Console

**Priority:** P8 — immediate / next (operator 2026-07-28). Driven by due variant skipped for sequence while calendar still showed Scheduled.

**Business context:** Cadence blockers are projected in-console (US-087) with repair paths (US-088/US-089). Sequence / due-but-not-sent skips are enforced by the worker (US-020) but not projected like cadence, so operators cannot diagnose or correct from the console alone. Manual Refresh is the only freshness path today.

**Apply order:** US-103 → US-104 → US-105.

### US-103 — Show Sequence and Due-but-Not-Sent Blockers in the Console

**Status:** **Story accepted** (operator-accepted 2026-08-03). Implemented and live on Authority Manager (OpenSpec archive `2026-07-29-show-sequence-due-but-not-sent-blockers-console-us-103`). **BL-037 closed 2026-08-03** with US-104 / US-105.

**Description**

As a content operator, I want sequence and due-but-not-sent blockers shown proactively on the calendar and event detail (like cadence conflicts), so that I can see why a scheduled LinkedIn item did not send without reading server logs.

**Acceptance criteria**

- [x] Schedule visibility (or an additive projection consumed by the console) surfaces sequence-related send blockers for not-yet-Live LinkedIn items in operator language — analogous to US-087 `cadence_conflict` (distinct code/label from cadence).
- [x] When an earlier same-campaign variant is still awaiting publication (`pending` including ineligible/deferred, or `queued`), later due items MUST show that they would be / are blocked by sequence — MUST NOT look indistinguishable from a healthy Scheduled item that will auto-send.
- [x] EventModal explains the blocker in plain language and names the blocking earlier variant when known (or a stable reason when not).
- [x] Projection MUST NOT claim LinkedIn API published; MUST NOT bypass US-020 guards; MUST NOT invent a second publish pipeline.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (US-087 cadence projection retained; blog vs LinkedIn labels retained; enablement flag not mutated).

### US-104 — Resolve Sequence Blockers From the Console

**Status:** **Story accepted** (operator-accepted 2026-08-03). Implemented and live on Authority Manager (OpenSpec archive `2026-07-29-resolve-sequence-blockers-from-console-us-104`). **BL-037 closed 2026-08-03** with US-103 / US-105.

**Description**

As a content operator, I want clear next actions from the console when sequence blocks a send, so that I can free or publish the blocking variant without SSH or ad-hoc metadata edits.

**Acceptance criteria**

- [x] From a sequence-blocked item (US-103), the operator can navigate to or act on the blocking earlier variant using existing control-center capabilities where eligible (open item, postpone/reschedule, cancel not-yet-Live, publish now) with US-083 dry-run vs real honesty.
- [x] Plain next-step copy states what releases the chain (publish, fail, or cancel the earlier awaiting variant per US-020) and what does not (`publish_now` on the follower alone while the earlier variant still awaits).
- [x] Successful real correction that releases sequence makes the follower eligible again under existing publish-due / auto-queue rules without requiring a remote file edit as the happy path.
- [x] The outcome is visible and understandable to the intended user.
- [x] Failures or blocked states are clearly communicated (including when enablement, OAuth, or cadence still blocks after sequence release).
- [x] Existing completed work is not duplicated or unintentionally changed (reuse cancel/defer/publish-due endpoints; no n8n Execute Command; no silent guard bypass).

### US-105 — Periodically Refresh Console Schedule Data

**Status:** **Story accepted** (operator-accepted 2026-08-03). Implemented, deployed, and live on Authority Manager (OpenSpec archive `2026-07-29-periodically-refresh-console-schedule-data-us-105`; `BUILD_REVISION=a638900…`). **BL-037 closed 2026-08-03** with US-103 / US-104.

**Description**

As a content operator, I want the console to refresh schedule and supervision data periodically while I am signed in, so that due, blocked, deferred, and Live statuses stay current without constant manual Refresh.

**Acceptance criteria**

- [x] While authenticated and the console is open, schedule visibility and pending-supervision (or equivalent store sources) refresh on a documented periodic interval without requiring the operator to press Refresh.
- [x] Refresh MUST pause, skip, or otherwise avoid clobbering an open editor/modal with unsaved operator edits (fail closed toward preserving drafts).
- [x] Auth expiry / forbidden during background refresh surfaces the existing session failure vocabulary; MUST NOT silently keep a mutable-looking UI.
- [x] Manual Refresh remains available; periodic refresh MUST NOT invent a second data SoT or bypass worker auth.
- [x] The outcome is visible and understandable to the intended user (stale vs fresh is not mysterious — e.g. last-updated or quiet refresh indicator acceptable).
- [x] Failures or blocked states are clearly communicated.
- [x] Existing completed work is not duplicated or unintentionally changed (ADR-0001; no publish-due cron owned by the browser; LinkedIn enablement unchanged).

## BL-038 — Modernize Silverman Authority Manager Into a Real Operational Console

**Priority:** P8 — immediate / next sprint (operator 2026-08-03). Coordinated modernization sprint after BL-036 / BL-037 closed.

**Business context:** Authority Manager is reachable publicly with Google auth and has working LinkedIn control-center capabilities, but it still reads like a technical supervision console. It exposes “Campaign”, `campaign_id`, `variant_id`, stale/recovery/session/token concepts inconsistently, hides important work areas in Tools, and does not provide a first-screen operational answer to “what needs my attention now?” The next sprint must turn the UI into a product-quality dark operational console for articles, LinkedIn publications, calendar, AI drafts, backlog, recovery, and system health without rewriting working backend flows.

**Apply order:** US-106 → US-107 → US-108 → US-113 → US-114 → US-115 → US-116 → US-110 → US-109 → US-111 → US-112.

### US-106 — Reframe Navigation and Operator Language

**Status:** Story accepted — operator-accepted 2026-08-05.

**Description**

As a content operator, I want Authority Manager to use editorial and operational language instead of backend campaign jargon, so that I can understand where to go and what each item represents without knowing the internal metadata model.

**Acceptance criteria**

- [ ] The console exposes primary navigation for at least: **Inicio**, **Calendario**, **Artículos**, **LinkedIn**, **Drafts IA**, **Backlog**, and **Sistema**.
- [ ] The existing Week and Month calendar views remain reachable and operational from **Calendario**.
- [ ] Existing LinkedIn publication controls from BL-032 / BL-037 remain reachable from **LinkedIn** and from contextual item details where appropriate.
- [ ] Flow B drafts and editorial backlog are no longer reachable only through a hidden/secondary Tools menu; they have first-class navigation destinations or equally visible work-area entry points.
- [ ] Visible primary labels use **Artículo** for the operator-facing representation of a campaign/blog-post record, **Publicación LinkedIn** for variants, **ID técnico** for `campaign_id`, and **Estado del flujo** for campaign lifecycle state.
- [ ] The term “Campaign” MUST NOT appear as a primary visible label in navigation, page headings, filters, cards, primary buttons, or normal operator-facing empty states.
- [ ] Raw backend identifiers (`campaign_id`, `variant_id`, `publish_state`, `operator_supervision`, etc.) remain available only in diagnostics, advanced details, tooltips, copy-to-debug affordances, or test IDs where implementation requires them.
- [ ] Operator-visible states use plain labels: **Programada**, **En espera de envío**, **Publicada en LinkedIn**, **Publicada en blog**, **Cancelada**, **Fallida**, **Bloqueada**, **Requiere atención**, and **Procesamiento detenido**.
- [ ] Session states remain unmistakable and separate from content/system states: unauthenticated, authenticated, expired session, forbidden, service unavailable.
- [ ] UX: a new operator can identify where to review the calendar, LinkedIn publications, AI drafts, backlog, and system health within 10 seconds on desktop.
- [ ] UX: desktop layout uses app-style navigation and available width; it MUST NOT cram every feature into one crowded header.
- [ ] UX: mobile navigation is touch-friendly and collapsible without hiding critical session/system warnings.
- [ ] UX: long educational/disclaimer text is not permanently dominant in the first viewport; details may live on demand.
- [ ] Visual: dark theme is preserved, with modern spacing, hierarchy, and controls; the result MUST NOT look like a legacy form/table skin.
- [ ] No backend contracts, `campaign_id` format, publication rules, cadence/sequence/density logic, auth topology, n8n workflows, or LinkedIn enablement flags are changed by this story.
- [ ] Evidence includes tests for navigation presence, language replacement on primary surfaces, continued reachability of Calendar/LinkedIn/Drafts IA/Backlog/Sistema, plus desktop and mobile visual walkthrough or screenshots.

### US-107 — Provide an Operational Inicio / Action Inbox

**Status:** Story accepted — operator-accepted 2026-08-05.

**Description**

As a content operator, I want the first screen to show a prioritized action inbox, so that I can immediately see what requires attention before browsing the calendar or raw lists.

**Acceptance criteria**

- [ ] **Inicio** is the default landing area after successful authentication unless a deep link opens a specific item/view.
- [ ] The Action Inbox groups actionable work by severity and type: critical failures, blocked LinkedIn publications, due-but-not-sent/sequence/cadence blockers, stale/incomplete articles, LinkedIn auth/token problems, AI drafts waiting approval, calendar gaps, and hidden critical items caused by filters.
- [ ] Each action item has a plain title, short reason, affected entity label, severity, last observed time when available, and one recommended next step.
- [ ] Each action item links to the most useful destination: publication detail, article detail, Recovery Center, LinkedIn Health, Drafts IA, Backlog, or Calendar day.
- [ ] Empty state is useful: if nothing needs action, it shows the next scheduled publications and confirms system data freshness instead of a blank dashboard.
- [ ] The inbox distinguishes operator session expiry from LinkedIn OAuth/token expiry. It MUST NOT tell the operator a campaign expired when the actual issue is login/session or LinkedIn reauthorization.
- [ ] Action counts must be consistent with existing schedule/pending-supervision/operational data and must not invent new publication truth.
- [ ] Critical items hidden by filters are surfaced from Inicio without requiring the operator to know which filter hides them.
- [ ] UX: the highest-risk item appears first and uses both text and visual severity, not color alone.
- [ ] UX: every action item answers “what happened?” and “what can I do?” without exposing raw error codes as the first sentence.
- [ ] UX: the first viewport on desktop shows the action inbox plus compact system freshness/health summary; on mobile it shows the top urgent items before secondary metrics.
- [ ] UX: dashboard metrics are operational counts, not business-performance analytics; labels must avoid implying reach/engagement unless sourced from real metrics.
- [ ] No background job, browser-owned publish cron, n8n activation, or LinkedIn auto-publish behavior is introduced by this story.
- [ ] Evidence includes automated tests for prioritization, empty state, destination routing, hidden-critical surfacing, session-vs-LinkedIn-expiry wording, and visual walkthrough for dense and empty inbox on desktop/mobile.

### US-108 — Add Article Administration

**Status:** Story accepted — operator-accepted 2026-08-05.

**Description**

As a content operator, I want an Artículos area that represents each campaign as one article/blog-post operation, so that I can manage content progress and linked publications without opening raw campaign metadata.

**Acceptance criteria**

- [ ] **Artículos** lists article records derived from Flow A campaign metadata and related calendar/schedule data using operator labels, not raw campaign terminology.
- [ ] Each article row/card shows at minimum: article title or best available slug-derived title, flow origin when known (Flow A / Flow B-origin), blog status, LinkedIn package/schedule status, number of LinkedIn publications, next scheduled publication, and attention status.
- [ ] Article detail shows the article pipeline timeline: approved/ready, queued, blog handoff/published-on-blog when evidenced, LinkedIn package generated, distribution scheduled, source processed, and failures/recovery state where available.
- [ ] Article detail shows all derived LinkedIn publications grouped under that article with current operator states and next actions.
- [ ] Article detail provides an advanced diagnostics section with `campaign_id`, lifecycle state, source paths, technical evidence, and raw reason codes only after deliberate expansion.
- [ ] Stale/incomplete article states are labeled as **Procesamiento detenido** or **Requiere recuperación**, not “expired campaign.”
- [ ] Actions shown from Article detail are only those backed by existing safe capabilities or explicitly implemented by the story/change: open publications, open calendar slot, open Recovery Center for eligible article, refresh, and view diagnostics.
- [ ] The article list supports search/filter by title, status, origin, attention-required, and date window where data exists.
- [ ] UX: the operator can understand whether the blog is live, whether LinkedIn is live, and what remains to do without reading `flow_a_complete` or `distribution_scheduled`.
- [ ] UX: blog published/live and LinkedIn live are visually and verbally distinct.
- [ ] UX: long IDs/slugs never dominate the row; title and status dominate, ID técnico is secondary.
- [ ] No campaign metadata schema is renamed; no article concept is persisted as a new backend SoT unless a separate additive endpoint/spec requires it.
- [ ] No Flow A re-execution, publish, package, schedule, recovery, or LinkedIn mutation occurs from merely opening/listing articles.
- [ ] Evidence includes tests for article grouping, status vocabulary, diagnostics gating, linked publication association, no-mutation reads, and dense/empty/mobile article views.

### US-113 — Upload and Execute Markdown Article From Authority Manager

**Status:** In progress — implemented (pytest + Vitest); Story accepted pending operator walkthrough (valid preview, ready-only, process-now success, duplicate/invalid rejection, process-now failure → next step).

**Description**

As a content operator, I want to upload one Markdown blog article from Authority Manager and either leave it ready for the next Flow A intake or execute the existing Flow A ready path immediately, so that I can create the blog image, generate the LinkedIn package, and schedule LinkedIn publications by strategy without copying files into the server manually or waiting for the daily folder scan.

**Acceptance criteria**

- [ ] **Artículos** exposes a clear primary action such as **Nuevo artículo** or **Subir Markdown** that opens a controlled upload workflow.
- [ ] The upload workflow accepts exactly one `.md` / Markdown file per submission.
- [ ] The upload workflow rejects images, binary files, non-Markdown extensions, multiple files, empty files, oversized files, invalid text encoding, unsafe filenames, path traversal attempts, and filenames/slugs that cannot be normalized safely.
- [ ] The operator cannot provide an arbitrary server path from the browser. The server chooses the controlled staging or Flow A ready destination.
- [ ] Uploaded content is normalized before validation when safe metadata can be derived from the filename, Markdown body, operator calendar context, or Flow A canonical rules. Missing `layout`, `type`, `language`, `date`, `audience`, `description`, `categories`, `tags`, and `image` MAY be completed before validation; the console preview/result must show what was completed, but operational labels such as “inferido por IA” or “autocompletado” MUST NOT be written into the Markdown, public blog post, LinkedIn package, or LinkedIn publication text.
- [ ] After normalization, uploaded content is validated with the same required article/frontmatter rules used by Flow A ready intake, including title/slug/date requirements where applicable, canonical slug/filename normalization, duplicate detection, and collision checks against ready, queued, processed, error, public blog, calendar/schedule metadata, and known article/campaign records.
- [ ] The first step supports preview/dry-run. Preview shows the normalized filename, inferred title, slug, publication date, target intake location, selected strategy, expected campaign/artículo technical ID when deterministic, and planned LinkedIn variants/schedule when the existing strategy planner can compute it.
- [ ] Preview/dry-run MUST NOT write files, generate images, package LinkedIn variants, mutate schedule/calendar metadata, move source files, publish to the blog, publish to LinkedIn, or update recovery state.
- [ ] The commit step writes the uploaded Markdown only after validation succeeds and records audit metadata with operator/session, original filename, normalized filename, content hash, selected mode, dry-run/commit mode, timestamp, and resulting article/campaign ID when created.
- [ ] The workflow provides two explicit modes: **Dejar en ready / próxima corrida** and **Procesar ahora**.
- [ ] **Dejar en ready / próxima corrida** writes the validated Markdown to the existing Flow A ready intake location so it can be picked up by the scheduled n8n/Flow A folder process. The UI explains that the existing daily check is still responsible for execution.
- [ ] Markdown written by **Dejar en ready / próxima corrida** remains readable from the host/operator environment and Flow A diagnostics; upload implementation MUST NOT leave operator-invisible `0600` files on the bind mount.
- [ ] **Procesar ahora** invokes the same backend Flow A ready processing path used for files already in ready, preferably the existing `complete_flow_a_ready_path` orchestration or an equivalent shared worker service. It MUST NOT implement a second parser, scheduler, image-generation pipeline, or browser-owned worker.
- [ ] **Procesar ahora** performs the existing Flow A sequence: validate article, generate the blog image using the existing configured image provider/path, run blog handoff/publication behavior according to current Flow A flags, generate the LinkedIn package, schedule LinkedIn publications according to the configured strategy, move source through the existing processed/error lifecycle, and refresh article/calendar metadata.
- [ ] If **Procesar ahora** is interrupted after blog publication or after writing some LinkedIn draft artifacts, retry/recovery continues from the existing Flow A campaign instead of treating the article as a new ready item. Valid orphan LinkedIn draft artifacts may be reused only when they belong to canonical requested variants, are readable, match the same campaign/source, and contain the public article URL exactly once; otherwise the system fails closed with a clear recovery/collision reason.
- [ ] Uploaded images are not accepted in this story. The operator is not required to provide `image` frontmatter in console upload; the worker may set the canonical Flow A image path, and hero/social image generation must use the same automatic image-generation behavior already used by Flow A.
- [ ] This story does not publish directly to LinkedIn. It may generate and schedule LinkedIn publications, but real LinkedIn sending remains controlled by the existing due-publication path, cadence/density/sequence rules, LinkedIn OAuth state, and publication enablement guards.
- [ ] The workflow respects global dry-run/commit semantics. If the console is in dry-run mode, the mutating action defaults to preview and requires an explicit commit affordance before changing files or metadata.
- [ ] Repeated submissions of the same file/content are idempotent or rejected with a clear duplicate/collision message. A browser refresh/retry after upload must not create duplicate articles or duplicate LinkedIn schedules.
- [ ] The backend enforces single-flight protection for the same normalized article/slug so two operators or repeated clicks cannot process the same upload concurrently.
- [ ] Errors are actionable and operator-facing: invalid Markdown/frontmatter that remains invalid after safe metadata completion, duplicate slug, image generation unavailable, public blog repository/handoff unavailable, strategy cannot find feasible LinkedIn slots, Flow A execution already in progress, authentication/session failure, and unexpected backend failure.
- [ ] Editorial placeholder validation blocks explicit pending-work markers such as `TODO`, `FIXME`, `TBD`, uppercase `PLACEHOLDER`, or bracketed placeholder markers, but does not reject ordinary lowercase prose such as “a placeholder pretending to be a design decision.”
- [ ] Error messages must not expose secrets, raw stack traces, local absolute filesystem paths as primary copy, or implementation-only environment values. Technical details may be available only in diagnostics.
- [ ] After a successful **Procesar ahora**, the UI shows a progress/result timeline and offers direct navigation to the created Article detail, Calendar day/month, generated LinkedIn publications, and Recovery Center if execution ends incomplete or blocked.
- [ ] After a successful **Dejar en ready / próxima corrida**, the UI shows the ready/intake status, expected next scheduled scan when known, and a link to the Article/diagnostic record if one exists.
- [ ] Action Inbox and Artículos refresh after upload/execute so the new or affected article is visible without a full page reload.
- [ ] UX: the upload control is touch-friendly on mobile, works with keyboard navigation on desktop, and avoids horizontal scrolling on common phone widths.
- [ ] UX: the workflow is a short stepper or modal/page with plain decisions: choose file, preview validation, choose mode, confirm commit, observe result.
- [ ] UX: the copy must make the difference between **ready for next run**, **processed now**, **scheduled on LinkedIn**, and **published live on LinkedIn** unmistakable.
- [ ] UX: progress states show what is happening now and what remains, without requiring the operator to read n8n logs or server filenames.
- [ ] Security/auth: the endpoint is protected by the same Authority Manager authentication/authorization model as other mutating console actions and must be ready for public-URL operation behind Google auth.
- [ ] Security/auth: upload size, extension, MIME sniffing where practical, content encoding, path normalization, and temporary file cleanup are enforced server-side, not only in the browser.
- [ ] Implementation preserves existing backend contracts, n8n workflow contracts, cadence/density/sequence logic, Flow B behavior, Recovery Center taxonomy, and LinkedIn enablement semantics.
- [ ] Implementation does not add n8n Execute Command, expose worker internals publicly, require SSH/manual filesystem copy, or require the operator to understand `campaign_id` before uploading.
- [ ] Evidence includes backend tests for multipart upload validation, dry-run no-mutation, ready-only commit, process-now orchestration with mocked Flow A/image/scheduler dependencies, interrupted process-now recovery of valid orphan LinkedIn draft artifacts, duplicate/idempotency, path traversal rejection, image/non-md rejection, auth failure, and no direct LinkedIn publish.
- [ ] Evidence includes frontend tests for the upload workflow, preview/commit modes, progress/result states, actionable errors, Artículos/Action Inbox refresh, mobile layout, and keyboard-accessible controls.
- [ ] Evidence includes OpenSpec validation and an operator walkthrough showing: valid `.md` preview, ready-only commit, process-now success, duplicate rejection, invalid file rejection, and a process-now failure that routes to a useful next step.

### US-114 — Redesign Authority Manager for Clear Responsive Operations

**Status:** **Story accepted** — operator-accepted 2026-08-12. OpenSpec archive `2026-08-12-redesign-authority-manager-clear-responsive-operations-us-114`.

**Description**

As a content operator, I want Authority Manager to feel like a modern operational product instead of a technical control panel, so that from laptop or phone I can quickly understand what is happening, identify the most important problem, and take the correct next action without reading backend terms, raw diagnostics, or ambiguous error messages.

**Scope**

This story is a UX/product redesign of the existing Authority Manager surfaces. It includes Inicio, Artículos, the US-113 Markdown upload/process-now workflow, Calendar, LinkedIn Health, Recovery Center, Drafts IA, Backlog, event/publication details, modals/drawers, empty states, error states, and responsive behavior. It may refactor frontend components and copy, and may add narrow read-only/supporting fields or existing-endpoint wiring when required for operator clarity, but it must preserve operational rules.

**Acceptance criteria**

- [ ] The redesign preserves dark theme and modernizes the visual system with consistent spacing, typography hierarchy, badges, chips, segmented controls, status indicators, modals/drawers, progress/timeline components, and responsive layout primitives.
- [ ] The console uses clear content chunks/sections per surface: high-level status, urgent problems, planned work, details, actions, and diagnostics. A screen must not read as one long technical dump.
- [ ] Every primary operational message follows a consistent structure: **Qué pasó**, **Por qué importa**, **Qué hacer ahora**, and, when relevant, **Qué no hará el sistema automáticamente**.
- [ ] Technical diagnostics are available on demand but are visually secondary. Raw IDs, raw paths, backend field names, stack traces, and JSON-like payloads must not dominate the first view of any operational problem.
- [ ] Severity vocabulary is consistent across the console: **Crítico**, **Requiere atención**, **Bloqueado**, **En espera**, **Listo**, **Procesando**, **Programado**, **Publicado**, **Fallido**, and **Sin acción requerida**.
- [ ] Severity is communicated with text, iconography, badges, and layout priority, not color alone.
- [ ] Inicio becomes an operator command center: top urgent items, next scheduled work, LinkedIn readiness, upload/process shortcuts, recovery needs, drafts/backlog attention, freshness, and system warnings are scannable in the first viewport on desktop.
- [ ] Inicio mobile view shows the most urgent operational items before secondary metrics, with large touch targets and no horizontal scrolling.
- [ ] Artículos list and detail prioritize article title, state, next action, blog status, LinkedIn schedule/live status, and attention reason. Technical ID remains available only as secondary/diagnostic information.
- [ ] The US-113 **Subir Markdown** flow is redesigned as a clear modern stepper or focused modal/page: choose file, preview validation, choose ready-only vs process-now, confirm commit, observe result.
- [ ] US-113 upload messages clearly distinguish **archivo validado**, **dejado en ready**, **procesado ahora**, **imagen generada**, **publicación de blog preparada/publicada según Flow A**, **LinkedIn programado**, and **LinkedIn publicado en vivo**.
- [ ] US-113 upload errors are plain and actionable: invalid Markdown, duplicate article/slug, image-generation unavailable, Flow A busy, no feasible schedule slot, blog handoff unavailable, auth/session problem, and unexpected failure. Each error includes the next safe action.
- [ ] Calendar preserves Month and Week views, but improves scanability with clearer day density, selected-day agenda, channel badges, state chips, and contextual actions in detail panels rather than overloading calendar cells.
- [ ] Calendar must make local date/time obvious enough to avoid UTC confusion, especially when scheduling from mobile.
- [ ] Publication/Event details use a modal/drawer layout with a concise header, state badge, evidence summary, primary action, secondary actions, and advanced diagnostics. Long explanatory text must be chunked and collapsible.
- [ ] Sequence/cadence/density blockers must explain the blocking item, affected publication, why the action is blocked, and the exact next step to unblock it.
- [ ] Failed LinkedIn publication details must show the exact attempted draft text, public blog URL, failed-at time/error evidence, recovery classification, and manual confirmation required before requeue when LinkedIn API evidence is uncertain. The UI must not require the operator to guess what to search for on LinkedIn.
- [ ] Failed LinkedIn recovery must explicitly avoid scraping and must not depend on unavailable `r_member_social`; when automatic read verification is unavailable, the console must provide copyable evidence and require operator attestation before requeue.
- [ ] Requeue from a failed LinkedIn publication must use the existing `/queue-linkedin-publication` recovery contract and preserve retry/recovery evidence. The UI must propose a future recovery schedule using visible calendar capacity/preferred operating windows, but the operator must be able to accept that proposal or choose a different local date/time. When the operator selects a new recovery time, the calendar-visible schedule must move to that new time after a real requeue.
- [ ] LinkedIn Health separates operator session, LinkedIn OAuth/token, publish guard, member identity, permissions, and API publish failures. It must not describe OAuth/token problems as article/campaign expiration.
- [ ] Recovery Center presents each stuck/incomplete article as a decision card: what is stuck, current risk, recommended action, dry-run/commit mode, expected result, and when manual intervention is required.
- [ ] Drafts IA and Backlog remain first-class areas and use compact list/detail layouts suited to repeated work, not marketing-style sections or giant cards.
- [ ] Empty states are useful and specific. They must explain whether there is truly no work, whether filters hid items, whether data is stale, or whether setup/auth is missing.
- [ ] Loading states use skeletons/progress indicators appropriate to each surface and do not cause layout jumps that hide controls on mobile.
- [ ] Destructive or irreversible actions use confirmation modals with stronger copy, explicit target naming, and dry-run/commit honesty where applicable.
- [ ] Routine actions use lightweight buttons, menus, or inline controls and must not require excessive confirmations.
- [ ] The visual system avoids legacy table/form appearance. Dense data may use tables only when the data benefits from columns and the table is responsive or transforms cleanly on mobile.
- [ ] Desktop layout uses available width with meaningful split panes, side panels, and detail regions; it must not leave the main operational content squeezed into a narrow column.
- [ ] Mobile layout uses a compact navigation pattern, bottom sheets/drawers where appropriate, touch targets of at least 44px height, readable text, and no required horizontal scrolling.
- [ ] All primary workflows remain keyboard accessible: navigation, filters, opening details, upload stepper, modal close/confirm, and primary actions.
- [ ] The UI remains usable at common viewports: mobile 390px wide, tablet, laptop, and wide desktop.
- [ ] Copy is primarily Spanish operator language. English backend terms may appear only in diagnostics, code/test IDs, or when quoting an immutable system field.
- [ ] The redesign must not introduce a new publication pipeline, browser-owned schedulers, direct LinkedIn publish paths, Flow A/Flow B rule changes, n8n Execute Command, public worker exposure, scraping, or a dependency on unavailable LinkedIn read permissions.
- [ ] Existing capabilities from US-106–US-113 remain reachable and functionally equivalent unless this story explicitly improves only their presentation/interaction.
- [ ] Evidence includes frontend tests for navigation reachability, critical message vocabulary, severity badges, upload stepper clarity, event modal/drawer structure, responsive behavior, and no primary “Campaign” terminology.
- [ ] Evidence includes screenshot or Playwright visual walkthroughs for desktop and mobile covering Inicio, Artículos, US-113 upload/process result, Calendar month/detail, LinkedIn Health, Recovery Center, Drafts IA, Backlog, empty state, and at least one blocker/error state.
- [ ] Evidence includes `openspec validate --specs --strict` and a short operator acceptance walkthrough proving that a non-developer can answer: what needs attention, what is scheduled, what failed, what can be fixed now, and what remains outside console automation.

### US-115 — Repair Blocked LinkedIn Campaign Schedule From Authority Manager

**Status:** **Story accepted** — operator-accepted 2026-08-12. OpenSpec archive `2026-08-12-repair-blocked-linkedin-campaign-schedule-us-115`. Evidence: backend pytest `tests/test_linkedin_campaign_schedule_repair.py`; frontend Vitest `us115.repair-campaign-schedule.test.ts` and `us099.front-only-private-hop.test.tsx`; `npm run build`; `openspec validate repair-blocked-linkedin-campaign-schedule-us-115 --strict`; `openspec validate --specs --strict`; LAN deploy 2026-08-12 `BUILD_REVISION=1786541857`, worker verification `OVERALL: PASS`, OpenAPI exposes `/repair-linkedin-campaign-schedule`, and separated UI private-hop POST returns worker auth `401` instead of nginx `405`.

**Description**

As a content operator, I want a **Reparar programación** action for a blocked LinkedIn publication/article, so that the console can reorganize the remaining publications in the campaign according to the approved strategy instead of making me manually resolve stale deferrals, sequence blockers, and cadence conflicts one publication at a time.

**Acceptance criteria**

- [ ] Calendar/Event details offer **Reparar programación** for LinkedIn publications that belong to a campaign with sequence/cadence/deferred blockers or multiple awaiting variants.
- [ ] The action is separate from **Publish now** and explains that repair changes future schedule metadata but does not publish anything to LinkedIn immediately.
- [ ] Repair is available only to authenticated sessions with mutation permission; read-only/expired sessions show a clear blocked reason and do not call the mutation endpoint.
- [ ] The backend exposes an authenticated repair endpoint with `dry_run=true` by default and `dry_run=false` for real apply.
- [ ] Preview/dry-run analyzes one Flow A campaign and returns a complete plan without mutating files, metadata, LinkedIn state, Git, n8n, DeepSeek, or ComfyUI.
- [ ] The plan keeps already `published` variants unchanged and preserves all LinkedIn evidence/URNs.
- [ ] The plan does not silently repair `failed` variants; failed publications are listed as requiring the existing failed-publication recovery path.
- [ ] Cancelled variants are skipped/carried and not reopened by schedule repair.
- [ ] Eligible `pending` and `queued` variants are ordered by canonical audience sequence and replanned with existing approved cadence/density/window feasibility helpers.
- [ ] Real apply is all-or-nothing for the campaign: if any selected eligible variant cannot be placed in a feasible slot, no metadata is written.
- [ ] For moved `pending` variants, real apply updates `scheduled_at_utc` and clears stale auto-queue exclusions caused by previous defer/replan actions so automatic publish can proceed when the new time is due.
- [ ] For moved `queued` variants, real apply updates both `scheduled_at_utc` and `publish_after_utc`.
- [ ] Real apply does not change any variant to `queued`, `published`, `failed`, or `cancelled`; publication still happens only through the existing publish-due path.
- [ ] Every real repair writes append-only audit context: action `repair_campaign_schedule`, repair timestamp, previous/new schedule, actor, source, reason, and blocker/plan context.
- [ ] Audit metadata and HTTP responses do not expose tokens, secrets, raw LinkedIn API bodies, or LinkedIn draft body text.
- [ ] The UI preview shows each affected publication with current local time, proposed local time, outcome, and skipped/blocked reason.
- [ ] The UI groups untouched failed/cancelled/published items clearly under “No se tocará” or equivalent.
- [ ] Real apply requires explicit confirmation naming the article/campaign and number of publications to move.
- [ ] After real success, the console refreshes schedule visibility/action inbox and shows a success toast that says schedules changed and LinkedIn was not published now.
- [ ] Failure messages explain what happened, why it matters, and what to do next; the UI must not claim the campaign was repaired or published if apply fails.
- [ ] Implementation does not bypass sequence/cadence guards, create a publish-now override, introduce scraping, depend on LinkedIn read permissions, expose the worker API publicly, add n8n Execute Command, or create a second scheduler.
- [ ] Evidence includes backend tests for preview, apply, dry-run no mutation, failed/cancelled exclusions, queued alignment, stale supervision release, no partial mutation on infeasible plan, and no direct publish.
- [ ] Evidence includes frontend tests for action visibility, preview clarity, confirmation/apply, mutation-permission gating, and refresh/toast after success.
- [ ] Evidence includes OpenSpec validation and an operator walkthrough using a campaign where a later publication is blocked by an earlier pending/deferred variant.

### US-116 — Compact Spanish Operator Console UX

**Status:** Implemented and deployed — OpenSpec archive `2026-08-12-compact-spanish-operator-console-ux-us-116`; Story accepted — operator-accepted 2026-08-12.

**Description**

As a content operator, I want Authority Manager to use a compact Spanish-first interface with less always-visible explanatory text, so that I can operate the system from laptop or mobile without feeling overwhelmed by mixed language, oversized buttons, or diagnostic prose.

**Scope**

This story refines the existing BL-038 console UX after US-114 and US-115. It focuses on primary chrome, Inicio, operational messages, control sizing, progressive disclosure, and responsive density. It must preserve all existing backend contracts and business rules. Publication in X/Twitter and effectiveness analytics are explicitly future capabilities, not part of this story.

**Acceptance criteria**

- [x] Primary operator-facing chrome is Spanish-first: **Actualizar**, **Filtros**, **Herramientas**, **Vista previa**, **Aplicar cambios**, **Iniciar sesión**, **Cerrar sesión**, **Cerrar**, and equivalent Spanish labels replace visible `Refresh`, `Tools`, `Dry-run`, `Commit`, `Sign in`, `Close`, and `Clear session` language in routine UI.
- [x] English backend terms may appear only in diagnostics, immutable API fields, code/test identifiers, or quoted external error details.
- [x] Product branding may retain **Silverman**, but workflow labels and operator guidance must be Spanish.
- [x] Inicio first viewport behaves as a dense cockpit: one top priority or calm state, concise freshness/session state, compact quick actions, compact operational counts, and a scannable action list.
- [x] Inicio does not repeat long explanatory prose for every row. Each action row shows severity, title, concise context, and next action; deeper explanation remains available through opening the item or an expandable detail.
- [x] Operational messages prioritize **qué pasó** and **qué hacer ahora** in the default view. **Por qué importa**, **qué no hará el sistema automáticamente**, raw reasons, IDs, and diagnostics are collapsed or visually secondary by default.
- [x] Progressive disclosure never mutates data and never calls backend endpoints merely by expanding/collapsing detail.
- [x] Desktop header controls and Inicio quick actions use compact tool-style sizing and do not dominate the page.
- [x] Mobile controls remain touch-safe with at least 44px height and no required horizontal scrolling for primary workflows.
- [x] Only one primary action per surface receives primary visual weight; secondary actions use compact secondary buttons, menus, or inline controls.
- [x] The layout continues to use dark theme and the existing React + TypeScript + Vite separated UI stack.
- [x] Existing capabilities from US-106 through US-115 remain reachable and functionally equivalent unless this story changes only their presentation.
- [x] The story does not add backend endpoints, Flow A/Flow B changes, schedule/cadence/sequence rule changes, browser-owned schedulers, direct LinkedIn publish bypasses, scraping, public worker API exposure, n8n Execute Command, X/Twitter publishing, or effectiveness analytics dashboards.
- [x] Evidence includes focused frontend tests for Spanish shell labels, compact/progressive operational messages, dense Inicio rows, and preservation of existing action reachability.
- [x] Evidence includes full frontend Vitest suite, `npm run build`, `openspec validate compact-spanish-operator-console-ux-us-116 --strict`, `openspec validate --specs --strict`, and LAN deploy for operator walkthrough. Story accepted by operator on 2026-08-12 after deployed console walkthrough.

### US-109 — Expose Recovery Center for Stuck or Incomplete Articles

**Status:** Story accepted — operator-accepted 2026-08-05.

**Description**

As a content operator, I want a Recovery Center for articles whose processing is incomplete, stale, blocked, or inconsistent, so that I can inspect and safely recover them from the console instead of using SSH, scripts, or raw JSON edits.

**Acceptance criteria**

- [ ] **Sistema** or a dedicated **Recovery Center** area lists articles/campaigns that existing worker data classifies as incomplete, stale, retryable, repair-required, requeue-required, active non-stale processing, manual-intervention-required, or recovery-cancelled.
- [ ] Recovery list uses operator labels: **Procesamiento detenido**, **Reintento disponible**, **Reparación requerida**, **Requiere reencolar**, **En proceso**, **Intervención manual requerida**, **Recuperación cancelada**.
- [ ] Inspect action calls the existing incomplete-campaign recovery inspect capability and displays last valid stage, recommended recovery action, reason, summary, next stage when known, and recent attempts.
- [ ] Mutating recovery actions are explicit, confirmation-gated, and default to preview/dry-run when global dry-run is active: resume, repair, clear stale execution claim when eligible, and cancel recovery.
- [ ] The UI must refuse or hide unsafe actions when the backend reports non-stale processing, ambiguous evidence, cancelled recovery, or ineligible state; it must explain the next safe step.
- [ ] The UI must show dry-run vs commit clearly before and after every mutating recovery operation.
- [ ] Recovery attempts history is visible after inspect and after mutations, with newest attempts readable and technical fields secondary.
- [ ] Recovery Center must not invent stage success, move files directly from the browser, edit raw JSON, bypass recovery cancellation, or bypass existing claim/stale/idempotency rules.
- [ ] Successful recovery mutation refreshes Action Inbox, Article detail, Calendar/LinkedIn views where affected, and System health without requiring a full page reload.
- [ ] UX: each recovery item must answer: affected article, why it is stuck, risk level, recommended action, and what will happen if committed.
- [ ] UX: destructive or irreversible recovery choices use stronger confirmation language than routine refresh/resume.
- [ ] UX: “stale” appears only in advanced technical details; primary copy says processing is stopped/delayed and whether it is recoverable.
- [ ] No new recovery taxonomy is introduced; use existing BL-012 / flow-a operational queue vocabulary.
- [ ] Evidence includes backend/API contract tests if new aggregation endpoints are added, frontend tests for each recovery class/action, dry-run/commit confirmation tests, blocked-action tests, and operator walkthrough with at least one retryable and one blocked fixture.

### US-110 — Add LinkedIn Health and Publication Readiness

**Status:** Story accepted — operator-accepted 2026-08-05.

**Description**

As a content operator, I want a LinkedIn Health area that separates LinkedIn connection/publication readiness from my console session and from article state, so that I know whether scheduled publications can actually go live and what to fix when they cannot.

**Acceptance criteria**

- [ ] **Sistema** or **LinkedIn** exposes a clear LinkedIn Health panel with OAuth/token status, member identity status, required scopes/status when available, publish guard state, last successful API publication when available, and current blockers.
- [ ] The panel distinguishes: operator session expired, LinkedIn access token expired, refresh token missing/expired, OAuth reauthorization required, publication guard disabled, insufficient permission, missing member URN, and LinkedIn API/publish failures.
- [ ] If reauthorization is required, the UI provides a clear **Reconectar LinkedIn** or equivalent action/path when supported by existing OAuth endpoints; if not implemented, it provides a precise next step without pretending the console fixed it.
- [ ] The panel explains publish guard state in operator terms: **Publicación automática/API habilitada** vs **Publicación API deshabilitada**, without implying scheduled/pending items are already live.
- [ ] LinkedIn Health links affected blocked/failed publications and Action Inbox items.
- [ ] LinkedIn Health must not mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` unless a separate explicit US implements a secure operator setting for that flag; this story is read-only except OAuth start/logout/reauth flows that already exist or are explicitly added.
- [ ] Token cleartext, client secrets, refresh tokens, API keys, or sensitive OAuth payloads MUST NOT render in the UI, logs, tests, docs, or error banners.
- [ ] UX: LinkedIn Health copy must not use “campaign expired” for token or OAuth issues.
- [ ] UX: health status uses concise cards/rows with clear severity and next step, not raw JSON or long diagnostic paragraphs.
- [ ] UX: mobile presentation keeps the primary status and reauth action above technical details.
- [ ] Evidence includes tests for each health status vocabulary, no-secret rendering, operator-session-vs-LinkedIn-expiry distinction, link-out to affected publications, and visual walkthrough for healthy, reauth-required, and guard-disabled states.

### US-111 — Improve Calendar as an Operational Planning Surface

**Status:** Story accepted — operator-accepted 2026-08-05.

**Description**

As a content operator, I want the calendar to work as a real planning and control surface for blog and LinkedIn work, so that I can see what will happen each day, inspect a day agenda, and adjust eligible publications without losing context.

**Acceptance criteria**

- [x] Existing Month and Week views continue to coexist and remain reachable from **Calendario**. — Demonstrated: Vitest `us111.calendar-planning-surface.test.tsx` Month/Week under Calendario.
- [x] Month view supports selecting a day and showing a side agenda or bottom sheet listing that day’s blog and LinkedIn items in chronological/operator-useful order. — Demonstrated: SelectedDayAgenda from day select / “+N more”.
- [x] Week view remains useful for near-term operation and must not regress current chip interactions, density cues, sequence/cadence warnings, or event modal access. — Demonstrated: Week chips → EventModal preserved; regression suites pass.
- [x] Calendar items clearly distinguish channel and state: blog item, LinkedIn scheduled, LinkedIn waiting to send, LinkedIn live, failed, blocked, cancelled, deferred, and draft/backlog placeholders only when supported. — Demonstrated: Blog/LinkedIn channel labels + Spanish state pills on chips/agenda; no invented draft placeholders.
- [x] From a calendar item, the operator can open the relevant Publication detail or Article detail and perform eligible existing actions: reschedule, cancel, reopen, publish now, open blocker, or open recovery/health when relevant. — Demonstrated: EventModal + Abrir Artículo / Recovery / Health destinations; ScheduleEditor dry-run path.
- [x] Calendar density warnings continue to use authoritative schedule data and must not be hidden by filters without a visible cue for hidden critical issues. — Demonstrated: unfiltered density cues + hidden-critical banner/status.
- [x] Calendar must show local operator date/time (`America/Bogota` unless configured otherwise) clearly enough to avoid UTC confusion. — Demonstrated: agenda local-time rows + timezone cue (US-040I helpers).
- [x] Rescheduling from the calendar preserves US-083 dry-run vs commit honesty and US-084/US-088/US-089 cadence/density/shift-forward rules. — Demonstrated: ScheduleEditor dry-run default from calendar EventModal; existing worker APIs only.
- [x] Calendar empty states explain whether there is truly no schedule or whether filters hid items. — Demonstrated: agenda empty vs filter-hidden + clear filters.
- [x] UX: month cells remain readable at realistic density and do not become tiny unreadable text blocks; selected-day agenda carries details. — Demonstrated: +N more → agenda; compact chips.
- [x] UX: on mobile, selected-day agenda uses a bottom sheet/drawer pattern with touch-friendly actions; month grid remains navigable. — Demonstrated: CSS mobile sheet pattern; Vitest coverage of agenda open.
- [x] UX: quick actions must not overload event chips; primary chip action opens details, secondary actions live in detail/agenda. — Demonstrated: chip → EventModal; secondary in agenda/EventModal.
- [x] No drag-and-drop is required unless explicitly implemented with keyboard/touch fallback and existing scheduling guardrails; if omitted, the UI must still provide efficient reschedule controls. — Demonstrated: no DnD; ScheduleEditor reschedule retained.
- [x] No new scheduler/publish logic is introduced in the frontend; backend remains source of truth. — Demonstrated: no new worker routes; existing schedule-visibility + mutation endpoints.
- [ ] Evidence includes tests for month/week coexistence, selected-day agenda, item state labels, local time, hidden critical cue, reschedule guardrails, empty/filter states, and desktop/mobile visual walkthroughs. — Vitest complete; desktop/mobile visual walkthrough still required for Story accepted.

### US-112 — Promote Drafts IA and Backlog Into First-Class Work Areas

**Status:** **Story accepted** (operator-accepted 2026-08-05). OpenSpec archive `2026-08-04-promote-drafts-ia-and-backlog-first-class-work-areas-us-112`; deployed LAN `192.168.0.194:8011`.

**Description**

As a content operator, I want AI drafts and editorial backlog to be first-class areas in Authority Manager, so that planning and approval work are not buried in a tools menu and can be managed alongside the publication calendar.

**Acceptance criteria**

- [x] **Drafts IA** is a first-class navigation destination or work area showing pending Flow B blog drafts with title/topic, origin/gap context when available, image presence, approval status, and next action. — Demonstrated: `DraftsIaWorkArea`; Vitest `us112.*` / `us080.*`.
- [x] Draft detail supports existing safe actions: preview draft, approve/reject, promote approved draft to ready when eligible, and open related calendar/gap context when available. — Demonstrated: existing pending-approval endpoints; calendar link navigation-only.
- [x] Drafts IA clearly communicates that approving/promoting the blog is the mandatory Flow B human gate; it MUST NOT imply a second mandatory LinkedIn review gate after promotion. — Demonstrated: scope note + Vitest human-gate assertions.
- [x] **Backlog** is a first-class navigation destination or work area showing editorial backlog items with priority, rank, dependencies, status, target date, audience/objective/format fields, and planning notes where available. — Demonstrated: `BacklogWorkArea`; Vitest `us112.*` / `us049.*` / `us050.*`.
- [x] Backlog workflows preserve existing capabilities: create/update, dependency validation, reorder/rank changes, and filtering by status/priority/date where useful. — Demonstrated: existing backlog HTTP + client-side filters.
- [x] Drafts and Backlog can link to calendar planning context where data exists, but they MUST NOT auto-mutate Flow B discovery, draft generation, Flow A scheduling, or LinkedIn publication without explicit operator action and existing backend support. — Demonstrated: navigation-only calendar links.
- [x] Gap settings may remain in **Sistema** or settings, but Drafts IA and Backlog must not depend on the operator discovering a generic Tools overflow menu. — Demonstrated: primary nav work areas; Gap settings remain Tools/Sistema.
- [x] UX: Drafts IA and Backlog each have purposeful empty states with next safe step, not generic “no data.” — Demonstrated: Vitest empty-state coverage.
- [x] UX: list/detail patterns use modern dense admin design, not oversized modal-only experiences that make routine work feel temporary. — Demonstrated: work areas replace modal-primary path.
- [x] UX: mobile flows allow reading a draft/backlog item and taking primary action without horizontal scrolling or cramped buttons. — Demonstrated: mobile list/detail swap + full-width primary actions CSS; Vitest primary-action class coverage.
- [x] No existing Flow B or backlog backend contract is broken; no new mandatory dependency from Flow B discovery/draft/gap-trigger to backlog is introduced. — Demonstrated: no new worker routes; frontend-only work areas.
- [x] Evidence includes tests that Drafts IA and Backlog are reachable from primary navigation, existing approve/reject/promote and backlog create/update/reorder still work, empty states are clear, and mobile/desktop walkthroughs cover both areas. — Vitest complete; operator desktop/mobile walkthrough accepted 2026-08-05.

## BL-039 — Publish Article Derivatives to X From Authority Manager

### US-117 — Add Buffer-backed X Publication Channel for Flow A Articles

**Status:** Implemented locally — OpenSpec proposal `add-x-publication-channel-us-117` active; pending deploy/operator validation with real Buffer configuration. Local scope includes backend X generation/schedule/publish/recovery/edit endpoints, Buffer fail-closed provider integration, X schedule visibility, Calendar/Article/Event/System UI surfaces, Action Inbox visibility for X blocked/failed/due items, inline generated X draft text editing before publish/retry, and focused tests/build. Remaining before Story accepted: deploy with safe Buffer env configuration and real Buffer/X publish walkthrough.

**Description**

As a content operator, I want Authority Manager to generate, schedule, publish through Buffer, and recover X/Twitter posts derived from a Flow A article, so that every published blog post can be distributed on X with traceable evidence and operator control without copying content manually, storing the schedule in Buffer, or confusing X state with LinkedIn state.

**Scope**

This story introduces X as a separate publication channel using Buffer as the v1 publication provider. It may reuse existing article metadata, public blog URL, schedule visibility concepts, operator auth/session model, image-generation workflow/provider, and console UX primitives. It must add X-specific draft, Silverman-owned schedule, Buffer publish, credential/guard, evidence, retry/recovery, generated image, and calendar status semantics. It must not add a mandatory approval gate beyond the article/blog approval or Flow A article readiness already required upstream. It must not reuse LinkedIn OAuth, LinkedIn variant IDs, LinkedIn publication evidence, Buffer's scheduled queue as the source of truth, or LinkedIn-specific sequence/cadence rules as if they were X rules.

**Acceptance criteria**

- [ ] The system defines a first-class X channel model with X post IDs, article/campaign association, draft text, generated image reference, schedule time, state, Buffer provider evidence, X published URL/evidence when available, retry history, and audit metadata separate from LinkedIn variant metadata.
- [ ] X states are explicit and operator-readable: **Borrador X**, **Programado en X**, **En cola X**, **Publicado en X**, **Fallido en X**, **Cancelado en X**, and **Bloqueado X**. A separate **Pendiente de aprobación** state must not be required for normal Flow A-derived X publication.
- [ ] The backend generates exactly 4 X-ready draft posts by default from an existing Flow A article using the article title, summary/body context, canonical public URL, and approved X prompt/strategy.
- [ ] Public X drafts are English-only and article-grounded. The worker rejects detectable Spanish/spanglish, generic engagement bait, duplicate boilerplate, or posts without a concrete architectural claim before scheduling or publication.
- [ ] Each generated X post receives its own generated image using the same configured Silverman image-generation workflow/provider family used for current article/social image generation. The system must not search for, scrape, download, or select existing stock images in this story.
- [ ] The 4 generated images must be visually distinct enough that X posts for the same article do not all reuse the same image. The system stores which image belongs to which X post. If the image provider times out or is unavailable after the blog article is already published, the system may schedule X posts with the article's public blog image as an explicit operational fallback (`x_image_fallback_blog_image`) so the distribution is visible and recoverable; this fallback must be marked in metadata and must not be presented as four successfully generated unique images.
- [ ] Generated X images must be made publicly readable before Buffer receives a real publish request. The preferred production path is a dedicated MinIO bucket `silverman-x-public` served through the read-only `x-assets.silverman.pro` gateway on host port `8012`, with URLs shaped as `/x/{campaign_id}/{x_post_id}.png`.
- [ ] The X public image gateway may expose only `GET`/`HEAD` image reads for normalized generated X asset paths. It must not list buckets/objects, must not expose MinIO directly, must not expose the worker API/operator UI, and must not require Google auth, cookies, API keys, or LAN access for Buffer to read the image.
- [ ] If an X image cannot be made publicly readable or the public image URL is unavailable/non-image at publish time, the X publish attempt fails with an X public asset error. It must not be described as a LinkedIn/OAuth/blog failure, and it must not mark the post as published in X.
- [ ] Generated X drafts respect X length limits after URL handling and include the public article URL exactly once unless the strategy explicitly marks a no-link draft.
- [ ] Generated X drafts avoid LinkedIn-specific language, audiences, calls to action, hashtags, and formatting unless the strategy explicitly shares safe cross-channel wording.
- [ ] Draft/image generation supports preview/dry-run. Preview does not write X metadata, schedule, publish, call Buffer, call X, mutate LinkedIn, mutate blog files, or move article lifecycle state.
- [ ] Real draft generation is idempotent for the same article/strategy/version and must not create duplicate X draft sets on retry or browser refresh.
- [ ] Authority Manager Article detail exposes X distribution status beside Blog and LinkedIn, using channel badges that make X visually and textually distinct from LinkedIn.
- [ ] Calendar month/week views can show X scheduled/queued/live/failed items with X channel badges and local `America/Bogota` date/time.
- [ ] X items in Calendar/Event detail expose draft text, public article URL, schedule/evidence, state, and eligible actions without showing raw JSON as primary copy.
- [ ] The operator can review/edit X draft text when needed, but normal generated X posts can proceed to scheduling/publication according to strategy without an additional approval action. Edits validate length, empty text, duplicate URL, unsupported media, unsafe characters where applicable, and required public URL.
- [ ] The operator can choose a schedule time or accept a proposed schedule derived from the configured X strategy. The schedule UI must be local-time-first and must explain if the chosen slot is invalid.
- [ ] The X strategy defines default quantity 4, preferred posting windows, minimum spacing, maximum posts per local day, mandatory blog URL policy, unique-image-per-post policy, and whether same-article X posts may form a thread or must be independent posts.
- [ ] X scheduling uses X-specific cadence/density rules. It must not silently apply LinkedIn audience sequence rules or LinkedIn cadence constants unless they are copied into an explicit X strategy setting.
- [ ] Real scheduled X publication is guarded by a dedicated X/Buffer publication enablement flag. Disabled X publishing must show **Publicación X vía Buffer deshabilitada** or equivalent and must not be described as a LinkedIn/OAuth problem.
- [ ] Real X publishing v1 requires configured Buffer API key and Buffer X channel/account ID. It fails closed with a clear operator message if Buffer credentials are missing, expired, insufficient, rate-limited, the X channel is disconnected, media upload/attachment fails, or Buffer/provider rejects the post.
- [ ] Silverman remains the schedule source of truth. Scheduled X due execution sends a due post to Buffer as publish-now/immediate work; it must not rely on Buffer's scheduled queue for future timing.
- [ ] The implementation must publish through Buffer's API for v1 real publish. It must not scrape X, automate a browser session, depend on manual copy/paste as the primary publication path, or call X directly unless a later approved provider story adds `direct_x_api`.
- [ ] Successful X publish stores immutable external evidence, including at least Buffer post/provider ID, Buffer status, X post/tweet URL or ID when Buffer returns it or it is later resolvable, published timestamp, Buffer channel/account context when available, and request correlation without storing secrets.
- [ ] A real X publish that cannot produce required Buffer/provider evidence is treated as failed or uncertain; it must not be marked **Publicado en X** without evidence.
- [ ] Publish-now for X is available only for eligible generated/scheduled X posts, respects X enablement/credential/rate-limit guards, and is separate from LinkedIn **Publish now**.
- [ ] Scheduled X due execution runs through a backend/server-controlled path, not a browser-owned timer. n8n may orchestrate only by calling documented worker endpoints. Buffer receives only the post that is due now; it is not the long-term schedule store.
- [ ] Failed X posts have a recovery path with retry classification, evidence preservation, manual attestation only when automatic certainty is impossible, and duplicate-prevention safeguards.
- [ ] Cancelled X posts are not published by future due runs and remain visible as cancelled evidence.
- [ ] Deleting or cancelling an X item must not delete the blog post, LinkedIn publications, article metadata, or other X posts for the same article unless explicitly confirmed and supported.
- [ ] X failures must not block blog publication or LinkedIn scheduling/publishing for the same article unless a future approved story changes the distribution policy.
- [ ] X success/failure must be visible in Action Inbox, Article detail, Calendar, and System/Health without requiring SSH or raw metadata inspection.
- [ ] A dedicated X Health area or section shows Buffer API credential state, Buffer X channel connectivity when available, publish guard state, rate-limit/permission blockers when known, last successful X publish, and affected blocked/failed X posts.
- [ ] Operator copy is Spanish-first. Immutable API names may remain as diagnostics, but primary messages must say what happened, why it matters, and what to do next.
- [ ] Security: Buffer API keys, X API keys, OAuth tokens, bearer tokens, client secrets, refresh tokens, raw API bodies with credentials, and environment variable values must never render in UI, docs, tests, logs, or error banners.
- [ ] Security: worker endpoints are protected by the same Authority Manager authentication/authorization model as other mutating actions and remain ready for public-URL operation behind Google auth.
- [ ] The feature must preserve existing Flow A, Flow B, LinkedIn, Recovery Center, calendar, and article-upload behavior. No existing LinkedIn state transition may change merely because X is enabled.
- [ ] Independent/non-blog X micro-posts are out of scope for this story. The system must not generate unrelated daily thoughts, engagement bait, or non-article X posts until a later approved story defines that product behavior.
- [ ] Evidence includes backend tests for X draft generation, 4-post strategy, unique generated-image assignment, length/URL validation, dry-run no mutation, idempotency, schedule creation in Silverman, Buffer publish success evidence, missing/invalid Buffer credential failure, rate-limit/API failure, retry/recovery, cancellation, no Buffer scheduled-queue dependency, and no LinkedIn/blog mutation.
- [ ] Evidence includes frontend tests for Article X status, Calendar X chips/detail, optional draft review/edit, schedule/reschedule, publish-now gating, X/Buffer Health, failure recovery, Spanish copy, responsive mobile layout, generated-image visibility, and no secret rendering.
- [ ] Evidence includes OpenSpec validation and operator walkthrough covering: generate 4 X drafts with 4 generated images, optional edit, automatic strategy scheduling without approval, publish now or due publish through Buffer in a controlled test, failed publish recovery, disabled Buffer credential/channel state, and calendar/article visibility.

## BL-040 — Tailwind Operational Control Center and Visual System

### US-118 — Establish Tailwind Visual System and Migration Guardrails

**Status:** In progress — Tailwind dependencies/config, shared tokens, UI primitives, README guidance, visual-system audit, focused US-118 Vitest, and production build implemented locally. Pending: visual screenshots/reference walkthrough, full migrated regression gate, and operator acceptance.

**Description**

As a product owner/operator, I want Authority Manager to adopt Tailwind as the documented visual system with strict migration rules, so that every future UI change uses a modern reusable foundation instead of adding more handcrafted, fragile CSS.

**Acceptance criteria**

- [ ] The frontend stack remains React + TypeScript + Vite; this story introduces Tailwind CSS as the visual-system layer, not a React/Vite replacement.
- [ ] Tailwind is installed/configured using the current project conventions and build pipeline; the production build must include only the CSS needed by the application.
- [ ] The implementation defines a small set of documented design tokens through Tailwind configuration and shared class conventions: dark surfaces, borders, semantic severity colors, channel colors, focus rings, spacing scale, typography scale, radius scale, shadows, and responsive breakpoints.
- [ ] The implementation may use open-source/free component primitives and open-source icons only. Paid component libraries, paid Tailwind kits, paid themes, or copied proprietary component code are not allowed.
- [ ] Approved component families must cover at minimum: app shell, responsive nav, buttons, icon buttons, inputs, selects, toggles, badges, alert panels, modals/dialogs, drawers/sheets, tabs, cards, metric tiles, data grids/tables, progress bars, tooltips, popovers/menus, skeletons, empty states, and charts.
- [ ] The visual system defines reusable patterns for **Qué pasó**, **Por qué importa**, **Qué hacer ahora**, diagnostics disclosure, dry-run/commit state, channel badges, severity badges, and action groups.
- [ ] Spanish-first product copy is part of the visual system. Primary operator UI strings must be Spanish; provider names, API names, raw codes, and English identifiers may appear only in diagnostics or exact technical values.
- [ ] The migration plan defines a surface-by-surface zero-debt rule: after a surface is migrated, its old competing CSS/layout selectors are removed, retired behind tests, or isolated as intentionally unused legacy removal work in the same US.
- [ ] The migration must not leave a permanent hybrid where one migrated screen depends on both new Tailwind primitives and old ad-hoc layout rules for the same visible structure.
- [ ] The implementation defines a way to detect legacy CSS growth, such as lint rules, CSS ownership comments, test snapshots, or a documented audit list that fails implementation review when new non-Tailwind layout debt is introduced.
- [ ] The design system includes accessibility defaults: visible keyboard focus, semantic buttons/links, ARIA labels for icon-only buttons, modal focus management, escape/close behavior, sufficient contrast in dark theme, and non-color-only severity indicators.
- [ ] The design system includes responsive layout defaults for phone, tablet, laptop, and wide desktop. Text must not be clipped, mutilated, overlapped, or forced into one-word vertical columns.
- [ ] The design system includes density guidance: use whitespace deliberately, keep operational dashboards dense but readable, and avoid large empty regions that do not communicate state, afford action, or support scanability.
- [ ] The implementation documents how to add future components without bypassing Tailwind or creating a second private design system.
- [ ] No backend endpoint, n8n workflow, publication state, calendar state, Flow A/B behavior, LinkedIn rule, X rule, Google auth rule, private-hop topology, or metric calculation changes merely because Tailwind is introduced.
- [ ] Evidence includes `npm run build`, focused frontend tests for component primitives, a CSS debt audit for migrated/non-migrated surfaces, and screenshots for representative controls in desktop/tablet/mobile dark mode.

### US-119 — Replace Shell Navigation and Global Layout With a Responsive Tailwind App Frame

**Status:** In progress — responsive Tailwind top navigation, account menu, session gate, and config-blocked shell implemented locally; LinkedIn remains removed from primary navigation. Pending: full shell visual walkthrough, legacy route/test migration, footer/status finalization, and operator acceptance.

**Description**

As a content operator, I want one coherent branded app shell with responsive navigation, so that the console feels like one control center instead of a mix of side menu, top menu, footer fragments, and unclear controls.

**Acceptance criteria**

- [ ] The left sidebar is removed as the primary desktop navigation unless a later story proves a high-value secondary navigation need. The main navigation becomes a branded top app frame aligned with **SILVERMAN**, **Consola Silverman**, environment badge, and account/avatar.
- [ ] Primary navigation includes only differentiated work areas: **Inicio**, **Calendario**, **Artículos**, **Borradores IA**, **Reserva**, and **Sistema**. A separate **LinkedIn** top-level destination is removed unless it has a distinct non-duplicative job after this migration.
- [ ] The top nav is responsive: full labels on desktop, compact overflow/menu or bottom sheet on mobile, touch-friendly target sizes, and no horizontal overflow.
- [ ] Selected nav state and hover/focus state are visually distinct without blacking out the selected item. Hover on unselected items should favor text/icon accent or subtle affordance instead of heavy background color.
- [ ] The app frame provides one clear location for account/session state. It must not duplicate session data in multiple page-level banners.
- [ ] Footer/status information is either removed or redesigned as a compact operational status bar that adds real value: last successful refresh, environment, dry-run/commit state, background refresh status, and critical health cue when needed. It must not consume space with low-value text.
- [ ] Background refresh runs quietly on the documented cadence from prior stories and surfaces failure only when action is required. A large **Actualizar** button must not dominate the global shell.
- [ ] Dry-run/commit state is visible where mutating actions happen and in a compact global indicator, but it must not appear as confusing duplicate language such as both **Vista previa** and **dry execution**.
- [ ] Any global **Herramientas** concept is removed or narrowed to an explicit menu with functional, named actions. It must not be a junk drawer for primary work areas.
- [ ] The shell reserves maximum vertical space for the active work area; branding/nav must be compact enough for laptop screens.
- [ ] All shell links and menu items navigate to implemented, non-blank destinations with a purposeful empty state when there is no data.
- [ ] Spanish-first labels are used across shell, menus, footers, account controls, refresh states, and empty states.
- [ ] The shell preserves Google-authenticated public-console operation and the private worker API hop; no API keys or secrets appear in the browser.
- [ ] No publication, scheduling, repair, X, LinkedIn, Flow A/B, or metric behavior is changed by shell migration.
- [ ] Evidence includes tests for route availability/no blank pages, selected/hover states, mobile menu behavior, keyboard navigation, account/session state, and visual screenshots at 390px, 768px, 1366px, and wide desktop.

### US-120 — Rebuild Inicio as an Operational Intelligence Dashboard

**Status:** In progress — Inicio dashboard migrated locally to Tailwind grid with operational health, coverage, channel activity, priority/risk actions, upcoming work, and honest effectiveness-unavailable state. Pending visual walkthrough, data-rich screenshots, and operator acceptance.

**Description**

As a brand operator, I want **Inicio** to be a visual dashboard that summarizes the full content operation, so that I can identify health, activity, risk, next actions, channel coverage, and effectiveness readiness in one scan.

**Acceptance criteria**

- [ ] **Inicio** is a dashboard, not an inbox list or generic landing panel. Its first viewport must communicate: overall operation health, active risks, upcoming publications, channel activity, publication coverage, and effectiveness/metrics readiness.
- [ ] The dashboard uses a responsive Tailwind grid with defined columns/areas for desktop, tablet, and mobile. Cards must not collapse into narrow unreadable columns or leave large unexplained empty areas.
- [ ] Dashboard sections must have clear purposes: **Estado operativo**, **Cobertura próxima**, **Actividad por canal**, **Riesgos y acciones**, **Efectividad**, and **Siguientes publicaciones** or equivalent Spanish labels.
- [ ] Channel activity is shown by network/source: Blog, LinkedIn, and X at minimum. Counts must distinguish scheduled, due/ready, published, failed, blocked, and draft where data exists.
- [ ] Upcoming work shows only the most useful next items with action buttons. It must not be a passive list that duplicates Calendar without adding prioritization.
- [ ] Publication coverage shows near-term distribution across the next 7/14/30 days using compact charts/progress bars and channel colors. It must make calendar gaps visible without overexplaining them.
- [ ] Risk summary shows the highest-severity issue with a functional primary action and a concise explanation. It must not route to a blank page or a page that gives no next step.
- [ ] The dashboard prepares for effectiveness analysis: follower growth, interactions, engagement, publication effectiveness, and content/channel trend cards must have clear evidence-backed states.
- [ ] If follower/interactions/effectiveness data is unavailable, not configured, blocked by missing API permission, or manual-only, the dashboard must say so explicitly and show the next setup/collection action. It must not display misleading zeros.
- [ ] Dashboard charts can use open-source/free charting or custom Tailwind/SVG/HTML primitives. Paid chart components are not allowed.
- [ ] Visual hierarchy favors glanceability: large numbers only for high-value KPIs, compact badges for states, concise card titles, and details in popovers/drawers/modals.
- [ ] The dashboard includes direct actions: open priority, repair schedule, open upload, open calendar, open article, open health/config, or start a DeepSeek suggestion flow when eligible.
- [ ] The dashboard must remain usable on mobile: top risk and next action first, then coverage/activity, then effectiveness readiness.
- [ ] Dashboard data refreshes with the same authenticated background refresh model as the console; stale/unavailable data is indicated without turning the whole page into error banners.
- [ ] No dashboard card may claim **Publicado**, **Live**, **engagement**, **followers**, or **effectiveness** without authoritative evidence from existing metadata, provider response, configured metrics source, or explicit operator/manual log source.
- [ ] No new auto-publish, auto-repair, or auto-generation occurs just because the dashboard renders a suggestion.
- [ ] Evidence includes frontend tests for dashboard layout, channel counts, risk prioritization, unavailable-metric states, responsive grid behavior, no clipped text, and screenshots with healthy, empty, blocked, and data-rich scenarios.

### US-121 — Add Evidence-backed Social Effectiveness Metrics Readiness

**Status:** In progress — metrics readiness model and Tailwind panel implemented locally. Dashboard now distinguishes missing/manual/API-limited metrics from measured zero and explicitly states that schedule is not performance evidence. Pending real source/import workflow, screenshots, and operator acceptance.

**Description**

As a brand operator, I want Authority Manager to show social effectiveness metrics only when backed by evidence, so that I can understand growth and engagement without confusing scheduled content with real performance.

**Acceptance criteria**

- [ ] The system defines a console-facing metrics model aligned with BL-022/BL-023 for Blog, LinkedIn, and X: follower/audience size where available, follower growth, post impressions/reach when available, interactions, comments/replies, shares/reposts, link clicks when available, engagement rate when computable, and effectiveness notes.
- [ ] Metrics must be period-based with visible operator-local period labels, such as last 7 days, last 30 days, calendar month, and custom range when implemented.
- [ ] The UI distinguishes metric source states: **Configurado**, **No configurado**, **Sin permiso**, **No disponible por API**, **Pendiente de carga manual**, **Sin evidencia**, and **Cero medido**.
- [ ] Scheduled, queued, pending, draft, blocked, and package-complete items must not contribute to reach/interaction/effectiveness metrics unless a separate evidence source proves live exposure.
- [ ] LinkedIn metrics must respect available API permissions. If the current LinkedIn app cannot read member/page analytics, the UI must explain the limitation and offer a manual/import path or permission setup path rather than pretending automatic analytics exist.
- [ ] X metrics must respect the Buffer/X provider limitations. Buffer publish evidence is not the same as X performance analytics.
- [ ] Blog metrics must distinguish blog publication evidence from traffic/visitor analytics.
- [ ] Metrics cards and charts must avoid misleading percentages when denominators are missing or too small; show **sin base suficiente** or equivalent.
- [ ] The dashboard may show placeholder component structure for future metrics only if the unavailable state is explicit and useful. It must not look like broken or fake data.
- [ ] Effectiveness suggestions must cite the evidence used: post, channel, period, metric source, and confidence/availability.
- [ ] DeepSeek may summarize or suggest based on metrics only when the prompt receives explicit evidence. It must not hallucinate follower growth, reach, or engagement from schedule data.
- [ ] Manual metric entry/import, if implemented in this story, must capture source, period, value, operator, timestamp, and notes without overwriting provider evidence.
- [ ] Metrics must not expose provider credentials, tokens, API responses with secrets, or raw unredacted payloads.
- [ ] No content strategy, backlog priority, schedule, or publication is automatically changed from metrics without a deliberate operator action and a separate mutation path.
- [ ] Evidence includes tests for source-state vocabulary, scheduled-vs-live exclusion, missing-permission handling, manual/import evidence, DeepSeek prompt evidence constraints, and responsive metric cards/charts.

### US-122 — Make Alarms Actionable With Repair, Generate, Correct, and DeepSeek-assisted Suggestions

**Status:** In progress — first dense Artículos/upload slice implemented for validation.

**Description**

As an operator, I want every alarm to explain the problem and offer the right safe action, so that I can resolve operational risk from the console instead of being sent to a blank page or generic detail view.

**Acceptance criteria**

- [ ] The alarm model classifies issues by severity, source, affected entity, channel, evidence, recommended action, available actions, and reason code.
- [ ] Alarm copy is Spanish-first and concise by default: **Qué pasó**, **Por qué importa**, and **Qué hacer ahora**. Raw codes appear only as secondary diagnostics.
- [ ] Every alarm primary action must lead to a functional workflow: repair schedule, open publication, open article, correct draft/content, generate missing X distribution, upload/provide missing content, reconnect provider, retry/requeue, cancel, acknowledge, or open a purposeful health/config page.
- [ ] No alarm button may navigate to a blank page, inert tab, duplicate route, or destination that lacks a next step.
- [ ] **Resolver foco** and **Abrir prioridad** style actions must not be vague duplicates. They must either become one clear primary action or split into distinct actions with explicit labels.
- [ ] Schedule-related alarms can preview/apply existing repair/replan/reschedule operations where eligible, preserving dry-run default and commit confirmation.
- [ ] Missing-content alarms can open the relevant content workflow: Markdown upload, draft correction, image generation, X generation, or article detail depending on the issue.
- [ ] Provider/config alarms can open the exact health/config surface, showing what is missing and what the operator can do without exposing secrets.
- [ ] The alarm detail view shows evidence, affected item, last observed time, freshness, and available mutations. It must not require SSH/log inspection for routine diagnosis.
- [ ] DeepSeek-assisted suggestions are available only for eligible alarms where AI can help: draft text repair, content generation, summary of operational evidence, suggested schedule repair explanation, or suggested next action.
- [ ] DeepSeek suggestions must be presented as suggestions. The operator must explicitly approve before any content is written, schedule is moved, item is cancelled, provider action is retried, or publication is queued.
- [ ] DeepSeek prompts must include only necessary evidence and no secrets. The result must be auditable and distinguish AI suggestion from operator action.
- [ ] Alarm resolution/acknowledgement must be stateful where supported so resolved issues disappear or change state after refresh. If the backend cannot mutate an alarm, the UI must explain why it remains visible.
- [ ] Alarms hidden by filters must still surface at dashboard level with a route that clears/applies the right context automatically.
- [ ] Evidence includes tests for alarm routing, duplicate-action removal, no broken links, DeepSeek approval gating, dry-run/commit preservation, secret redaction, post-action refresh, and mobile alarm detail layout.

### US-123 — Rebuild Calendar as the Unified Tailwind Planning Surface

**Status:** Draft — implementation not started.

**Description**

As a content operator, I want Calendar to be the single planning surface for Blog, LinkedIn, and X, so that I can understand and adjust publication timing without switching to a duplicate LinkedIn screen.

**Acceptance criteria**

- [ ] Calendar is the unified planning/control surface for all scheduled publication channels. A separate LinkedIn screen must be removed or redirected unless a distinct future job is defined.
- [ ] Week and Month views continue to coexist and use the same Tailwind visual system, controls, badges, spacing, and responsive behavior.
- [ ] The month/week title, view switch, refresh status/action, filter trigger, and date navigation live in one compact control row.
- [ ] Previous/next controls use compact icon buttons positioned like calendar/carousel controls where appropriate, with accessible labels and keyboard support.
- [ ] Low-value explanatory text such as “datos filtrados...”, item counts the user can count visually, and static timezone instructions is removed unless a state-specific warning requires it.
- [ ] Timezone remains clear through compact labels/tooltips on actual times, using America/Bogota/local time where configured.
- [ ] Calendar cells/chips use channel icons/badges for Blog, LinkedIn, and X and state badges for scheduled, queued/due, live/published, failed, blocked, cancelled, and draft where supported.
- [ ] Calendar density is managed with compact chips, overflow counters, and a day agenda drawer/sheet, not giant text blocks in cells.
- [ ] Selecting a day opens a useful agenda with chronological items, channel/status filters, and eligible actions.
- [ ] Selecting an item opens detail with content preview, schedule/evidence, blockers, and eligible actions. Details must include enough content to validate or search externally when needed, subject to provider limitations.
- [ ] Reschedule/requeue/publish-now/cancel/repair actions remain available only when existing backend rules allow them and keep dry-run/commit honesty.
- [ ] Calendar filters must not hide critical failures without a visible warning and a one-click way to reveal them.
- [ ] Calendar empty states distinguish truly empty, filtered empty, provider unavailable, and schedule source unavailable.
- [ ] Calendar layout must be visually consistent across Week and Month. Fixing one view while leaving the other with old spacing/styles is not accepted.
- [ ] Calendar uses Tailwind/open-source components only; no paid calendar widgets/components.
- [ ] No frontend-owned scheduler, browser timer publish, or new business rule is introduced by the visual rebuild.
- [ ] Evidence includes tests for week/month parity, compact controls, icon navigation, agenda drawer, item detail actions, hidden critical cue, no duplicate LinkedIn page dependency, responsive screenshots, and no clipped/overlapped text.

### US-128 — Add Guarded Calendar Drag-and-Drop Rescheduling

**Status:** In progress — first guarded move slice implemented for validation. OpenSpec change `add-calendar-drag-drop-reschedule-us-128`.

**Description**

As a content operator, I want to move eligible scheduled publications directly from the calendar with drag-and-drop or an equivalent move action, so that I can adjust planning quickly while the system still validates cadence, density, sequence, channel rules, and dry-run/commit safety.

**Acceptance criteria**

- [ ] Desktop Calendar supports drag-and-drop for eligible scheduled LinkedIn and X items in both Week and Month views, using the same Tailwind visual system and without layout shifts, clipped labels, or oversized drop targets.
- [ ] Drag-and-drop is only an interaction shortcut. The frontend must not mutate schedule state directly; every proposed move must be validated and committed through backend scheduling rules.
- [ ] Dropping an item opens a confirmation modal/sheet before commit. It must show: item title, channel, current local time, proposed local time, current state, validation status, and the action that will be applied.
- [ ] The modal defaults to preview/dry-run honesty where supported. No real move is written until the operator confirms the commit action.
- [ ] Cancelling, pressing escape, closing the modal, failed preview, failed commit, stale item detection, or refresh conflict restores the item to its original visible slot.
- [ ] LinkedIn moves reuse existing LinkedIn schedule mutation rules and must respect cadence, density, sequence, publication state, eligibility, and any campaign-level repair constraints. Drag/drop must not bypass **Reparar programación**, **Publicar ahora**, queue, or publication guard rules.
- [ ] X moves reuse X-specific schedule mutation rules, including X post identity, X state, schedule validity, and X/Buffer guard context where relevant. Drag/drop must not call Buffer or publish to X.
- [ ] Blog calendar items are read-only unless a separately approved backend blog scheduling mutation exists. Read-only blog items may open detail but must not pretend to be draggable.
- [ ] Ineligible items visibly communicate why they cannot be moved: published/live/final state, cancelled, failed requiring repair, blocked by sequence/cadence/density, unsupported channel, stale data, missing permission, or missing backend capability.
- [ ] Invalid target slots produce Spanish-first operator copy: **Qué pasó**, **Por qué importa**, **Qué hacer ahora**. Raw reason codes appear only in diagnostics.
- [ ] Successful move refreshes Calendar to the new slot and updates or marks stale the affected Article detail, Inicio dashboard/action state, health indicators, and queue/derivative indicators where loaded.
- [ ] The move action must be idempotent and must not duplicate scheduled items, duplicate generated artifacts, publish/cancel content, regenerate AI derivatives, mutate unrelated channels, or change article/blog/LinkedIn/X state beyond the approved schedule change.
- [ ] Mobile/touch does not depend on fragile long-press dragging. Eligible item detail/day agenda exposes a clear **Mover** action with date/time or slot picker and the same preview/commit/cancel contract.
- [ ] Keyboard users can move eligible items through a non-drag flow with visible focus states, accessible labels, and commit/cancel controls.
- [ ] Week and Month views remain visually and behaviorally aligned. If one view has a deliberate drag limitation, both still provide the same explicit **Mover** fallback.
- [ ] Dense days continue to use compact overflow/agenda behavior; drag/drop must not force month cells to become taller than the viewport or require desktop scrolling just to see the calendar.
- [ ] The implementation uses open-source/free libraries or native browser APIs only. Paid calendar drag/drop components, paid Tailwind kits, and proprietary copied components are not allowed.
- [ ] The feature preserves Google-authenticated public-console operation and private worker API topology. No API keys, Buffer tokens, LinkedIn tokens, or raw secrets render in UI/logs.
- [ ] Evidence includes backend tests for eligible/ineligible LinkedIn moves, eligible/ineligible X moves, read-only Blog items, invalid times, stale state, idempotency, no publish side effects, and no secret rendering.
- [ ] Evidence includes frontend tests for desktop drag/drop preview, cancel, commit, invalid drop, mobile **Mover**, keyboard fallback, Week/Month parity, Spanish copy, responsive layout, and post-action refresh.
- [ ] Evidence includes OpenSpec strict validation, focused backend/frontend tests, build, and operator walkthrough moving one X item and one LinkedIn item, rejecting an invalid move, cancelling a preview, and using the mobile/keyboard fallback.

### US-124 — Rebuild Artículos and Markdown Upload as Dense Tailwind Workflows

**Status:** Draft — implementation not started.

**Description**

As a content operator, I want the Artículos area and Markdown upload flow to use a dense modern workflow layout, so that I can manage article pipelines and uploads without huge panels, confusing status copy, or wasted space.

**Acceptance criteria**

- [ ] Artículos uses a Tailwind responsive list/detail or data-grid layout that supports scanning many articles without oversized cards.
- [ ] Article rows/cards show only high-value first-scan fields: title, blog status, LinkedIn status, X status, next scheduled item, attention state, and primary action.
- [ ] Long slugs/technical IDs are secondary and hidden behind diagnostics/copy controls, not dominant content.
- [ ] Article detail shows a compact pipeline timeline for blog, LinkedIn, X, images, schedule, and recovery state.
- [ ] Article detail provides direct actions: open calendar context, repair schedule, generate X distribution where missing/eligible, upload/replace source when supported, open recovery, view public blog URL, and open diagnostics.
- [ ] Markdown upload is a compact workflow, not a large first-page panel. It can be opened from a clear primary action and presented as a modal/drawer/stepper that fits desktop and mobile.
- [ ] Upload workflow keeps US-113 behavior: one `.md`, no images, safe metadata completion, dry-run preview, ready-only mode, process-now mode, no second parser/pipeline, no direct LinkedIn publish.
- [ ] Upload preview and result copy is concise, Spanish-first, and separates **en ready**, **procesado ahora**, **publicado en blog**, **programado en LinkedIn**, **programado en X**, and **publicado en vivo**.
- [ ] Upload errors show missing fields/duplicate/collision/path/security/provider failures clearly, with the next safe action. They must not render `[object Object]` or raw stack traces.
- [ ] Artículos can filter by status, attention, channel readiness, source, date range, and search, using compact Tailwind controls.
- [ ] The area must not include broken action links or placeholder panels without work value.
- [ ] The migrated Artículos/upload surface removes or retires its old ad-hoc CSS/layout debt in the same US.
- [ ] Evidence includes tests for dense list/detail layout, pipeline rendering, upload modal/stepper, invalid/duplicate/result messages, responsive mobile flow, generated X visibility where US-117 data exists, and no legacy CSS dependency for the migrated surface.

### US-125 — Rebuild Borradores IA, Reserva, and Sistema as Purposeful Control Surfaces

**Status:** Draft — implementation not started.

**Description**

As an operator, I want Borradores IA, Reserva, and Sistema to become purposeful Tailwind work areas, so that every navigation destination helps me perform a clear operational job.

**Acceptance criteria**

- [ ] **Borradores IA** presents draft work as a production workflow: pending drafts, source/gap context, preview, edit/correct where supported, approve/reject/promote, and clear relation to Calendar/Artículos.
- [ ] **Borradores IA** uses Spanish-first copy and must not mix English backlog/workflow jargon in primary UI.
- [ ] **Reserva** is renamed or clarified if needed so its job is immediately clear in Spanish. It must show editorial reserve/backlog items with priority, readiness, target window, dependencies, and actions.
- [ ] **Reserva** must not duplicate Artículos or Calendar. Its purpose is planning/content inventory, not scheduled publication control.
- [ ] **Sistema** becomes a real system control surface with sections for provider health, publication guards, auth/session, private-hop/API status, n8n/Flow health, Buffer/X health, LinkedIn health, configured paths, and diagnostics.
- [ ] Sistema errors such as HTML returned where JSON is expected must be translated into operator copy: likely route/proxy/auth/service mismatch, why it matters, and what to do. Raw `Unexpected token '<'` may appear only in diagnostics.
- [ ] Sistema uses compact health rows/cards, severity badges, status groups, and action buttons. It must not have large blank sections or oversized diagnostics blocks as the first view.
- [ ] Each page has at least one meaningful primary action or an explicitly useful empty/read-only state.
- [ ] Links from Borradores IA, Reserva, Sistema, Dashboard, Calendar, and Artículos must resolve to functional destinations with context.
- [ ] The migrated surfaces remove or retire their old ad-hoc CSS/layout debt in the same US.
- [ ] No Flow B generation/promotion, backlog mutation, publication guard change, provider reconnect, n8n execution, or config mutation occurs without explicit operator action and existing/approved backend support.
- [ ] Evidence includes tests for each page purpose, Spanish copy, action availability, broken-route prevention, system error translation, mobile/desktop screenshots, and no legacy CSS dependency for migrated surfaces.

### US-126 — Enforce Link Integrity, Responsive QA, and Legacy CSS Removal

**Status:** Draft — implementation not started.

**Description**

As a product owner, I want automated quality gates for links, responsiveness, visual regressions, and CSS debt, so that future OpenSpec implementations cannot silently reintroduce blank pages, broken actions, clipped text, or duplicate design systems.

**Acceptance criteria**

- [ ] The project includes an automated route/link integrity test that visits every primary nav route and every registered dashboard/action link fixture, verifying the destination is not blank, not a 404-like shell, and not an inert placeholder.
- [ ] Action buttons that mutate or open workflows must be covered by tests proving they either open a working modal/drawer/page or are disabled with an explicit reason.
- [ ] The project includes responsive visual regression checks for at least desktop laptop, wide desktop, tablet, and mobile widths across Inicio, Calendario month/week, Artículos/upload, Borradores IA, Reserva, and Sistema.
- [ ] Visual checks must assert no clipped labels, one-word vertical columns, incoherent overlap, offscreen horizontal overflow, unreadable selected/hover states, or large unexplained blank regions in the first viewport.
- [ ] The project includes a Tailwind/legacy CSS audit gate. Newly migrated surfaces cannot depend on retired selectors, and new broad handcrafted layout CSS is rejected unless documented as a temporary migration exception in the active US.
- [ ] Each migrated page has a small fixture or mock-data state for healthy, empty, blocked/error, and dense data scenarios.
- [ ] Error-boundary and bad-response tests cover JSON parse failures, auth failures, provider unavailable, private-hop mismatch, and worker unavailable, with Spanish operator copy and diagnostics disclosure.
- [ ] Icon-only buttons must have accessible names/tooltips and keyboard focus states.
- [ ] The quality gate runs in CI/local validation instructions and is documented in OpenSpec tasks so future implementers know it is mandatory.
- [ ] Screenshots/evidence are stored or referenced in a predictable location for operator review when a UI story is ready for acceptance.
- [ ] This story does not redesign surfaces by itself except where required to add test hooks/guards; it enforces that US-118 through US-125 stay clean.
- [ ] Evidence includes passing link integrity tests, responsive visual tests, CSS debt audit, build, OpenSpec strict validation, and a short visual QA report listing the tested screens/viewports.

## BL-041 — Operate AI Derivative Generation as a Visible Queue

**Priority:** P3 / immediate reliability follow-up

**Business context:** Flow A can leave an article in a partially successful state: the blog is live, but AI-generated social derivatives are pending or failed. Operators need this to appear as manageable work in the console, not as a hidden provider error or vague dashboard risk.

### US-127 — Add Visible AI Derivative Queue With Safe Retry and Console Management

**Status:** Draft — implementation not started.

**Description**

As a Silverman operator, I want AI derivative generation to be represented as a visible, manageable queue in Authority Manager, so that when DeepSeek, image generation, Buffer/X, or another derivative provider fails, I can see what is pending, retry safely, preserve partial success, and finish the article's social distribution without SSH or blind reprocessing.

**Acceptance criteria**

- [ ] The system models derivative-generation queue items linked to an article/campaign and channel/task type, at minimum supporting LinkedIn package generation and X draft/image generation where US-117 data exists.
- [ ] Queue items distinguish task types such as **generar paquete LinkedIn**, **generar borradores X**, **generar imagen X**, **programar derivados**, and future approved derivative tasks without mixing them with blog publication or social publish-now states.
- [ ] Queue item states are operator-readable and include at least: **pendiente**, **en proceso**, **reintentable**, **fallida**, **completada**, **cancelada**, and **requiere configuración**.
- [ ] The queue records attempt history with timestamp, provider, task type, status, stable reason code, sanitized message, duration when available, and correlation/idempotency key. Secrets and raw credentials must never be stored or rendered.
- [ ] DeepSeek failures are classified distinctly: timeout, empty response, unavailable provider, rate limit, invalid request, authentication/configuration failure, insufficient balance, and unknown failure.
- [ ] Recoverable DeepSeek failures, including empty response, timeout, unavailable provider, and rate limit, use bounded retry with backoff and jitter. The retry count and next retry eligibility are visible to the operator.
- [ ] Non-recoverable failures such as missing/invalid API key, insufficient balance, invalid prompt/request, or missing required article data fail closed and show the exact safe next step.
- [ ] Partial success is preserved. If one or more LinkedIn variants, X drafts, or generated images succeeded before a provider failure, the retry/resume path must reuse the successful artifacts and attempt only missing/failed units where the existing artifact metadata proves identity.
- [ ] Retrying a queue item must not republish the blog, duplicate generated artifacts, duplicate scheduled LinkedIn/X items, duplicate Buffer sends, or regress completed campaign state.
- [ ] Queue processing can be synchronous for small operations or asynchronous/background for long operations, but the operator-facing contract must show current state, progress/attempts, and safe refresh behavior. Async implementation must not hide failures in logs only.
- [ ] n8n Flow A may trigger/observe queue processing through documented HTTP worker endpoints only. The workflow must not use n8n Execute Command and must not become the durable queue state store.
- [ ] Authority Manager **Inicio** shows derivative queue status as a real dashboard element: pending count, failed/retryable count, oldest item age, affected article, impacted channel, and provider/config health cue.
- [ ] Dashboard queue actions must be functional. Primary actions open the exact queue item or management drawer with context already applied; they must not route to blank pages or generic screens without next steps.
- [ ] The queue management UI lets the operator inspect evidence, retry now, resume missing work, cancel eligible work, acknowledge non-actionable failures, or open provider configuration/health depending on backend eligibility.
- [ ] Queue UI copy is Spanish-first and concise: **Qué pasó**, **Por qué importa**, **Qué hacer ahora**, with raw provider codes only inside diagnostics.
- [ ] Queue work appears in Article detail so an article can clearly show **Blog publicado** while **LinkedIn/X derivados pendientes o fallidos** remains unresolved.
- [ ] Queue work that affects scheduling must surface in Calendar only as a clear pending/failed derivative condition; it must not create fake scheduled events before schedule metadata exists.
- [ ] Queue data is operational evidence only. The dashboard must not treat queue counts or generated derivatives as follower growth, engagement, reach, clicks, or effectiveness.
- [ ] Dry-run/preview mode must show planned queue effects and retry eligibility without mutating queue state, writing artifacts, calling providers, or scheduling derivatives.
- [ ] Real retry/resume/cancel actions must use the existing authenticated operator mutation path and preserve Google/public-console/private-worker topology.
- [ ] The implementation must include backend tests for failure classification, retry/backoff eligibility, partial-success preservation, idempotent retry, non-recoverable failure handling, no secret rendering, no duplicate artifacts/schedules/publishes, and n8n HTTP-only compatibility.
- [ ] The implementation must include frontend tests for dashboard queue visibility, queue drawer/detail, retry/resume/cancel/acknowledge actions, article-detail queue state, Spanish copy, diagnostics disclosure, mobile layout, and no broken routes.
- [ ] Evidence includes OpenSpec strict validation, focused backend/frontend tests, build, and an operator walkthrough using a simulated `deepseek_empty_response` followed by a successful retry that completes missing derivatives without republishing the blog.
