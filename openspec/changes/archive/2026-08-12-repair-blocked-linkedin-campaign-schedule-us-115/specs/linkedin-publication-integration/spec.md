## ADDED Requirements

### Requirement: Campaign-level LinkedIn schedule repair

The worker SHALL expose a campaign-level LinkedIn schedule repair service for one Flow A campaign. The service MUST support preview by default (`dry_run=true`) and real apply (`dry_run=false`). The service MUST NOT call the LinkedIn API, DeepSeek, ComfyUI, Git, n8n, or any browser-owned scheduler.

The repair service MUST analyze the campaign as a whole and produce a deterministic plan that:

- keeps variants with `publish_state` `published` unchanged and preserves all LinkedIn publication evidence;
- refuses to mutate variants with `publish_state` `failed` and reports that the existing failed-publication recovery path is required;
- skips/carries variants with `publish_state` `cancelled`;
- selects eligible variants with `publish_state` `pending` or `queued`;
- orders selected variants by canonical audience sequence;
- proposes new `scheduled_at_utc` values using existing approved cadence/density/window feasibility helpers;
- preserves the existing campaign strategy rather than allowing the operator to bypass sequence or cadence silently.

When `dry_run=true`, the service MUST return the complete plan and MUST NOT mutate campaign metadata.

When `dry_run=false`, the service MUST apply the feasible plan atomically for the campaign. If any selected eligible variant cannot be placed in a feasible slot, the service MUST fail closed and MUST NOT partially mutate the campaign.

For a real repair, the service MUST update `scheduled_at_utc` for moved `pending` and `queued` variants. For `queued` variants, the service MUST also update `publish_after_utc` to the same value. For `pending` variants whose only automatic-send blocker is prior operator defer/replan supervision, the service MUST clear the stale auto-queue exclusion by setting `operator_supervision.auto_queue_eligible` to true and recording a repair audit event. The service MUST NOT change `publish_state` to `queued` or `published`.

The repair audit MUST record at least: action `repair_campaign_schedule`, repair timestamp, previous schedule, new schedule, actor, source, reason when supplied, and enough blocker/plan context for the operator to understand why the repair occurred. Audit metadata MUST NOT include LinkedIn tokens, raw API bodies, or variant body text.

#### Scenario: Preview returns campaign repair plan without mutation

- **GIVEN** a Flow A campaign with published earlier variants and pending/deferred later variants that are sequence-blocked or cadence-infeasible
- **WHEN** the repair service is called with `dry_run=true`
- **THEN** it returns `status=completed`, `metadata_written=false`, and per-variant plan rows showing current schedule, proposed schedule, outcome, and blocking/skipped reasons
- **AND** campaign metadata is unchanged

#### Scenario: Apply repairs eligible pending variants in sequence

- **GIVEN** a Flow A campaign with published earlier variants, a pending earlier variant blocked by stale defer/replan supervision, and a later pending follower
- **WHEN** the repair service is called with `dry_run=false`
- **THEN** eligible pending variants are rescheduled in canonical sequence to feasible future slots
- **AND** prior stale `auto_queue_eligible=false` supervision on those pending variants no longer blocks automatic publishing after the new due time
- **AND** `publish_state` remains `pending`
- **AND** audit history records the campaign repair

#### Scenario: Queued repair keeps queue truth aligned

- **GIVEN** an eligible queued variant is included in a real repair
- **WHEN** its schedule is moved
- **THEN** both `scheduled_at_utc` and `publish_after_utc` are updated to the new UTC time
- **AND** `publish_state` remains `queued`

#### Scenario: Failed variants are not silently repaired

- **GIVEN** a campaign contains a failed LinkedIn variant
- **WHEN** campaign schedule repair is previewed or applied
- **THEN** the failed variant is reported as requiring failed-publication recovery
- **AND** the repair service does not change its `publish_state`, schedule, failure evidence, retry counters, or recovery history

#### Scenario: No partial mutation on infeasible plan

- **GIVEN** at least one eligible selected variant cannot be placed in a feasible slot
- **WHEN** campaign schedule repair is called with `dry_run=false`
- **THEN** the response is failed with stable no-feasible-slot evidence
- **AND** no campaign metadata is written

### Requirement: Campaign repair remains distinct from publish-now override

Campaign schedule repair MUST reorganize eligible future publication metadata so the existing automatic scheduler can proceed. It MUST NOT publish immediately, bypass sequence, bypass cadence, mark a variant as published, or act as an admin override for failed or already-live posts.

#### Scenario: Repair does not publish

- **WHEN** campaign schedule repair succeeds
- **THEN** no LinkedIn API post is created
- **AND** no variant becomes `published`
- **AND** the next real publication still occurs through the existing publish-due path
