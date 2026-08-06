# authority-manager-markdown-article-upload

## Purpose

Authenticated Authority Manager multipart Markdown upload that validates one article against Flow A ready-intake rules, optionally commits it into the existing `blog-posts/ready/` intake, or executes the existing Flow A ready processing path immediately—without a second ingest pipeline, uploaded images, or direct LinkedIn API publication.

## Requirements

### Requirement: Authenticated multipart Markdown upload entry points (US-113)

The worker SHALL expose authenticated HTTP entry point(s) that accept multipart upload of exactly one Markdown (`.md`) article for Authority Manager console use.

Authentication MUST use the same dual-accept model as other console-capable worker routes: valid worker API key Bearer token **or** allowlisted operator JWT/session credential. Unauthenticated requests MUST fail closed with HTTP `401` (or equivalent unauthorized semantics) and MUST NOT expose secrets.

The upload path MUST be ready for public-URL console operation behind Google auth (operator JWT cookie / existing topology). The browser MUST NOT send the worker API key.

#### Scenario: Operator JWT accepted for upload preview

- **WHEN** an allowlisted operator session presents a valid operator JWT/session credential and submits a single Markdown file for preview
- **THEN** the worker authenticates the request and proceeds to upload validation without requiring the worker API key

#### Scenario: Missing auth rejected

- **WHEN** a client calls the upload entry point without a valid API key and without a valid operator JWT/session
- **THEN** the worker rejects the request unauthorized and does not write files or mutate metadata

#### Scenario: Auth failure does not leak secrets

- **WHEN** authentication fails on an upload entry point
- **THEN** the response and logs do not include API keys, operator session secrets, or submitted token values

### Requirement: Single Markdown file acceptance and rejection rules (US-113)

Each upload submission MUST accept exactly one Markdown (`.md`) file.

The worker MUST reject (fail closed, no durable write) when any of the following occur:

- images or other binary files
- non-Markdown extensions
- multiple files in one submission
- empty files
- oversized files (server-configured maximum)
- invalid text encoding
- unsafe filenames
- path traversal attempts in the submitted filename
- filenames/slugs that cannot be normalized safely

Server-side enforcement MUST cover size limits, extension checks, MIME sniffing where practical, content encoding, path normalization, and temporary file cleanup. Browser-only checks are insufficient.

The operator MUST NOT supply an arbitrary server filesystem path. The worker MUST choose the controlled staging and/or Flow A ready destination under the configured editorial base path.

#### Scenario: Valid single Markdown accepted for validation

- **WHEN** an authenticated client uploads exactly one non-empty `.md` file within size limits with a safe filename
- **THEN** the worker proceeds to content validation / preview

#### Scenario: Image upload rejected

- **WHEN** an authenticated client uploads an image file (for example `.png` or `.jpg`) instead of Markdown
- **THEN** the worker rejects the submission without writing to ready/processed/error and without generating images

#### Scenario: Multiple files rejected

- **WHEN** an authenticated client submits more than one file in a single upload request
- **THEN** the worker rejects the submission without durable mutation

#### Scenario: Path traversal filename rejected

- **WHEN** the submitted filename contains path traversal segments (for example `../` or absolute path forms)
- **THEN** the worker rejects the submission and does not write outside the controlled editorial destinations

#### Scenario: Browser cannot choose server path

- **WHEN** an upload request attempts to specify an arbitrary destination path on the server
- **THEN** the worker ignores or rejects that path input and uses only server-controlled staging/ready destinations

### Requirement: Flow A ready-intake validation and collision checks (US-113)

Uploaded Markdown content MUST be validated with the same required article/frontmatter rules used by Flow A ready intake, including title/slug/date requirements where applicable, canonical slug/filename normalization, duplicate detection, and collision checks against ready, queued, processed, error, public blog, calendar/schedule metadata, and known article/campaign records.

Validation MUST reuse existing ready-post editorial validation behavior rather than inventing a second validation vocabulary.

#### Scenario: Invalid frontmatter fails validation

- **WHEN** uploaded Markdown fails Flow A ready-intake frontmatter or structural rules
- **THEN** the worker returns an actionable operator-facing validation failure and does not commit the file to ready or start process-now

