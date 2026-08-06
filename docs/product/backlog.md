# Silverman Blog–LinkedIn Business Backlog

This backlog describes the outstanding business and operational capabilities required to evolve the current solution. It intentionally avoids implementation design and engineering workflow details.

## Priority Overview

| Priority | Focus |
|---|---|
| P1 | Complete Flow A Operationally |
| P2 | Complete LinkedIn Automation |
| P3 | Operations, Reliability, and Recovery |
| P4 | Flow B |
| P5 | Editorial Strategy and Measurement |
| P6 | Security and Administration |
| P7 | Technical Debt and Maintenance |
| P8 | Platform evolution (UI/API split, Google operator auth, console UX polish, send-block diagnosis, operational console modernization) |

## P1 — Complete Flow A Operationally

### BL-001 — Automate Live Blog Publication

**Business need:** Eliminate the manual Git commit and push step required after the worker writes the blog post and image to the public repository checkout.

**Expected outcomes:**

- Validate the generated blog post and image before publication.
- Create a controlled commit in the public blog repository.
- Push the approved commit to the remote repository.
- Confirm that the content becomes available on the live site.
- Prevent duplicate commits and duplicate publication attempts.
- Handle remote divergence and publication conflicts safely.

**Completion outcome:** Flow A can move a validated post from the public checkout to the live site without manual Git intervention.

### BL-002 — Validate the First Real LinkedIn Publication

**Business need:** Prove that the implemented LinkedIn integration can publish one real post safely and capture the resulting publication identifier.

**Expected outcomes:**

- Validate OAuth credentials and the member identity.
- Select one approved LinkedIn variant.
- Move the variant through pending, queued, publishing, and published states.
- Store the LinkedIn post URN.
- Confirm the post is visible on LinkedIn.
- Prevent duplicate publication.
- Restore publication safeguards after the controlled test.

**Completion outcome:** One LinkedIn variant is published successfully, traceably, and without duplicate side effects.

### BL-003 — Correct LinkedIn Status Summary in the Editorial Calendar

**Business need:** Remove incomplete calendar summaries caused by mismatched LinkedIn package and distribution status fields.

**Expected outcomes:**

- Show the actual package-generation status.
- Show the actual distribution-scheduling status.
- Keep completed campaign facts immutable.
- Preserve reconciliation idempotency.
- Avoid changing unrelated campaign or calendar data.

**Completion outcome:** The calendar accurately reflects package and scheduling status for completed campaigns.

### BL-004 — Activate Flow A Orchestration in n8n

**Business need:** Move Flow A from manually triggered orchestration to a controlled, scheduled n8n workflow.

**Expected outcomes:**

- Identify the canonical Flow A workflow.
- Confirm correct import and configuration.
- Define execution frequency.
- Activate the workflow.
- Prevent duplicate or concurrent processing.
- Validate restart and recovery behavior.
- Keep LinkedIn publication disabled until separately approved.

**Completion outcome:** Flow A runs on schedule through n8n without duplicate processing or unintended publication.

**Status:** Closed 2026-07-15 after US-009, US-010, and US-011 demonstrated. LinkedIn API publication remains independently gated (`SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`); US-011 restored the operator baseline `true` after a controlled fail-closed window — not a permanent LinkedIn-off policy. BL-005 closed separately 2026-07-16. Evidence: [us-011 validation](../operations/us-011-linkedin-publication-guard-validation-2026-07-15.md).

### BL-005 — Run a Fully Unattended Flow A Test

**Business need:** Demonstrate that a new approved blog post can move through Flow A without technical intervention.

**Status:** Closed 2026-07-16 after US-012, US-013, and US-014 demonstrated (Manual Post A + Schedule Post B on remediated ready-path). LinkedIn API publication remains out of scope (variants `pending`). BL-006 / BL-007 remain open. Evidence: [bl-005 validation](../operations/bl-005-unattended-flow-a-validation-2026-07-15.md).

**Expected outcomes:**

- Accept a new Markdown post from the ready folder.
- Generate and validate the image.
- Publish the blog post to the live site.
- Generate LinkedIn variants.
- Schedule distribution.
- Complete the source lifecycle.
- Complete campaign and calendar records.
- Require no technical intervention during execution.

**Completion outcome:** A new post completes the full unattended Flow A path with traceable evidence.


## P2 — Complete LinkedIn Automation

### BL-006 — Define the LinkedIn Variant Review Process

**Status:** Closed 2026-07-16 after US-015, US-016, and US-017 demonstrated (policy + criteria + supervision mechanics). Evidence: [linkedin-variant-review-policy.md](../operations/linkedin-variant-review-policy.md), [linkedin-variant-quality-criteria.md](../operations/linkedin-variant-quality-criteria.md), [linkedin-variant-supervision-mechanics.md](../operations/linkedin-variant-supervision-mechanics.md).

**Business need:** Establish a clear business process for reviewing, approving, rejecting, or retaining generated LinkedIn variants.

**Expected outcomes:**

- Define whether all variants may eventually be published.
- Define when review is mandatory.
- Establish quality and differentiation criteria.
- Associate each variant with an audience and objective.
- Support correction or rejection before queueing.

**Completion outcome:** Each LinkedIn variant has a clear review decision and publication purpose.

### BL-007 — Implement Scheduled LinkedIn Publication Execution

**Business need:** Publish due LinkedIn variants automatically according to the approved editorial schedule.

**Expected outcomes:**

- Identify due variants.
- Move only eligible variants to queued state.
- Publish each variant once.
- Store the external publication identifier.
- Record failures clearly.
- Avoid retries that could create duplicates.
- Respect audience cadence and sequence.

**Completion outcome:** Due variants are published once, in order, with complete publication evidence.

**Status:** Closed 2026-07-17 after US-018, US-019, and US-020 operational validation on `192.168.0.194` (`BUILD_REVISION=3c4d9f5`). Evidence: [us-018 validation](../operations/us-018-scheduled-linkedin-publication-validation-2026-07-16.md), [us-019/us-020 validation](../operations/us-019-us-020-linkedin-publication-validation-2026-07-17.md). Not unattended: n8n publish-pending export remains `active: false`. Handoff record: [bl-007-auto-queue-pending-handoff.md](bl-007-auto-queue-pending-handoff.md).

