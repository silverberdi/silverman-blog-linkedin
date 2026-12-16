## 1. Product / OpenSpec

- [x] Register US-115 under BL-038 as campaign-level LinkedIn schedule repair.
- [x] Add requirements for backend repair preview/apply and console UX.
- [x] Validate OpenSpec strictly.

## 2. Backend

- [x] Add `POST /repair-linkedin-campaign-schedule` with `dry_run=true` default.
- [x] Implement campaign repair planner for one Flow A campaign:
  - preserve `published` variants and publication evidence;
  - do not mutate `failed` variants;
  - skip/carry cancelled variants;
  - replan eligible `pending` / `queued` variants in canonical sequence;
  - use existing cadence/density/window feasibility helpers;
  - fail closed if no feasible full plan exists.
- [x] Apply repair atomically per campaign with CAS.
- [x] Write append-only operator audit metadata for every changed variant.
- [x] Add pytest coverage for preview, apply, failed/cancelled exclusions, sequence order, and no mutation on dry-run/failure.

## 3. Frontend

- [x] Add typed API client/types for repair preview/apply.
- [x] Add EventModal action **Reparar programación** for LinkedIn campaign items with blockers or multiple awaiting variants.
- [x] Show preview plan with blockers, current schedule, proposed schedule, skipped items, and what will not be touched.
- [x] Require explicit confirmation for real apply and refresh schedule/action inbox after success.
- [x] Add Vitest coverage for visible action, dry-run preview, confirmation/apply, and blocked/no-plan messaging.

## 4. Validation / Deploy

- [x] Run focused pytest and Vitest suites.
- [x] Run frontend build.
- [x] Update runtime/current-state docs after deploy.
- [x] Deploy to server and verify endpoint + console availability.