#### Scenario: Duplicate slug collision rejected

- **WHEN** the normalized slug/filename collides with an existing ready, queued, processed, error, public blog, calendar/schedule, or known article/campaign record
- **THEN** the worker rejects or idempotently refuses the commit with a clear duplicate/collision message and does not create a second article identity

### Requirement: Preview / dry-run is non-mutating (US-113)

The first step of the upload workflow MUST support preview/dry-run.

Preview MUST return at least when determinable:

- normalized filename
- inferred title
- slug
- publication date
- target intake location (logical ready intake, not an operator-chosen absolute path as primary copy)
- selected strategy
- expected campaign/artículo technical ID when deterministic
- planned LinkedIn variants/schedule when the existing strategy planner can compute them

Preview/dry-run MUST NOT:

- write files to ready/queued/processed/error
- generate images
- package LinkedIn variants
- mutate schedule/calendar metadata
- move source files
- publish to the blog
- publish to LinkedIn
- update recovery state

#### Scenario: Preview returns planned fields without mutation

- **WHEN** an authenticated client previews a valid Markdown upload
- **THEN** the response includes the planned preview fields that can be determined and the editorial mount remains unchanged for that request’s side effects

#### Scenario: Preview does not schedule LinkedIn

- **WHEN** preview runs successfully for a valid article
- **THEN** no LinkedIn distribution schedule rows or campaign distribution mutations are created by that preview

### Requirement: Ready-only commit mode (US-113)

The workflow MUST provide an explicit **Dejar en ready / próxima corrida** commit mode.

When committed (`dry_run` false), this mode MUST write the validated Markdown only to the existing Flow A ready intake location so the scheduled n8n/Flow A folder process can pick it up.

Ready-only commit MUST record audit metadata including at least: operator/session identity when available, original filename, normalized filename, content hash, selected mode, dry-run/commit mode, timestamp, and resulting article/campaign ID when created.

Ready-only commit MUST NOT execute image generation, LinkedIn packaging, LinkedIn scheduling, LinkedIn API publish, or source lifecycle move to processed as part of the same commit action.

When console global dry-run is active, the mutating ready-only action MUST default to preview and require an explicit commit affordance before writing files.

#### Scenario: Ready-only commit writes to ready intake

- **WHEN** an authenticated operator commits ready-only mode with `dry_run` false for a validated Markdown upload
- **THEN** the worker writes the normalized Markdown into the existing Flow A ready intake and records audit metadata

#### Scenario: Ready-only dry-run does not write

- **WHEN** ready-only is requested with dry-run/preview semantics
- **THEN** the worker returns the planned ready destination outcome and does not write the Markdown into ready

#### Scenario: Ready-only does not process now

- **WHEN** ready-only commit succeeds
- **THEN** the worker does not generate images, package LinkedIn variants, or schedule LinkedIn distribution as part of that commit

### Requirement: Process-now orchestration reuses Flow A ready path (US-113)

The workflow MUST provide an explicit **Procesar ahora** commit mode.

Process-now MUST invoke the same backend Flow A ready processing path used for files already in ready—preferably a shared worker orchestration that reuses existing validate, image generation, blog handoff/publication behavior according to current Flow A flags, LinkedIn package generation, LinkedIn distribution scheduling by configured strategy, source processed/error lifecycle, and article/calendar metadata refresh.

Process-now MUST NOT implement a second parser, scheduler, image-generation pipeline, or browser-owned worker.

Process-now MUST NOT publish directly to the LinkedIn API. It MAY generate and schedule LinkedIn publications; real LinkedIn sending remains controlled by the existing due-publication path, cadence/density/sequence rules, LinkedIn OAuth state, and publication enablement guards.

Uploaded images MUST NOT be accepted; hero/social image generation MUST use the same automatic image-generation behavior already used by Flow A.

When console global dry-run is active, process-now MUST default to preview and require explicit commit before mutating files or metadata.

Process-now commit MUST record the same class of audit metadata as ready-only, including resulting article/campaign ID when created.

#### Scenario: Process-now reuses existing Flow A services