### BL-008 — Define LinkedIn Retry and Recovery Rules

**Business need:** Create safe business rules for handling LinkedIn publication failures and uncertain outcomes.

**Expected outcomes:**

- Classify recoverable and non-recoverable errors.
- Define token-renewal behavior.
- Prevent duplicate posts after timeouts.
- Set retry limits.
- Preserve operational evidence.
- Support safe manual intervention.

**Completion outcome:** LinkedIn failures can be recovered without losing traceability or duplicating content.

**Status:** Closed 2026-07-17 after US-021 (policy, 2026-07-16) and US-022 (mechanics) acceptance. Primary recovery chain operationally validated on `192.168.0.194` (`BUILD_REVISION=d15d85b`): controlled transport failure on a real due variant classified `uncertain`, blind/wrong-class re-queues rejected, operator-attested re-queue, successful retry `urn:li:share:7483974070842241024` with the failed attempt preserved in append-only history, idempotent replay. Correction, failed-cancellation, exhaustion, and legacy normalization paths validated at unit-test scope only. Evidence: [us-021/us-022 validation](../operations/us-021-us-022-linkedin-retry-recovery-validation-2026-07-17.md).

### BL-009 — Validate LinkedIn Article Preview Rendering

**Business need:** Confirm that LinkedIn renders the expected title, description, image, and link preview.

**Expected outcomes:**

- Verify title and description.
- Verify image availability.
- Confirm preview behavior on LinkedIn.
- Identify cache or metadata issues.
- Define a fallback when the preview is incorrect.

**Completion outcome:** Published LinkedIn posts display the intended article preview.

**Status:** Closed 2026-07-17 after US-023, US-024, and US-025 operational demonstration and acceptance. Inputs LinkedIn scrapes are verified correct (`POST /validate-linkedin-article-preview`, live OG remediation `silverberdi.github.io` `e4d10de`); rendering behavior observed on a real post (`preview_not_rendered_post_format` — the v1 text post renders no article card); fallback reaction executed per policy (`fallback_accept_rendering`, `fallback_format_change_deferred`). An explicit article post format (`content.article`) remains a named deferred future-change candidate requiring its own OpenSpec change. Evidence: [us-023](../operations/us-023-linkedin-preview-input-validation-2026-07-17.md), [us-024 blocked](../operations/us-024-preview-confirmation-blocked-2026-07-17.md), [us-024 post-publish](../operations/us-024-preview-confirmation-keep-contracts-boring-2026-07-17.md), [us-025 decision](../operations/us-025-preview-fallback-decision-keep-contracts-boring-2026-07-17.md).

### BL-032 — Turn the LinkedIn Console Into an Operator Control Center

**Business need:** After create and schedule, the operator — not scripts, not spectator mode — must control each LinkedIn variant: see honest status, postpone, reschedule, cancel, and publish immediately when they decide. BL-015 delivered a calendar-first **pre-send supervision** console; that is not enough. A pretty viewer that only half-controls `pending` items does not add operational value.

**Relationship to BL-015:** BL-015 stays closed (pre-send supervision delivered). BL-032 is the successor product outcome: the same Silverman Authority Manager / LinkedIn console becomes the **control center** for LinkedIn publication lifecycle, not only optional supervision before queue.

**Expected outcomes:**

- Show LinkedIn publication status in operator language (scheduled / waiting to send / live on LinkedIn / failed / cancelled) — not jargon that hides that `queued` is not yet published.
- Make real vs preview (dry-run) unmistakable so the operator never believes a change happened when it did not.
- Allow postpone and reschedule of LinkedIn variants from the console without forcing a confusing single lever; calendar and campaign schedule stay consistent with what the operator just set.
- Allow cancel from the console for variants that are still not live on LinkedIn (including after they have been authorized/queued).
- Allow **publish now** from the console for a chosen variant, with explicit confirmation and without bypassing LinkedIn enablement or duplicate-publication safeguards.
- Surface blocked reasons in plain language (cadence, sequence, not enabled, not due, etc.) so the operator knows what to do next.
- Prefer reusing existing worker publication capabilities; do not require the operator to SSH or run deploy scripts for routine control.
- Keep blog Flow A and LinkedIn API publication distinct in the UI (blog live ≠ LinkedIn live).

**Stories:** US-083, US-084, US-085, US-086.

**Apply order (OpenSpec):**

```text
US-083 → US-084 → US-085 → US-086
```

**Completion outcome:** From one console, after LinkedIn variants exist and are scheduled, the operator can see true status and actively postpone, reschedule, cancel, or publish immediately — with clear confirmations and blocked-state messaging — without relying on a spectator calendar or remote scripts for those routine actions.

**Status:** Closed 2026-07-20 after US-083–US-086 Story accepted (operator-accepted on deployed console `192.168.0.194:8010`).


## P3 — Operations, Reliability, and Recovery

### BL-010 — Add Operational Observability

**Business need:** Provide a consolidated view of Flow A execution health and campaign status.

**Expected outcomes:**

- Identify successful and failed executions.
- Identify blocked or stale campaigns.
- Show delayed calendar items.
- Capture stage duration.
- Surface failures by external dependency.
- Allow status review without opening multiple raw files.

**Completion outcome:** Operators can understand system health and campaign progress from one clear operational view.

**Status:** Closed 2026-07-17 after US-026 and US-027 acceptance on `192.168.0.194` (`BUILD_REVISION=b67c538`): controlled live smoke of `GET /flow-a/operational-status` (deterministic, auth 401, invalid `now_utc` 422, zero mutation). Evidence: [flow-a-operational-status.md](../operations/flow-a-operational-status.md).

### BL-011 — Add Operational Alerts

**Business need:** Notify the operator when the system requires attention.

**Expected outcomes:**

- Alert on items moved to error.
- Alert on image-generation failure.
- Alert on blog publication failure.
- Alert on partial calendar execution.
- Alert on LinkedIn token or publication failure.
- Alert on stale campaigns.
- Alert on unhealthy worker or failed n8n workflow.

**Completion outcome:** Important failures and blocked states generate timely, actionable alerts.

**Status:** Closed 2026-07-17 after US-028, US-029, and US-030 acceptance on `192.168.0.194` (`BUILD_REVISION=b67c538`): controlled live smoke for evaluate/report/fail-closed emit plus fixture coverage for all eight alert types. Follow-up enabled 2026-07-17: production webhook emit + n8n Error Trigger → report + daily evaluate/emit schedule. Evidence: [flow-a-operational-alerts.md](../operations/flow-a-operational-alerts.md).

