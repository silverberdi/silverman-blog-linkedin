## ADDED Requirements

### Requirement: Artículos Markdown upload primary action (US-113)

**Artículos** MUST expose a clear primary action such as **Nuevo artículo** or **Subir Markdown** that opens a controlled upload workflow.

The workflow MUST be a short stepper or modal/page with plain decisions: choose file, preview validation, choose mode, confirm commit, observe result.

The upload control MUST be touch-friendly on mobile, keyboard-navigable on desktop, and MUST avoid horizontal scrolling on common phone widths.

US-108 list/detail, diagnostics gating, and no-mutation-on-open/list rules remain in force. Opening the upload workflow alone MUST NOT commit files or start process-now.

#### Scenario: Artículos exposes upload primary action

- **WHEN** an authenticated operator opens Artículos
- **THEN** a clear primary action equivalent to Nuevo artículo or Subir Markdown is available and opens the upload workflow

#### Scenario: Opening upload workflow does not commit

- **WHEN** the operator opens the upload workflow without confirming commit
- **THEN** no ready write, process-now execution, LinkedIn schedule mutation, or blog publish occurs from that open alone

#### Scenario: Upload workflow is mobile and keyboard usable

- **WHEN** the operator uses the upload workflow on a common phone width or via keyboard on desktop
- **THEN** primary controls remain usable without horizontal scrolling and without requiring pointer-only interaction for core steps

### Requirement: Upload mode honesty and dry-run/commit clarity (US-113)

The upload workflow copy MUST make the difference between **ready for next run**, **processed now**, **scheduled on LinkedIn**, and **published live on LinkedIn** unmistakable.

The UI MUST explain that **Dejar en ready / próxima corrida** leaves the article for the existing scheduled n8n/Flow A folder process, and that **Procesar ahora** runs the existing Flow A ready path immediately without claiming LinkedIn API published solely because packaging/scheduling succeeded.

Blog handoff MUST NOT be labeled as site published/live unless evidenced by existing honesty rules.

When the console is in global dry-run mode, mutating upload actions MUST default to preview and require an explicit commit affordance before changing files or metadata. Preview versus real change MUST be unmistakable before submit and after outcome (US-083 honesty).

#### Scenario: Ready vs process-now copy is distinct

- **WHEN** the operator views the mode selection step
- **THEN** ready-for-next-run and process-now are presented as distinct choices with plain-language consequences

#### Scenario: Scheduled is not live on LinkedIn

- **WHEN** process-now succeeds through LinkedIn packaging/scheduling
- **THEN** the UI does not claim the article or variants are published live on LinkedIn solely from that outcome

#### Scenario: Dry-run default requires explicit commit

- **WHEN** the console is in dry-run mode and the operator reaches a mutating upload action
- **THEN** the UI defaults to preview and requires an explicit commit affordance before a real write or process-now execution

### Requirement: Upload preview, progress, and result navigation (US-113)

After a successful preview, the UI MUST show the planned preview fields returned by the worker (normalized filename, title, slug, publication date, target intake, strategy, technical ID when present, planned LinkedIn variants/schedule when present).

Progress states MUST show what is happening now and what remains without requiring the operator to read n8n logs or server filenames as primary copy.

After a successful **Procesar ahora**, the UI MUST show a progress/result timeline and offer direct navigation to the created Article detail, Calendar day/month, generated LinkedIn publications, and Recovery Center if execution ends incomplete or blocked.

After a successful **Dejar en ready / próxima corrida**, the UI MUST show the ready/intake status, expected next scheduled scan when known, and a link to the Article/diagnostic record if one exists.

Action Inbox and Artículos MUST refresh after upload/execute so the new or affected article is visible without a full page reload.

#### Scenario: Preview fields are shown

- **WHEN** preview succeeds for a valid Markdown upload
- **THEN** the UI displays the planned preview fields returned by the worker

#### Scenario: Process-now success offers navigation

- **WHEN** process-now completes successfully
- **THEN** the UI shows a result timeline and offers navigation to Article detail, Calendar, and LinkedIn publications

#### Scenario: Process-now incomplete routes to Recovery Center

- **WHEN** process-now ends incomplete or blocked
- **THEN** the UI offers navigation to Recovery Center as a next safe step

#### Scenario: Ready-only success shows intake status

- **WHEN** ready-only commit succeeds
- **THEN** the UI shows ready/intake status and expected next scan when known without claiming the article was processed now

#### Scenario: Surfaces refresh without full reload

- **WHEN** upload/execute succeeds
- **THEN** Action Inbox and Artículos refresh so the new or affected article is visible without a full page reload

### Requirement: Upload errors are operator-facing in the console (US-113)

The console MUST present actionable errors for invalid Markdown/frontmatter, duplicate slug, image generation unavailable, public blog repository/handoff unavailable, strategy cannot find feasible LinkedIn slots, Flow A execution already in progress, authentication/session failure, and unexpected backend failure.

Primary error copy MUST NOT expose secrets, raw stack traces, local absolute filesystem paths, or implementation-only environment values. Technical details MAY appear only in diagnostics.

#### Scenario: Duplicate rejection is clear in UI

- **WHEN** the worker rejects a duplicate slug
- **THEN** the console shows a clear duplicate/collision message and does not invent a successful article

#### Scenario: Auth failure uses existing session vocabulary

- **WHEN** upload fails because the operator session is unauthorized or expired
- **THEN** the console uses existing session/auth failure vocabulary and does not execute the mutating commit

### Requirement: US-113 console evidence expectations

US-113 frontend evidence MUST include automated tests for the upload workflow, preview/commit modes, progress/result states, actionable errors, Artículos/Action Inbox refresh, mobile layout, and keyboard-accessible controls.

Story accepted for US-113 still REQUIRES an operator walkthrough showing: valid `.md` preview, ready-only commit, process-now success, duplicate rejection, invalid file rejection, and a process-now failure that routes to a useful next step. Vitest alone is insufficient for Story accepted.

This requirement MUST NOT reopen US-106–US-112 beyond necessary upload wiring and refresh hooks, MUST NOT rename backend `campaign_id`, MUST NOT mutate publication enablement, MUST NOT change cadence/sequence rules, MUST NOT expose the worker API publicly, and MUST NOT introduce n8n Execute Command (ADR-0001).

#### Scenario: Frontend tests cover upload workflow

- **WHEN** the US-113 frontend test suite runs
- **THEN** it covers upload workflow, preview/commit modes, progress/result states, actionable errors, Artículos/Action Inbox refresh, mobile layout, and keyboard-accessible controls

#### Scenario: Story accepted still needs operator walkthrough

- **WHEN** Story accepted is evaluated for US-113
- **THEN** Vitest alone is insufficient and the operator walkthrough checklist above is still required

#### Scenario: Closed BL-038 stories are preserved

- **WHEN** US-113 upload UI is added to Artículos
- **THEN** US-106–US-112 navigation, Inbox, Artículos administration, LinkedIn Health, Recovery Center, Calendar planning, and Drafts IA/Backlog work areas remain reachable and are not rewritten as new engines
