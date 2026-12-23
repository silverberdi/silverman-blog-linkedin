# Design

## Context

See `proposal.md` for the user-visible problem. The canonical specs already distinguish LinkedIn density from Blog saturation, but `local_day_density.evaluate_local_day_density()` currently loads both item types and counts them in one total. LinkedIn schedule feasibility, supervision defer/reopen, Flow B spill, and Blog calendar schedule-update code reuse this evaluator, so the implementation leak crosses several worker paths.

## Goals / Non-Goals

**Goals:**

- Make the evaluator accept an explicit channel scope and count only items belonging to that scope.
- Preserve the existing limits and time semantics: LinkedIn max 2 per operator-local day; Blog max 1 per UTC day where its existing scheduler applies.
- Keep current LinkedIn 72-hour same-campaign cadence and sequence guards unchanged.
- Keep X out of the density evaluator and preserve its disabled-by-default/provider-control behavior.
- Make failures identify the channel whose capacity is exhausted.

**Non-Goals:**

- Changing the LinkedIn max-2 limit, Blog max-1 rule, or 72-hour cadence policy.
- Designing a shared cross-channel quota or changing X/Buffer quotas.
- Replanning existing schedules or mutating stored publication metadata.
- Activating n8n, cron, LinkedIn publishing, or X publishing.

## Decisions

### 1. Add explicit channel scope to the shared evaluator

`evaluate_local_day_density()` and the schedule-feasibility wrapper will receive a required/validated channel scope (`blog` or `linkedin`) at each production call site. The evaluator will load only the relevant records before counting occupancy. This keeps one implementation for timezone/day bucketing while preventing one channel from consuming another’s capacity.

**Alternative considered:** maintain one evaluator and subtract the other channel afterward. Rejected because it leaves ambiguous callers and makes future X integration likely to reintroduce the same bug.

### 2. Keep channel-specific limits at their existing owners

LinkedIn callers retain `MAX_DENSITY_MEMBERS_PER_LOCAL_DAY = 2`. Blog schedule-update callers retain their existing one-blog-per-UTC-day validation. X does not call this evaluator. No new global configuration value is introduced.

**Alternative considered:** introduce a single configurable “all channels per day” setting. Rejected because it recreates the product problem and would make independent channel planning impossible.

### 3. Preserve current API contracts while improving error context

Existing stable error codes remain valid for their channel. Where response payloads or UI messages currently say only “day full,” add the channel label/source field or map the existing code to a channel-specific message. No endpoint, authentication, or n8n contract changes are needed.

### 4. Verify at the worker boundary and the console boundary

Unit tests will cover evaluator isolation and each caller family; integration tests will schedule a Blog and LinkedIn item on the same local day and prove both succeed independently. Frontend tests will assert that capacity messaging names the affected channel. Existing schedules are read-only during rollout.

## Risks / Trade-offs

- **[Hidden caller still uses the shared default]** → remove implicit production defaults, update every call site, and add a repository search/test assertion for channel-scoped calls.
- **[Existing over-capacity schedules appear after the fix]** → do not auto-repair or move stored schedules; only new mutations use independent capacity, and the console reports current channel occupancy honestly.
- **[Timezone mismatch]** → retain the existing operator-local timezone path for LinkedIn and the existing UTC-day Blog rule; add tests around midnight boundaries.
- **[X is accidentally included later]** → keep X out of the evaluator type/allowed values and add a regression test that X rows do not affect either channel count.

## Migration Plan

1. Implement the channel-scoped evaluator and update all worker callers.
2. Add focused worker and frontend regression tests; run OpenSpec validation and the production build.
3. Deploy through GitHub Actions and verify health plus same-day Blog/LinkedIn scheduling behavior without activating n8n/cron or X.
4. Roll back by reverting the deployment commit if production verification fails; no data migration is required.