### BL-012 — Consolidate Recovery for Incomplete Campaigns

**Business need:** Provide a consistent recovery model for campaigns that stop before completion.

**Expected outcomes:**

- Identify the last valid stage.
- Resume without repeating successful work.
- Repair inconsistent metadata.
- Classify recovery actions.
- Preserve attempt history.
- Support safe cancellation when recovery is not appropriate.

**Completion outcome:** Incomplete campaigns can be resumed or repaired safely and predictably.

**Status:** Closed 2026-07-18 after US-031 + US-032 acceptance against automated fixture evidence; worker recovery endpoints deployed on `192.168.0.194` (`BUILD_REVISION=018aa36`). Evidence: [bl-012 acceptance](../operations/bl-012-incomplete-campaign-recovery-acceptance-2026-07-18.md), [flow-a-incomplete-campaign-recovery.md](../operations/flow-a-incomplete-campaign-recovery.md).

### BL-013 — Validate Concurrency and Duplicate Execution Protection

**Business need:** Ensure that simultaneous or repeated triggers cannot process the same content twice.

**Expected outcomes:**

- Prevent duplicate post processing.
- Prevent duplicate image generation.
- Prevent duplicate blog publication.
- Prevent duplicate scheduling.
- Prevent duplicate LinkedIn publication.
- Recover abandoned processing claims.
- Validate behavior during restarts.

**Completion outcome:** Concurrent triggers do not create duplicate artifacts or external publications.

**Status:** Closed 2026-07-18 after US-033 + US-034 + US-035 acceptance against automated fixture evidence (not deployed / not operationally validated on the live worker). Evidence: [us-033](../operations/flow-a-concurrency-duplicate-execution-protection-us-033.md), [us-034](../operations/flow-a-concurrency-duplicate-execution-protection-us-034.md), [us-035](../operations/flow-a-concurrency-duplicate-execution-protection-us-035.md).

### BL-014 — Establish Backup and Restore for Editorial State

**Business need:** Protect the files and metadata required to recover the editorial system.

**Expected outcomes:**

- Define backup scope.
- Define retention.
- Verify backup integrity.
- Test restoration.
- Document the recovery procedure.
- Protect calendar, campaigns, runs, posts, images, and LinkedIn artifacts.

**Completion outcome:** Editorial state can be restored from a verified backup.

**Status:** Closed 2026-07-18 after US-036 + US-037 acceptance against automated fixture evidence and operator policy/recovery artifacts (not a live production restore execution on the editorial mount). Evidence: [bl-014 acceptance](../operations/bl-014-editorial-backup-restore-acceptance-2026-07-18.md), [US-036 policy](../operations/editorial-backup-scope-retention-integrity.md), [US-037 recovery](../operations/editorial-backup-restore-recovery.md).

### BL-015 — Implement Flow A LinkedIn Variant Supervision Console

**Business need:** Provide an operator-facing console to supervise Flow A LinkedIn variants after distribution scheduling and before LinkedIn API publication.

**Expected outcomes:**

- Present pending variants with campaign, variant, audience, schedule, and publication state.
- Allow operators to edit variant content before queue authorization.
- Allow operators to defer, reschedule, or cancel variants before queue.
- Persist operator changes traceably.
- Surface publication blocks and integration failures.
- Use a modern, componentized frontend stack for the console without rewriting backend workflows.
- Make the console **calendar-first**: Week as the default operational view, Month as the secondary density view; remove the list as a primary operator surface (US-040G+).
- Open item detail and safe actions from an **event modal** (click the event, not a day dump).
- Prefer **operator-local time** for display, navigation, and editing; keep UTC only as storage/transport.
- Use ephemeral **toast** feedback instead of large persistent success banners.
- Support operator handling of **cancelled** items with clear UX and an approved reopen/reschedule path where product allows.
- Enforce a **maximum of 2 publications per local calendar day** in the supervision plan (anti-spam density).
- Collapse the always-visible filters dock into a **header Search/Filters control** that opens a modal with the current filter controls (US-040L), so Week/Month stay calendar-first without a permanent second filter strip.
- Show **completed blog** calendar items as **published on blog** in schedule visibility (US-040M), distinct from LinkedIn API published.
- Keep the console ready for future public URL operation with Google authentication.
- Provide a modern dark operational UX with low cognitive load, obvious safe actions, and no technical-status-page feel.
- Use worker HTTP capabilities without bypassing publication guards.

**Completion outcome:** Operators can supervise Flow A LinkedIn variants and upcoming editorial publication timing from one modern, calendar-first dark console (Week + Month), opening events into focused modals, working in local time, with toast feedback and density limits, with completed blogs shown honestly as published-on-blog (not planned), and with advanced filters available from a header Search/Filters modal rather than a permanent dock — during the optional pre-send window — without opening multiple raw files or reading technical implementation prose. **US-040G–M Story accepted requires Visual DoD evidence plus an operator walkthrough; Vitest/checkbox completion alone is insufficient.**

**Status:** Closed 2026-07-19 after US-038–US-040M Story accepted (final operator gate: US-040L filters-modal walkthrough on deployed console, including wider-modal polish).

**Successor:** Operator LinkedIn **control center** (postpone / reschedule / cancel / publish now with honest status) is **BL-032** — not a reopen of BL-015.


## P4 — Flow B

**Simplified model (normative for this priority):** Flow B discovers current, objective-aligned topics with AI, generates a blog draft, and stops for **one hard human gate — blog approval**. After approval, content enters the **same path as Flow A** (publish → package → schedule → optional LinkedIn supervision). No mandatory LinkedIn review, no revision-history CMS, and no thematic/audience planner inside P4. Executable stories: **US-074–US-082**. Planning notes: [planning-notes-flow-b-simplification.md](planning-notes-flow-b-simplification.md).

Apply order (OpenSpec):

```text
US-074 → US-075 → US-076 → US-077 → US-078 → US-079 → US-080 → US-081 → US-082
```

