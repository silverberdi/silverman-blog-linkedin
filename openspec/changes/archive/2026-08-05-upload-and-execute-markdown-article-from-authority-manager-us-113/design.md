## Context

See proposal.md for motivation (BL-038 / US-113). US-106–US-112 are Story accepted; Artículos already lists/details articles but has no Markdown ingest path. Flow A ready intake today is filesystem + n8n HTTP: scan `blog-posts/ready/` via `POST /process-ready`, then publish → package → schedule → `POST /complete-flow-a-ready-path`. Console mutations already authenticate via `require_api_key` (API key **or** operator JWT cookie). Ready-post validation, image generation, blog handoff, LinkedIn package/schedule, and concurrency guards already exist as worker services—US-113 must compose them, not replace them.

## Goals / Non-Goals

**Goals:**

- Smallest coherent additive worker HTTP surface for multipart preview + ready-only commit + process-now orchestration.
- Reuse existing validation and Flow A ready-path services; server-owned destinations; dry-run/commit honesty; idempotency/single-flight.
- Artículos stepper/modal that consumes those endpoints with Spanish operator honesty and post-success navigation/refresh.

**Non-Goals:**

- Second ingest/parser/scheduler/image pipeline; browser-owned worker; uploaded images; LinkedIn API publish from this path.
- Rewriting n8n Flow A workflow contracts; enablement/cadence/sequence engine changes; public worker exposure; reopening US-106–US-112 product depth.

## Decisions

### Decision 1: Two logical operations, one upload capability module

**Choice:** Implement a dedicated worker module (for example `authority_manager_article_upload.py`) with HTTP routes under a clear prefix such as:

- `POST /authority-manager/articles/upload/preview` — multipart → validate + plan (always non-mutating)
- `POST /authority-manager/articles/upload/commit` — multipart (or content hash + prior preview token) + `mode` ∈ {`ready_only`, `process_now`} + `dry_run`

**Why:** Keeps console auth/audit concerns separate from n8n’s `POST /process-ready` scan contract while still writing into the same ready folder and calling the same downstream services.

**Alternatives considered:**

| Alternative | Why not |
|-------------|---------|
| Extend `POST /process-ready` to accept multipart | Couples n8n scan semantics to browser upload; harder dry-run/audit story |
| Browser writes via a generic file-write endpoint | Path control and validation would be weaker; invents a second ingest shape |
| Console calls publish/package/schedule as separate browser steps | Browser-owned orchestration; fragile; duplicates n8n; worse single-flight |

Exact path names may be adjusted at apply time if an existing Authority Manager namespace pattern is preferred, but the preview vs commit and `ready_only` vs `process_now` split is normative.

### Decision 2: Process-now is server-side orchestration of existing services

**Choice:** Process-now runs a shared orchestration function on the worker that, after validated write into ready (or equivalent accepted source placement), invokes the existing service sequence used by the ready-folder path:

1. Ready-post validation (shared with intake)
2. Blog publish / image generation path (`publish_blog_post` / configured image provider) per current flags
3. LinkedIn package generation
4. LinkedIn distribution scheduling by configured strategy
5. Ready-path completion / source lifecycle + calendar refresh (`complete_flow_a_ready_path` or shared helpers it already uses)

**Why:** Matches US-113 “same backend Flow A ready processing path” and avoids a second pipeline. Prefer calling Python service functions (or a thin internal orchestrator) rather than HTTP-loopback to self, unless apply discovers an existing internal orchestrator already used elsewhere.

**Alternatives considered:**

| Alternative | Why not |
|-------------|---------|
| Only write to ready and trigger n8n webhook | Adds n8n dependency for interactive console path; slower/unclear progress UX |
| Reimplement steps in the frontend | Forbidden by story; ADR-0001 spirit (worker owns side effects) |
| Call LinkedIn publish-due as part of process-now | Direct LinkedIn send is explicitly out of scope |

