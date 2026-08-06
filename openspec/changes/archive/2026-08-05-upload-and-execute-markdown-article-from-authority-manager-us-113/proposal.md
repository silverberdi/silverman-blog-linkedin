## Why

Authority Manager can administer articles (US-108) and recover stuck work (US-109), but operators still must SSH or copy Markdown into `blog-posts/ready/` and wait for the scheduled n8n/Flow A folder scan to start packaging. **BL-038 / US-113** is the last remaining active story after US-106–US-112 were Story accepted: add a console-driven upload of one Markdown article that can either leave the file in the existing Flow A ready intake or execute the existing Flow A ready path immediately—without a second ingest pipeline, uploaded images, or direct LinkedIn API publish.

## What Changes

- **Artículos** gains a clear primary action (**Nuevo artículo** / **Subir Markdown**) that opens a short controlled upload stepper or modal/page.
- Accept exactly one `.md` / Markdown file per submission; reject images, binaries, non-Markdown extensions, multiple files, empty/oversized files, invalid encoding, unsafe filenames, path traversal, and non-normalizable slugs/filenames. The browser MUST NOT supply an arbitrary server path; the worker chooses staging/ready destinations.
- Validate uploaded content with the same ready-intake article/frontmatter rules already used by Flow A (title/slug/date where applicable, canonical normalization, duplicate/collision checks against ready/queued/processed/error, public blog, calendar/schedule metadata, and known article/campaign records).
- First step is preview/dry-run: normalized filename, inferred title, slug, publication date, target intake location, selected strategy, expected campaign/artículo technical ID when deterministic, and planned LinkedIn variants/schedule when the existing strategy planner can compute them. Preview MUST NOT write files, generate images, package LinkedIn, mutate schedule/calendar, move sources, publish blog/LinkedIn, or update recovery state.
- Two explicit commit modes:
  - **Dejar en ready / próxima corrida** — write validated Markdown into the existing Flow A ready intake; UI explains the scheduled n8n/Flow A folder process still owns execution.
  - **Procesar ahora** — invoke the same backend Flow A ready processing path used for files already in ready (prefer shared orchestration equivalent to the existing ready-path sequence / `complete_flow_a_ready_path` completion seam). Reuse validate → image generation → blog handoff per current flags → LinkedIn package → strategy schedule → processed/error lifecycle → article/calendar refresh. MUST NOT invent a second parser, scheduler, image pipeline, or browser-owned worker.
- Commit records audit metadata: operator/session, original filename, normalized filename, content hash, selected mode, dry-run/commit mode, timestamp, resulting article/campaign ID when created.
- Global dry-run/commit semantics: when the console is in dry-run, mutating actions default to preview and require explicit commit before files/metadata change.
- Idempotency / single-flight for the same normalized article/slug; refresh Action Inbox and Artículos after success without full page reload.
- Actionable operator-facing errors without secrets, stack traces, absolute paths as primary copy, or env internals.
- Success UX: process-now progress/result timeline + navigation to Article detail, Calendar, LinkedIn publications, and Recovery Center if incomplete/blocked; ready-only shows intake status, expected next scan when known, and Article/diagnostic link when present.
- Auth: same Authority Manager mutating-console model (operator JWT / Google allowlist path); size/extension/MIME sniffing/encoding/path normalization/temp cleanup enforced server-side.
- Evidence: backend + frontend tests per US-113; OpenSpec validation; operator walkthrough still required for Story accepted / BL-038 close.

### Goals (US-113 acceptance criteria)