**First change applied (docs):** `openspec/changes/define-simplified-flow-b-us-074-075/` — US-074 + US-075 policy; [flow-b-simplified-policy.md](../operations/flow-b-simplified-policy.md). Story accepted; BL-016 closed.
**IDs aligned 2026-07-19** to apply order (US-076 settings … US-082 trigger). Runtime stories follow in separate approved changes.

**Career / content north star:** Attract recruiter and executive attention for senior roles (technical leadership, Solutions Architect, digital transformation, AI) at compensation **≥ ~USD 7,000** — authority positioning, not “senior developer.”

### BL-016 — Define Simplified Flow B

**Status:** Closed 2026-07-19 after US-074/US-075 Story accepted (docs OpenSpec `define-simplified-flow-b-us-074-075`; policy [flow-b-simplified-policy.md](../operations/flow-b-simplified-policy.md)).

**Business need:** Lock the simplified Flow B business process so generation, approval, and post-approval automation stay unambiguous.

**Expected outcomes:**

- Document Flow B as: weekly calendar gap or explicit trigger → AI topic discovery → AI blog draft → operator blog approve/reject → on approve, Flow A path.
- Define the single hard gate as **blog approval** (AI-authored content).
- State explicitly that after blog approval there is **no** mandatory LinkedIn approval path (optional Flow A supervision only).
- Define publication eligibility: unapproved Flow B drafts MUST NOT publish blog or LinkedIn; approved drafts MAY enter Flow A like `ready/` content.
- Encode the career/authority objective as the discovery brief constraint.
- Lock weekly gap policy (next week, gap = 0 posts, Friday default, max 2 drafts, spillover) as documentation (US-075); runtime settings are US-076.
- List non-goals for P4: revision CMS, structured feedback loops, thematic duplication engines, audience-balancing schedulers, hand-maintained topic CMS as a prerequisite.

**Stories:** US-074, US-075.

**Completion outcome:** Flow B has an approved simplified process with a clear blog-only human approval boundary and Flow A reuse after approval.

### BL-017 — Discover Topics and Generate Flow B Blog Drafts

**Business need:** When the pipeline needs new upstream content, AI finds current topics aligned to the career objective and produces a reviewable blog draft (plus image) without publishing.

**Expected outcomes:**

- AI topic discovery from variable sources, constrained by the positioning brief (leadership / architecture / transformation / AI authority; not generic tech-news chase).
- Prefer authority and hireable judgment over trendiness alone; soft preference to avoid repeating recent published themes (hard anti-dup engine out of scope).
- Accept optional weekly-gap context (ISO week, `empty_days[]`) and produce up to `max_drafts_per_weekly_run` (default 2) topic/draft packages per batch.
- Generate a complete blog draft that follows the editorial canon, with required metadata/structure.
- Create or request a hero image as part of the draft package.
- Persist the draft for approval; **never** auto-publish blog or LinkedIn from this step.
- Do not require BL-020 (hand-curated topic backlog) before this capability works.

**Stories:** US-078, US-079.

**Completion outcome:** The system can produce objective-aligned, approval-ready Flow B blog drafts (with image) without publishing.

**Status:** Closed 2026-07-20 after US-078–US-079 Story accepted.

### BL-018 — Approve Flow B Blog Drafts Into Flow A

**Business need:** Let the operator approve or reject AI blog drafts with a simple gate, then hand approved content into Flow A.

**Expected outcomes:**

- Present pending Flow B blog drafts for operator review (including gap-week context when present).
- Support **approve** and **reject** (no mandatory revision-history CMS or structured feedback loop in P4).
- On approve: record approval and promote the draft to Flow A eligibility (e.g. `blog-posts/ready/` or equivalent contract).
- On reject: leave the draft non-eligible for publish; communicate blocked/rejected state clearly.
- After approval, LinkedIn packaging/scheduling/publication follow **Flow A** (including optional supervision) — not a second mandatory review queue.
- Surplus LinkedIn publications after filling gap days schedule onto the **next available** local day(s) under US-040K max 2.

**Stories:** US-080, US-081.

**Completion outcome:** AI blog drafts cannot publish until recorded operator approval; approved drafts proceed on the Flow A path.

**Status:** Closed 2026-07-20 after US-080–US-081 Story accepted.

### BL-019 — Trigger Flow B From Calendar Publication Gaps

**Business need:** Keep LinkedIn cadence filled by detecting **zero-post days in the next operator-local week** and generating upstream blog content via Flow B (typically Friday afternoon for the following week).

**Expected outcomes:**

- Persist editable operator settings in Postgres + console UI (US-076): timezone, enablement, Friday run clock, `min_lead_days`, `max_drafts_per_weekly_run`, etc.
- Implement a **next-week gap sensor** (US-077): gap = day with **0** LinkedIn posts; defaults per planning notes.
- If the target week has gaps and trigger is enabled, start Flow B up to **2** blog drafts (US-082); otherwise clean no-op; ISO-week idempotent.
- After Flow A packaging/scheduling (US-081), surplus LinkedIn publications go to the **next available** local day(s) under US-040K max 2.
- Treat “empty calendar day” as the proxy for needing new upstream content (may not mean “no files on disk”).
- Out of scope for this item: thematic duplication engines, audience balancing as calendar features (variant audience balance remains Flow A packaging).

**Stories:** US-076, US-077, US-082 (apply order: settings → detect → trigger).

**Completion outcome:** Empty days in the next LinkedIn week reliably trigger up to two Flow B blog drafts for operator approval; weeks without zero-post days do not; surplus LinkedIn slots spill forward.

**Status:** Closed 2026-07-20 after US-076–US-077 / US-082 Story accepted. Note: `gap_trigger_enabled` default remains false; n8n export remains inactive until operator enables.

**Policy detail:** [planning-notes-flow-b-simplification.md](planning-notes-flow-b-simplification.md).


## P5 — Editorial Strategy and Measurement

### BL-020 — Create the Editorial Content Backlog

**Business need:** Optionally maintain a hand-curated prioritized topic backlog as an enrichment — **not** a prerequisite for Flow B (AI discovery is the default topic source under P4).

**Expected outcomes:**

- Capture topic, audience, objective, format, priority, status, and target date when operators want a manual queue.
- Link blog topics to potential LinkedIn derivatives.
- Identify dependencies.
- Support prioritization and reprioritization.
- MAY seed or override AI discovery later; MUST NOT block BL-017/BL-019.