- **WHEN** an authenticated operator commits process-now with `dry_run` false for a validated Markdown upload
- **THEN** the worker runs the existing Flow A ready-path sequence (validate → image generation per configuration → blog handoff per flags → LinkedIn package → strategy schedule → lifecycle/calendar refresh) without inventing a parallel pipeline

#### Scenario: Process-now does not call LinkedIn API publish

- **WHEN** process-now completes successfully through scheduling
- **THEN** the worker does not invoke LinkedIn API publication endpoints as part of process-now and leaves live send to the existing due-publication path and guards

#### Scenario: Process-now dry-run does not mutate

- **WHEN** process-now is requested with dry-run/preview semantics
- **THEN** the worker returns the planned sequence outcome and does not write ready files, generate images, package LinkedIn, mutate schedule/calendar, or move sources

#### Scenario: Image upload is not part of process-now

- **WHEN** a client attempts to attach an image as part of the upload/execute submission
- **THEN** the worker rejects the image and does not use uploaded image bytes as the hero/social asset

### Requirement: Idempotency and single-flight for upload execute (US-113)

Repeated submissions of the same file/content MUST be idempotent or rejected with a clear duplicate/collision message. A browser refresh/retry after upload MUST NOT create duplicate articles or duplicate LinkedIn schedules.

The backend MUST enforce single-flight protection for the same normalized article/slug so two operators or repeated clicks cannot process the same upload concurrently.

Existing Flow A concurrency and duplicate-execution protections MUST remain in force for downstream claim, image, publish, schedule, and LinkedIn surfaces touched by process-now.

#### Scenario: Duplicate content rejected or idempotent

- **WHEN** the same normalized content/slug is submitted again after a successful ready-only or process-now commit
- **THEN** the worker returns a clear duplicate/collision or idempotent already-handled outcome and does not create a second article identity or duplicate LinkedIn schedule

#### Scenario: Concurrent process-now blocked

- **WHEN** two overlapping process-now commits target the same normalized article/slug
- **THEN** at most one execution proceeds and the other fails closed with an actionable already-in-progress outcome

### Requirement: Actionable operator-facing upload errors (US-113)

Upload/preview/commit errors MUST be actionable and operator-facing for at least:

- invalid Markdown/frontmatter
- duplicate slug
- image generation unavailable
- public blog repository/handoff unavailable
- strategy cannot find feasible LinkedIn slots
- Flow A execution already in progress
- authentication/session failure
- unexpected backend failure

Error messages MUST NOT expose secrets, raw stack traces, local absolute filesystem paths as primary copy, or implementation-only environment values. Technical details MAY be available only in diagnostics.

#### Scenario: Duplicate slug error is actionable

- **WHEN** commit fails because of a duplicate slug collision
- **THEN** the response includes an operator-facing duplicate/collision message without secrets or absolute filesystem paths as primary copy

#### Scenario: Unexpected failure is safe

- **WHEN** process-now fails unexpectedly
- **THEN** the response communicates failure with a safe operator-facing message and does not include stack traces or secret values

### Requirement: US-113 upload evidence expectations

US-113 backend evidence MUST include automated tests for multipart upload validation, dry-run no-mutation, ready-only commit, process-now orchestration with mocked Flow A/image/scheduler dependencies, duplicate/idempotency, path traversal rejection, image/non-md rejection, auth failure, and no direct LinkedIn publish.

Story accepted for US-113 still REQUIRES an operator walkthrough covering: valid `.md` preview, ready-only commit, process-now success, duplicate rejection, invalid file rejection, and a process-now failure that routes to a useful next step. Automated tests alone are insufficient for Story accepted.

#### Scenario: Backend test suite covers upload contracts

- **WHEN** the US-113 backend test suite runs
- **THEN** it covers multipart validation, dry-run no-mutation, ready-only commit, process-now with mocked dependencies, duplicate/idempotency, path traversal, non-md rejection, auth failure, and no direct LinkedIn publish

#### Scenario: Story accepted still needs walkthrough

- **WHEN** Story accepted is evaluated for US-113
- **THEN** automated tests alone are insufficient and the operator walkthrough checklist above is still required