**Note on `complete_flow_a_ready_path`:** That endpoint completes lifecycle **after** schedule. Process-now orchestration MUST include the earlier steps, not only the completion seam. Design treats `complete_flow_a_ready_path` as the final completion helper, not the entire ready path.

### Decision 3: Preview never writes; commit may stage then promote

**Choice:** Preview validates bytes in a temporary/staging buffer (or in-memory) under the editorial base, never leaving durable ready/queued/processed artifacts. Commit either (a) atomically writes normalized Markdown into `blog-posts/ready/` (ready-only), or (b) writes then runs process-now orchestration (process-now). Cleanup temporary files on all paths.

**Why:** Guarantees preview/dry-run non-mutation and confines path handling to the worker.

### Decision 4: Auth, audit, and operator identity

**Choice:** Protect routes with existing `require_api_key` (API key or operator JWT). Capture operator identity from the validated operator session when present for audit metadata; machine API-key callers record a non-secret caller class (for example `api_key`) without storing the key.

**Why:** Matches console public-URL readiness and existing US-098 dual-accept auth without new auth topology.

### Decision 5: Idempotency and single-flight keys

**Choice:**

- Identity key = canonical normalized slug/filename (+ content hash where needed for same-slug different-content collisions).
- Ready-only: reject or return idempotent already-present when collision checks hit existing intake/campaign/calendar records.
- Process-now: take/reuse existing Flow A execution claim / concurrency protections for the campaign identity; overlapping commits fail closed with actionable already-in-progress.
- Optional short-lived preview fingerprint (content hash) on commit to detect stale retries—only if needed to prevent double-submit races; do not invent a large new token subsystem if claim + collision checks suffice.

**Why:** Aligns with `flow-a-concurrency-duplicate-execution-protection` without redefining those rules.

### Decision 6: Frontend surface

**Choice:** Add upload entry on `ArticulosWorkArea` (primary button) opening a dedicated stepper component (modal or full-panel). Typed API client methods for preview/commit. Reuse global dry-run flag and existing refreshAll / schedule-visibility / pending-supervision refresh patterns used by US-105/US-107/US-108. Spanish labels per US-106 language rules; `campaign_id` only as ID técnico in diagnostics/result details.

**Why:** Smallest UI delta on the already Story-accepted Artículos area.

### Decision 7: Error vocabulary

**Choice:** Map worker stable error codes to Spanish operator messages in the console. Keep codes in JSON for diagnostics; never put absolute mount paths or secrets in primary `message` fields.

**Why:** Matches US-113 actionable-error AC and existing console honesty patterns.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Process-now is long-running (image gen) and may time out HTTP | Return structured progress/result payload; keep orchestration synchronous for v1 if existing publish path already is; if timeouts appear, add polled job status only as apply-time necessity (prefer not inventing a job system unless required) |
| Partial failure mid-sequence leaves incomplete campaign | Reuse existing lifecycle/error moves + Recovery Center destinations; do not invent success |
| Double-click creates duplicates | Disable commit control while in-flight; server single-flight + collision checks |
| Preview planner cannot compute LinkedIn slots | Return partial preview with clear “schedule plan unavailable” rather than inventing slots |
| n8n daily scan picks up a file mid process-now | Process-now should claim/queue identity quickly; rely on existing duplicate/queue protections; ready-only files remain eligible for n8n by design |
| Scope creep into LinkedIn publish-now | Spec + tasks explicitly forbid publish-due / LinkedIn API send |

## Migration Plan

1. Implement worker module + routes behind existing auth; deploy with console.
2. Ship frontend Artículos upload UI calling new routes.
3. No data migration; no n8n workflow rewrite required for ready-only (existing scan continues). Process-now is console-initiated and does not replace the daily scan.
4. Rollback: disable/hide Artículos upload action and leave routes unused; ready folder and Flow A contracts remain intact.

## Open Questions

None that block propose. Apply-time naming (exact route paths, whether commit re-sends multipart vs preview content hash) may follow existing FastAPI multipart patterns discovered during implementation without changing the behavioral contract above.