**Completion outcome:** Operators who want a hand-curated topic queue have one; Flow B remains runnable without it.

**Status:** Closed 2026-07-21 after US-049–US-050 Story accepted (deployed worker OpenAPI `/editorial/content-backlog`).

**Business need:** Establish a sustainable publishing rhythm for the blog and LinkedIn so the calendar does not promise send times that US-020 cadence will refuse. Interim console/worker density (max 2 publications per local day, US-040K) and the Flow B gap sensor (BL-019) MAY remain until this item supersedes or ratifies them.

**Operator decisions (2026-07-20):** Cadence conflict = same condition that yields `linkedin_publish_blocked_cadence` / auto-queue cadence skip (US-020: minimum **72 hours** between successful LinkedIn publications **within the same campaign**). Console MUST warn visually (red / warning). New scheduling MUST **shift forward** to the next valid slot (also respecting density max 2/local day). If a slot is still conflicted, show the console warning. Existing Scheduled items that conflict MUST be **replanned**. Stories: US-051 → US-087 → US-088 → US-089.

**Expected outcomes:**

- Ratify LinkedIn variant spacing as US-020 72h same-campaign (and clarify density / gap relationship).
- Define blog frequency and LinkedIn frequency (operational intent ≈ fill toward ~2/local day unless superseded).
- Define publishing windows and shift-forward rescheduling when cadence (or density) blocks a candidate slot.
- Surface cadence conflicts in Silverman Authority Manager (Week/Month + EventModal) with a clear warning affordance.
- Prevent new `scheduled_at_utc` placements that are known cadence-infeasible at schedule time.
- Replan already-Scheduled variants that are cadence-infeasible at their current slot.
- Balance audience segments (strategy-level; not a P4 Flow B scheduler).

**Completion outcome:** Publications follow an approved cadence; the calendar and scheduler do not leave operators with Scheduled times that cannot send because of cadence.

**Status:** Closed 2026-07-20 after US-051–US-052 / US-087–US-089 Story accepted.

### BL-022 — Define Business and Content Metrics

**Business need:** Measure whether the content program supports Silverio's professional goals.

**Expected outcomes:**

- Define blog traffic metrics.
- Define LinkedIn reach and engagement metrics.
- Track profile visits and audience growth.
- Track recruiter and executive conversations.
- Track job and consulting opportunities.
- Identify high-performing topics and formats.

**Completion outcome:** The content program has measurable business and editorial outcomes.

**US-053 / US-054 definition (docs):** [business-and-content-metrics.md](../operations/business-and-content-metrics.md) — Story 1: blog traffic, LinkedIn reach/engagement, profile/audience growth; Story 2: recruiter/executive conversations, job/consulting opportunities, high-performing topics/formats.

**Status:** Closed 2026-07-21 after US-053–US-054 Story accepted (docs/contract).

### BL-023 — Use Performance Feedback to Improve Future Content

**Business need:** Turn performance data into better editorial decisions.

**Expected outcomes:**

- Collect metrics consistently.
- Compare themes and variants.
- Identify effective formats.
- Feed insights into future planning.
- Reduce repetition of low-performing content.
- Keep human oversight over strategic changes.

**Completion outcome:** Future editorial decisions are informed by evidence rather than intuition alone.

**US-055 collection procedure (docs):** [business-and-content-metrics.md](../operations/business-and-content-metrics.md) §§14–16 — consistent collection; theme/variant comparison; effective formats (reuses US-054 §8). Log template: [business-and-content-metrics-log-TEMPLATE.md](../operations/business-and-content-metrics-log-TEMPLATE.md).

**US-056 planning-feedback procedure (docs):** [business-and-content-metrics.md](../operations/business-and-content-metrics.md) §§17–19 — feed insights into future planning; reduce low-performing repetition (inverse/complement of §8 / §16); human oversight fail-closed (no auto-mutation of strategy / backlog / Flow B). Log template US-056 blocks: [business-and-content-metrics-log-TEMPLATE.md](../operations/business-and-content-metrics-log-TEMPLATE.md).

**Status:** Closed 2026-07-21 after US-055–US-056 Story accepted (docs/contract).


## P6 — Security and Administration

### BL-024 — Rotate and Review Operational Secrets

**Business need:** Ensure operational credentials remain secure and appropriately managed.

**Expected outcomes:**

- Rotate keys that may have been exposed during testing.
- Verify secure storage.
- Review permissions.
- Confirm secrets are absent from Git, logs, and workflow exports.
- Define ownership and rotation cadence.

**Completion outcome:** Operational secrets are current, protected, and auditable.

**Status:** **Closed 2026-07-21** — US-057 waived; US-058 + US-059 Story accepted.

**US-058:** [operational-secrets-permissions-review.md](../operations/operational-secrets-permissions-review.md); [us-058-permissions-review-2026-07-21.md](../operations/us-058-permissions-review-2026-07-21.md).

**US-059:** [operational-secrets-ownership-cadence.md](../operations/operational-secrets-ownership-cadence.md) — ownership + cadence SoT (90/180/365 + on-suspicion).

### BL-025 — Formalize LinkedIn Token Management

**Business need:** Define the full lifecycle of LinkedIn authentication tokens.

**Expected outcomes:**

- Store tokens securely.
- Handle renewal and expiration.
- Support revocation.
- Detect invalid tokens.
- Separate development and production credentials.
- Document recovery.

**Completion outcome:** LinkedIn token management is secure, predictable, and recoverable.

**Status:** **Closed 2026-07-21** — US-060 + US-061 Story accepted (docs/contract).

**SoT:** [linkedin-token-management.md](../operations/linkedin-token-management.md).

### BL-026 — Review Service Permissions and Exposure

**Business need:** Reduce the attack surface of the worker, n8n, ComfyUI, Docker, shared filesystem, and public checkout.

**Expected outcomes:**

- Apply least privilege.
- Review open ports.
- Review authentication.
- Review allowed paths.
- Separate secrets.
- Document accepted exposure.

**Completion outcome:** Services and files are exposed only as required for operation.

**Status:** **Closed 2026-07-21** — US-062 + US-063 Story accepted (docs/contract + live review).

**SoT:** [service-permissions-and-exposure.md](../operations/service-permissions-and-exposure.md).


## P7 — Technical Debt and Maintenance