1. Artículos primary upload action opens controlled workflow.
2. Exactly one Markdown file; reject unsafe/invalid uploads server-side.
3. Server-owned destinations; no arbitrary browser paths.
4. Same Flow A ready-intake validation + collision rules.
5. Preview/dry-run with planned fields; preview is non-mutating.
6. Ready-only and Procesar ahora modes with honest copy (ready ≠ processed ≠ scheduled LinkedIn ≠ live LinkedIn; handoff ≠ site live).
7. Procesar ahora reuses existing Flow A ready path services (no second pipeline).
8. No uploaded images; no direct LinkedIn API publish from this workflow.
9. Audit metadata, dry-run/commit honesty, idempotency, single-flight.
10. Actionable errors; success navigation + Inbox/Artículos refresh; mobile/keyboard UX.
11. Auth + server-side upload guards; preserve existing contracts (n8n HTTP-only, cadence/enablement, Flow B, Recovery taxonomy).
12. Evidence gates as listed in US-113 (tests + walkthrough checklist).

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **Second ingest** | Parallel parser/scheduler/image pipeline or browser-owned worker |
| **Uploaded images** | Accepting hero/social image uploads (Flow A auto-generation only) |
| **Direct LinkedIn publish** | Calling LinkedIn API send from upload/execute; live send stays due-publication + guards |
| **Enablement mutation** | Mutating `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` |
| **Backend renames** | Renaming `campaign_id`; cadence/density/sequence rule-engine changes |
| **Public worker** | Exposing worker API publicly; Cloudflare / auth topology redesign |
| **n8n** | Execute Command (ADR-0001); rewriting existing Flow A n8n workflow contracts |
| **SSH / manual copy** | Requiring operator filesystem access as the happy path |
| **Campaign jargon** | Requiring operators to understand `campaign_id` before upload (ID técnico stays diagnostics) |
| **US-106–US-112 reopen** | Rewriting console modernization base beyond upload wiring/refresh hooks |
| **Flow B / Recovery taxonomy** | Changing Flow B behavior or Recovery Center classification vocabulary |
| **Story accepted / BL-038 close** | Marking US-113 or BL-038 Story accepted/closed by propose or Vitest alone |

## Capabilities

### New Capabilities

- `authority-manager-markdown-article-upload`: Authenticated multipart Markdown upload for Authority Manager with preview/dry-run validation, ready-only intake commit into existing Flow A `blog-posts/ready/`, process-now orchestration that reuses the existing Flow A ready-path services (validate, image generation, blog handoff per flags, LinkedIn package, strategy schedule, source lifecycle completion), audit metadata, idempotency/single-flight, actionable errors, and explicit prohibition of uploaded images and direct LinkedIn API publish.

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require Artículos primary action (**Nuevo artículo** / **Subir Markdown**) and a short upload stepper/modal that consumes the new upload capability; make ready-for-next-run vs processed-now vs scheduled-on-LinkedIn vs published-live-on-LinkedIn unmistakable; show preview/commit honesty; surface progress/result timeline and post-success navigation (Article, Calendar, LinkedIn publications, Recovery Center when blocked); refresh Action Inbox and Artículos after upload/execute without full page reload; preserve US-106–US-112 surfaces, Google/JWT auth, and US-083 honesty.

## Impact

- **Worker / APIs:** Additive authenticated multipart endpoint(s) for preview and commit (ready-only / process-now). Reuse `ready-post-editorial-validation`, existing Flow A publish/package/schedule/completion services, and concurrency/duplicate protection patterns. Prefer one coherent orchestration service for process-now rather than duplicating n8n’s HTTP chain in the browser. No n8n Execute Command; preserve existing n8n → worker HTTP contracts for the daily ready scan.
- **Frontend (`frontend/linkedin-variant-supervision-console/`):** Artículos primary action + upload stepper/modal; typed client methods; dry-run/commit UX; progress/result states; destination links; Inbox/Artículos refresh hooks; Spanish operator copy; mobile/keyboard accessibility.
- **Tests:** Backend pytest for multipart validation, dry-run no-mutation, ready-only commit, process-now with mocked Flow A/image/scheduler deps, duplicate/idempotency, path traversal, non-md rejection, auth failure, no direct LinkedIn publish. Frontend Vitest for workflow, preview/commit, progress/result, errors, refresh, mobile/keyboard. Story accepted still requires operator walkthrough (valid preview, ready-only, process-now success, duplicate rejection, invalid file, process-now failure → useful next step).
- **Docs after apply:** CURRENT-STATE + progress-checklist note US-113 implemented (not Story accepted until walkthrough); BL-038 remains open until US-113 Story accepted.
- **Out of scope code:** Enablement toggles, cadence/sequence engine rewrites, public worker exposure, second ingest pipeline, image upload, LinkedIn API send from this path, Flow B/Recovery taxonomy changes.

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-038** | Parent epic — Modernize Silverman Authority Manager Into a Real Operational Console |
| **US-113** | **In scope** — Upload and Execute Markdown Article From Authority Manager (this change) |
| **US-106–US-112** | Story accepted prerequisites — preserve; wire/refresh only as needed |
| **Flow A ready path** | Historical contracts reused (`ready-blog-post-processing`, `ready-post-editorial-validation`, publish/package/schedule/completion) — not reopened as a second pipeline |
| **ADR-0001 / ADR-0002** | HTTP-only orchestration; blog post remains canonical |