### BL-027 — Correct Stale Flow A Readiness Defaults

**Business need:** Remove obsolete revision assumptions from readiness validation.

**Expected outcomes:**

- Identify stale expected revisions.
- Replace brittle commit assumptions.
- Avoid false failures.
- Preserve valid readiness checks.
- Document the new baseline.

**Completion outcome:** Flow A readiness checks remain accurate as the repository evolves.

### BL-028 — Establish a Warning and Test Quality Baseline

**Business need:** Create a known baseline for test-suite warnings and code-quality signals.

**Expected outcomes:**

- Run the full suite.
- Inventory warnings.
- Correct root causes where possible.
- Separate inherited warnings from new warnings.
- Document the baseline.
- Maintain zero new warnings.

**Completion outcome:** The team can identify whether a change introduces new quality problems.

**Status:** **Closed 2026-07-21** — US-067 + US-068 Story accepted (docs/contract + suite baseline run).

**SoT:** [warning-and-test-quality-baseline.md](../operations/warning-and-test-quality-baseline.md).

### BL-033 — Clear Pytest Suite Debt and Inherited Warnings

**Business need:** Before continuous integration (BL-029), restore a green pytest suite and eliminate the inherited warning recorded in the BL-028 baseline so CI does not start red and “zero new warnings” is measurable from a clean baseline.

**Expected outcomes:**

- Fix or correctly realign the known failing pytest nodes from the BL-028 baseline evidence.
- Eliminate the inherited `StarletteDeprecationWarning` (FastAPI/Starlette TestClient + `httpx`) by root-cause remediation (dependency/API upgrade path preferred over broad suppression).
- Re-run full pytest with warnings visible; achieve **0 failed** and **0 warnings** (or document only environment noise, not inherited product/third-party warnings).
- Update the warning/test quality baseline evidence so inherited warning W1 is cleared and suite debt is no longer listed as open.
- Preserve Vitest green; do not weaken assertions to hide real regressions.

**Completion outcome:** Full pytest is green with zero suite warnings, and the BL-028 baseline is refreshed to a clean bar ready for BL-029 CI.

**Prerequisite / ordering:** Complete **before** treating BL-029 as a hard gate on `main`.

**Stories:** US-090.

**Status:** **Closed 2026-07-21** — US-090 Story accepted (suite green + W1 cleared).

**Evidence:** [us-090-pytest-suite-debt-clearance-2026-07-21.md](../operations/us-090-pytest-suite-debt-clearance-2026-07-21.md).

### BL-029 — Establish Continuous Integration

**Business need:** Run repository validation automatically on proposed changes.

**Expected outcomes:**

- Run tests.
- Validate specifications.
- Validate YAML and JSON.
- Check whitespace and repository consistency.
- Scan for secrets.
- Block invalid changes.

**Completion outcome:** Invalid changes are detected before they reach the main branch.

**Status:** **Open / deferred** — larger iteration (CI + deploy discipline); not addressed in BL-030.

### BL-030 — Maintain Current Project and Runtime Context

**Business need:** Keep business, technical, and operational documentation aligned with reality.

**Expected outcomes:**

- Update current-state documentation when capabilities change.
- Update runtime state after deployment or live validation.
- Detect contradictions.
- Prevent historical documents from being treated as current.
- Keep Cursor and repository guidance aligned.

**Completion outcome:** Project context remains accurate, current, and trustworthy.

**Status:** **Closed 2026-07-21** — US-071 + US-072 + US-073 Story accepted (docs/contract + depth-C audit + live RUNTIME-STATE refresh). **BL-029 remains open.**

**SoT:** [project-runtime-context-maintenance.md](../operations/project-runtime-context-maintenance.md). Evidence: [us-071-us-073-context-maintenance-audit-2026-07-21.md](../operations/us-071-us-073-context-maintenance-audit-2026-07-21.md).

### BL-031 — Persist Editorial Calendar in Database

**Business need:** Keep master editorial calendar / schedule state durable outside the editorial filesystem so a code deploy or mount mistake cannot wipe publication planning.

**Expected outcomes:**

- Create PostgreSQL database `silverman_linkedin_db` on `local-ai-stack`.
- Persist calendar items and due times in that database as source of truth.
- Keep worker HTTP calendar contracts stable for n8n and the supervision console.
- Support operator-gated import from legacy `calendar.json` when present.
- Document database backup ownership separate from BL-014 filesystem packages.

**Completion outcome:** Calendar schedule state survives editorial mount wipe and code sync; operators can plan and supervise from database-backed calendar reads.

**Status:** Closed 2026-07-19 after US-041 Story accepted (cutover smoke previously recorded on `192.168.0.194:8010`; does not restore historically wiped calendar rows).

## P8 — Platform evolution

### BL-034 — Separate Operator UI from Worker API

**Priority:** **Immediate / next** (operator 2026-07-21). Remaining Story accepted gates for US-093–US-095; Google auth activation is **BL-035**.

**Business need:** Deploy and evolve the operator console independently from the worker API while preserving UAT/prod environment separation (BL-029).

**Expected outcomes:**

- Serve the operator UI as a deployable artifact/service distinct from the worker API process (UI no longer solely embedded static assets inside the API as the only production path).
- Keep typed HTTP contracts: browser → API; n8n → API only (ADR-0001 unchanged).
- Pair UI and API per environment (UAT UI talks to UAT API; prod UI talks to prod API) — no cross-environment defaults (US-094).
- Preserve existing operator capabilities during migration; fail closed when API URL/auth is misconfigured.
- **Hard independence (US-096):** API artifact has no operator UI surface; UI artifact has no API internals except the configured HTTP base URL (and pairing) to consume the API—real-world frontend/backend split.
- Document topology in CURRENT-STATE / RUNTIME-STATE when live.

**Completion outcome:** Operators use a UI layer that can be versioned and deployed separately from the API, with clear UAT vs prod pairing, and with UI/API packaged as independent projects (no embedded console leftover in the API).

**Status:** **Open** — US-093 / US-094 / US-095 implemented and LAN-deployed (Story accepted pending). **US-096 Story accepted** 2026-07-22 (operator verified API `:8010` no longer serves the console UI; exclusive path `:8011`). BL-034 remains open until US-093 / US-094 / US-095 are Story accepted.

**Depends on / aligns with:** BL-029 UAT/prod pairing (**aligns**). Does not replace Google login (**BL-035** / US-097–US-099). US-096 depends on US-093/US-094; prefer US-095 (or equivalent regression) before removing the embedded compatibility path.

### BL-035 — Authenticate the Operator Console With Google

**Priority:** **Immediate / next** (operator 2026-07-22) after BL-034 separated UI path.

**Business need:** Expose Silverman Authority Manager on the public internet via a Cloudflare Tunnel **front-only** topology while keeping the worker API private, and replace browser API-key paste with Google-authenticated operator access limited to approved emails.

**Expected outcomes:**

- Operators sign in with Google (OIDC); only allowlisted accounts may use the console: `silverio.bernal@gmail.com` and `ltmoralesp84@gmail.com` (fail closed for everyone else).
- The public console path does **not** require (and MUST NOT ship) the worker API key in the browser; console→API auth uses an operator JWT or equivalent secure session credential the worker validates.
- **Only the operator UI** is published through Cloudflare Tunnel (or equivalent public ingress). The worker API remains **not** internet-exposed (LAN / private network only). The browser reaches worker capabilities without a public API hostname (private UI→API hop such as same-origin reverse proxy / internal Docker network / equivalent).
- n8n and other machine clients continue to call the worker with the existing API-key HTTP auth (ADR-0001 unchanged); UI is never an n8n target.
- Preserve US-040D injectable auth boundary and separated-UI contracts (BL-034); do not rewrite Flow/LinkedIn business screens for auth.
- Document live topology in CURRENT-STATE / RUNTIME-STATE / ubuntu deploy when activated; no secrets in docs or HTTP responses.

**Completion outcome:** Approved operators open the public console URL, sign in with Google, and supervise via the private API path without pasting a worker API key; unapproved Google accounts and unauthenticated callers are blocked; the worker API is not publicly reachable.

**Status:** **Closed** — US-097 / US-098 / US-099 **Story accepted** 2026-07-23 (operator). Live public UI `https://authority.silverman.pro` with Google allowlist + operator JWT; worker API private; same-origin private hop. UI polish follow-up **BL-036** / **BL-037** Story accepted and closed 2026-08-03.

**Depends on / aligns with:** BL-034 separated UI (US-093–US-096). Extends US-040D readiness into activation. Aligns with BL-026 least-privilege exposure (API stays private). Does **not** establish full BL-029 CI/UAT. Does **not** mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. Does **not** introduce n8n Execute Command.

**Apply order (OpenSpec):**

```text
US-097 → US-098 → US-099
```

### BL-036 — Polish Operator Console Shell for Daily Use

**Priority:** **Immediate / next** (operator 2026-07-28) — explicit follow-up after BL-035 (UI polish, especially mobile).

**Business need:** After Google sign-in on the public console, daily operators still face chrome that wastes viewport: a full-width authenticated session banner that restates ADR/disclaimer copy, a crowded header of peer-level buttons, and an operational metric strip that works on desktop but forces long scroll on mobile before the calendar. The console should feel like other modern apps — compact identity, menus for secondary actions, calendar-first on small screens — without weakening auth honesty or dry-run safety.

**Expected outcomes:**

- Replace the persistent full-width authenticated session strip with compact account/session chrome (avatar or equivalent + menu), similar to common consumer apps; post-login success feedback is brief/transient (toast or short-lived), not a permanent educational banner.
- Keep sign-in / expired / forbidden / service-unavailable states unmistakable when action is required; do not hide auth failures inside a menu that looks “fine.”
- Collapse secondary header actions (Gap settings, Content backlog, Flow B drafts, and similar) into a clear overflow/menu pattern so Week/Month, Filters, Refresh, and dry-run stay primary.
- Quiet or relocate long enablement/disclaimer prose so it does not compete with the calendar (details remain available on demand / in diagnostics).
- Reflow the operational count cards on mobile so operators reach Week/Month without excessive vertical scroll through seven large boxes (desktop strip behavior may remain).
- Preserve ADR-0001 (n8n → worker HTTP only), Google allowlist + operator JWT path, US-083 honest LinkedIn vs blog labels, and dry-run vs commit clarity.

**Completion outcome:** An authenticated operator opens the console on desktop and mobile, sees a calm header with calendar first, manages session from a compact account control, and reaches schedule work without a permanent post-login lecture banner or a mobile metric gauntlet.

**Stories:** US-100, US-101, US-102.

**Status:** **Closed** — US-100 / US-101 / US-102 **Story accepted** 2026-08-03 (operator). Compact AccountMenu, Tools overflow, and mobile metrics reflow live on Authority Manager. OpenSpec archives `2026-07-29-compact-operator-console-session-chrome-us-100`, `2026-07-29-collapse-operator-console-secondary-header-menus-us-101`, `2026-07-29-responsive-operator-console-mobile-metrics-us-102`.

**Depends on / aligns with:** BL-035 closed (Google + front-only UI). Extends BL-015/BL-032 chrome without reopening those items. Does **not** implement sequence-block projection (BL-037). Does **not** mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. Does **not** introduce n8n Execute Command.

**Apply order (OpenSpec):**

```text
US-100 → US-101 → US-102
```

### BL-037 — Make Missed LinkedIn Sends Diagnosable and Current in the Console

**Priority:** **Immediate / next** (operator 2026-07-28) — after the 2026-07-28 due-variant miss (sequence skip while calendar still showed Scheduled).

**Business need:** When a scheduled LinkedIn variant does not send (e.g. auto-queue `linkedin_publish_auto_queue_skipped_sequence` because an earlier campaign variant is still awaiting publication), the operator must see why from Silverman Authority Manager and apply corrections there — not by SSH, cron logs, or ad-hoc metadata edits. Cadence already has proactive console projection (US-087) and repair paths (US-088/US-089); sequence and “due but not sent” do not. The console also only refreshes on manual Refresh / after mutations, so live schedule truth drifts until the operator remembers to reload.

**Expected outcomes:**

- Project sequence (and related due-but-not-sent / auto-queue skip) blockers onto schedule visibility and EventModal in plain language, analogous to US-087 cadence conflict — without claiming LinkedIn API published.
- Name the blocking earlier variant (or stable reason) and offer operator next steps already owned by the control center where applicable (open earlier item, postpone, cancel, publish now, replan) — no silent SSH fixes as the happy path.
- Do not invent a second publish pipeline; reuse existing worker publish-due / cancel / defer / supervision contracts.
- Keep schedule and pending-supervision data reasonably current via periodic authenticated refresh while the console is open (pause or defer when an edit modal has unsaved work; fail closed on auth expiry).
- Preserve sequence/cadence guards (US-020); `publish_now` still does not bypass sequence; failed/cancelled earlier variants continue to release the chain per existing specs.

**Completion outcome:** When a due LinkedIn item does not go live, the operator can see the blocker in the console, understand the next step, apply an approved correction, and trust that the calendar updates without relying on remote logs for routine diagnosis.

**Stories:** US-103, US-104, US-105.

**Status:** **Closed** — US-103 / US-104 / US-105 **Story accepted** 2026-08-03 (operator). Sequence projection + resolve path + periodic schedule refresh live on Authority Manager. OpenSpec archives `2026-07-29-show-sequence-due-but-not-sent-blockers-console-us-103`, `2026-07-29-resolve-sequence-blockers-from-console-us-104`, `2026-07-29-periodically-refresh-console-schedule-data-us-105`.

**Depends on / aligns with:** BL-032 control center (US-083–US-086), BL-021 cadence console (US-087–US-089), US-020 sequence/cadence guards. Complements BL-036 shell polish (does not replace it). Does **not** activate undocumented server cron as product SoT. Does **not** mutate LinkedIn enablement. Does **not** introduce n8n Execute Command.

**Apply order (OpenSpec):**

```text
US-103 → US-104 → US-105
```

### BL-038 — Modernize Silverman Authority Manager Into a Real Operational Console

**Priority:** **Immediate / next sprint** (operator 2026-08-03) — one coordinated UX/product sprint after BL-036 and BL-037 closed.

**Business need:** Silverman Authority Manager is technically functional, but it still exposes too much backend language and too little operational administration. Operators should not have to understand “campaign”, `campaign_id`, `variant_id`, `publish_state`, stale execution claims, OAuth/token edge cases, or hidden Tools modals to run the content system. The console must become a modern dark operational app that helps the operator decide what needs attention, manage articles and their LinkedIn publications, recover stuck work, understand LinkedIn health, approve AI drafts, manage backlog, and operate from laptop or phone.

**Sprint objective:** Transform the console from a LinkedIn-variant supervision surface into a usable administration product for the complete editorial operation, while preserving existing backend contracts and OpenSpec discipline.

**Expected outcomes:**

- Reframe visible operator language from technical campaign jargon to editorial/operational concepts: **Articles**, **LinkedIn publications**, **Drafts IA**, **Backlog**, **Calendar**, **System health**, and **ID técnico** only in diagnostics.
- Introduce app-level navigation that uses screen width well on desktop and remains usable on mobile; do not overload the top header with every capability.
- Add an operational **Inicio / Action Inbox** that prioritizes what needs attention now: blocked/failing publications, AI drafts waiting approval, calendar gaps, stale/incomplete articles, LinkedIn connection issues, and hidden critical items.
- Add an **Artículos** administration area that treats each Flow A campaign as the technical record for one article/blog post, showing pipeline status, derived LinkedIn publications, schedule health, and next actions without forcing raw metadata inspection.
- Add a controlled **Markdown article upload** path inside Authority Manager so an operator can submit one `.md` article, validate it, optionally leave it in Flow A ready intake, or execute the existing Flow A ready path immediately without filesystem access.
- Add a **Recovery Center** that exposes existing incomplete-campaign/stale recovery capabilities in a safe, operator-facing way: inspect, resume, repair, clear stale execution claim when eligible, or cancel recovery.
- Add **LinkedIn Health** so OAuth/token status, publish guard state, missing reauthorization, failed/blocked publication reasons, and last successful send are visible and actionable without confusing them with operator session expiry.
- Improve the **Calendar** into a planning/control surface with month/week coexistence, selected-day agenda, quick action access, density/cadence/sequence warnings, and clear distinction between blog published, scheduled LinkedIn, waiting to send, and live on LinkedIn.
- Promote **Drafts IA** and **Backlog** from hidden secondary Tools into first-class work areas with list/detail workflows and clear relationship to the calendar.
- Keep dark theme and modern SaaS/product UX as an acceptance constraint, not a cosmetic afterthought.
- Preserve current control-center capabilities from BL-032 / BL-036 / BL-037 and avoid backend rewrites unless a US explicitly requires a small additive endpoint.

**Completion outcome:** An operator can open the public Authority Manager from phone or laptop, understand the editorial operation in less than a minute, see what needs action first, administer articles and LinkedIn publications, recover stuck work, approve AI drafts, manage backlog, and verify system health without SSH, raw JSON, or backend terminology as the primary experience.

**Stories:** US-106, US-107, US-108, US-113, US-109, US-110, US-111, US-112.

**Apply order (OpenSpec):**

```text
US-106 → US-107 → US-108 → US-113 → US-110 → US-109 → US-111 → US-112
```

**Sprint guidance:** These stories belong to one sprint but MUST remain individually verifiable. OpenSpec changes may implement them sequentially or in a coordinated branch, but no story is accepted solely because the console “looks better.” Each story must demonstrate a specific operator decision or administrative action that became clearer, faster, or newly possible.

**Status:** **Open — only US-113 remains active.** US-106–US-112 are Story accepted by operator as the completed console modernization base. **US-113 implemented (pytest + Vitest); Story accepted pending operator walkthrough** for console-driven Markdown ingest using the existing Flow A ready path. OpenSpec change `upload-and-execute-markdown-article-from-authority-manager-us-113`. BL-038 remains open until US-113 is Story accepted.

**Depends on / aligns with:** Builds on BL-035 public Google-authenticated console, BL-036 shell polish, BL-037 freshness/blocker diagnosis, BL-032 LinkedIn control center, BL-012 incomplete-campaign recovery, BL-020 backlog, BL-016–BL-019 Flow B, and the existing Flow A ready/intake path. Does **not** reopen closed BLs. Does **not** rename backend `campaign_id`, mutate publication enablement, change cadence/sequence rules, expose the worker API publicly, introduce n8n Execute Command, create a second ingest pipeline, accept uploaded images, or replace React solely for aesthetics.
