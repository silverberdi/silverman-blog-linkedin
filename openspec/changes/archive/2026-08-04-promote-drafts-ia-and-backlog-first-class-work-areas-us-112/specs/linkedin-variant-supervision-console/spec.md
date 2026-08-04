## MODIFIED Requirements

### Requirement: Editorial content backlog surface in Authority Manager

Silverman Authority Manager (the existing LinkedIn supervision console product surface) SHALL provide an authenticated UI for operators to list, create, and edit editorial content backlog items defined by capability `editorial-content-backlog`. After US-112, that UI MUST be the first-class **Backlog** work area (dense list/detail), reachable from primary navigation, and MUST NOT depend on discovering a generic Tools overflow menu as the only path.

The UI MUST use the worker HTTP backlog API as its source of truth, MUST present the capture fields (topic, audience, objective, format, priority, status, target date), LinkedIn derivative planning notes, **dependencies** (`depends_on_item_ids` resolved to understandable labels when possible), and **queue order / prioritization** controls in operator-understandable language, and MUST clearly communicate failures or blocked states (including auth/session, validation, dangling dependency, and cycle failures).

Where useful, the Backlog work area MUST support filtering by status, priority, and/or target date without inventing new backlog SoT fields.

The console MUST NOT become a separate Flow B-only application. The backlog surface MUST NOT expose secrets, MUST NOT claim that saving a backlog item publishes to LinkedIn or starts Flow B discovery/gap trigger, MUST NOT implement discovery seed/override from the backlog, MUST NOT introduce a new mandatory dependency from Flow B discovery/draft/gap-trigger to backlog, and MUST NOT redesign the console chrome into a new unrelated product kit.

Routine backlog work MUST NOT require an oversized modal-only experience as the primary path; a modal MAY remain as an optional continuity affordance but MUST NOT be the only way to complete create/update/reorder.

#### Scenario: Authenticated operator can list and create backlog items

- **WHEN** an authenticated operator opens the Authority Manager Backlog work area from primary navigation and creates a valid backlog item
- **THEN** the console persists it via the worker backlog API and shows the item in the list with capture fields visible
- **AND** validation or worker errors are shown in plain language without secret material

#### Scenario: Authenticated operator can edit an existing item

- **WHEN** an authenticated operator edits an existing backlog item’s capture fields or LinkedIn derivative notes and saves
- **THEN** the console updates the item via the worker backlog API and shows the updated values

#### Scenario: Authenticated operator can set dependencies

- **WHEN** an authenticated operator assigns one or more existing backlog items as dependencies of another item and saves
- **THEN** the console persists `depends_on_item_ids` via the worker backlog API
- **AND** the list or detail view shows those dependencies in understandable form

#### Scenario: Authenticated operator can prioritize and reprioritize

- **WHEN** an authenticated operator changes an item’s priority and/or queue position (move earlier/later or equivalent) and saves
- **THEN** the console persists the prioritization change via the worker backlog API
- **AND** the list order reflects the updated prioritization contract

#### Scenario: Dependency or priority failures are clear

- **WHEN** the worker rejects a dependency or prioritization write (cycle, dangling reference, validation, or auth failure)
- **THEN** the console shows a plain-language error without secret material
- **AND** does not present the failure as a successful save

#### Scenario: Unauthenticated operator cannot mutate backlog

- **WHEN** the console session is anonymous, expired, or forbidden
- **THEN** backlog mutation controls remain unavailable or fail closed with a clear re-auth cue

#### Scenario: Empty backlog is understandable and not a failure

- **WHEN** an authenticated operator opens the Backlog work area and the worker returns an empty list
- **THEN** the UI communicates that no backlog items exist yet with a purposeful next safe step
- **AND** does not present emptiness as a system failure or as a blocker for Flow B

#### Scenario: Backlog is not Tools-overflow-only

- **WHEN** an authenticated operator needs the editorial backlog
- **THEN** Backlog is reachable from primary navigation as a first-class work area without requiring a Tools overflow discovery path

## ADDED Requirements

### Requirement: Drafts IA first-class work area (US-112)

**Drafts IA** MUST be a first-class Authority Manager work area reachable from primary navigation. It MUST present pending Flow B blog drafts from existing worker pending-approval APIs with at least: title/topic, origin/gap context when available, image presence, approval status, and next action.

Selecting a draft MUST open a detail surface that supports existing safe actions via worker HTTP: preview draft body/image, approve, reject, and promote an approved draft to `ready/` when eligible. When related calendar or gap context exists in existing draft/sidecar data, the detail MUST offer a way to open that planning context without inventing new schedule truth.

Drafts IA MUST NOT depend on discovering a generic Tools overflow menu. US-106 scaffold-only placeholders MUST NOT remain the primary Drafts IA content after US-112. Routine draft review MUST NOT require an oversized modal-only experience as the only path; a modal MAY remain as optional continuity.

This requirement MUST NOT invent a new browser-owned Flow B discovery, draft generation, or gap-trigger engine. Prefer existing `GET/POST /flow-b/pending-approval-drafts*` endpoints; additive aggregation only if strictly necessary. Existing Flow B backend contracts MUST NOT be broken.

#### Scenario: Drafts IA reachable from primary nav

- **WHEN** an authenticated operator selects Drafts IA in primary navigation
- **THEN** the Drafts IA work area opens with a list of pending Flow B drafts (or a purposeful empty state) without requiring Tools overflow

#### Scenario: Draft list shows operator-useful fields

- **WHEN** one or more pending-approval drafts exist
- **THEN** each list row shows title/topic, approval status, image presence, next action, and origin/gap context when those fields are available from the worker

#### Scenario: Draft detail supports safe actions

- **WHEN** the operator opens a draft detail
- **THEN** the console supports preview and the eligible existing actions among approve, reject, and promote via authenticated worker HTTP
- **AND** ineligible actions are unavailable or fail closed with clear operator language

#### Scenario: Calendar or gap context link when available

- **WHEN** a draft carries gap/calendar context fields already returned by the worker
- **THEN** Drafts IA offers a way to open related Calendario planning context
- **AND** opening that link does not by itself mutate discovery, draft generation, scheduling, or LinkedIn publication

#### Scenario: US-106 scaffold is not the primary Drafts IA surface

- **WHEN** US-112 Drafts IA depth is present
- **THEN** the primary Drafts IA destination is the list/detail work area, not a US-106 scaffold that only opens a modal

### Requirement: Drafts IA mandatory Flow B human gate honesty (US-112)

Drafts IA MUST clearly communicate that approving and promoting the blog draft is the mandatory Flow B human gate onto the Flow A path. The UI MUST NOT imply that a second mandatory LinkedIn review gate is required after successful promotion.

Promote eligibility and outcomes MUST remain honest with US-080/US-081 semantics: approve is decision-only until promote; promote moves to `ready/` for Flow A reuse; promote MUST NOT be presented as LinkedIn API published or as enabling `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`.

#### Scenario: Human gate copy is explicit

- **WHEN** an authenticated operator reviews Drafts IA list or detail
- **THEN** the console communicates that blog approve/promote is the mandatory Flow B human gate

#### Scenario: No second mandatory LinkedIn review gate after promote

- **WHEN** an approved draft is eligible to promote or has been promoted
- **THEN** the UI does not require or imply a second mandatory LinkedIn review gate as a condition of promotion success

#### Scenario: Promote is not LinkedIn live

- **WHEN** promote succeeds
- **THEN** the console does not present the outcome as Publicada en LinkedIn or as LinkedIn API publication enabled

### Requirement: Backlog first-class work area density and filters (US-112)

The **Backlog** work area MUST use a modern dense admin list/detail pattern. The list MUST show priority, rank, dependencies, status, target date, and enough of audience/objective/format to identify the item; detail MUST expose full capture fields and planning notes where available.

Filtering by status, priority, and/or target date MUST be available where useful without inventing new backend filter contracts beyond client-side filtering of the existing list response.

Backlog MUST remain independently verifiable from Drafts IA and MUST preserve create/update, dependency validation, and reorder/rank behaviors from the existing worker backlog API.

#### Scenario: Dense list shows planning fields

- **WHEN** backlog items exist
- **THEN** the Backlog list shows priority, rank, dependencies, status, target date, and identifying audience/objective/format cues

#### Scenario: Useful filters work without new SoT

- **WHEN** the operator filters by status, priority, or target date where those controls are provided
- **THEN** the visible list reflects the filter using existing backlog item fields
- **AND** no new mandatory Flow B discovery dependency on backlog is introduced

#### Scenario: Mobile primary backlog action is usable

- **WHEN** the console is at a mobile width and the operator opens a backlog item
- **THEN** the operator can read the item and take a primary action without horizontal scrolling or cramped primary buttons

### Requirement: Drafts IA and Backlog empty states and mobile UX (US-112)

Drafts IA and Backlog MUST each provide purposeful empty states with a next safe step (for example: wait for gap-generated drafts / open Gap settings in Sistema; create first backlog item), not generic “no data.”

On mobile, both work areas MUST allow reading a selected draft or backlog item and taking the primary action without horizontal scrolling or cramped primary buttons.

#### Scenario: Drafts IA empty state has next step

- **WHEN** an authenticated operator opens Drafts IA and no pending drafts exist
- **THEN** the UI shows a purposeful empty state with a next safe step and does not present emptiness as a system failure

#### Scenario: Backlog empty state has next step

- **WHEN** an authenticated operator opens Backlog and no items exist
- **THEN** the UI shows a purposeful empty state with a next safe step (such as create an item) and does not present emptiness as Flow B blocked

#### Scenario: Mobile draft primary action usable

- **WHEN** the console is at a mobile width and the operator opens a draft detail
- **THEN** the operator can read the draft and take an eligible primary action without horizontal scrolling or cramped primary buttons

### Requirement: No auto-mutation from Drafts IA or Backlog planning links (US-112)

Drafts IA and Backlog MAY link to calendar planning context when data exists. Those surfaces MUST NOT auto-mutate Flow B discovery, draft generation, Flow A scheduling, or LinkedIn publication without an explicit operator action that calls an existing supported worker endpoint.

Gap settings MAY remain under **Sistema** or settings/Tools overflow. Drafts IA and Backlog MUST NOT require Gap settings to be discovered only through those surfaces in order to use draft approval or backlog management.

This requirement MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`, MUST NOT rename backend contracts or `campaign_id`, MUST NOT rewrite cadence/sequence rule engines, MUST NOT expose the worker API publicly, MUST NOT introduce n8n Execute Command (ADR-0001), and MUST NOT invent browser-owned discovery/draft/schedule/publish engines.

#### Scenario: Opening calendar context does not mutate pipelines

- **WHEN** the operator follows a Drafts IA or Backlog link into Calendario planning context
- **THEN** no Flow B discovery, draft generation, Flow A schedule mutation, or LinkedIn publication occurs solely from that navigation

#### Scenario: Explicit mutation still requires existing backend support

- **WHEN** the operator performs approve, reject, promote, backlog create/update, or reorder
- **THEN** the console calls the existing authenticated worker endpoints and does not invent a new browser-owned mutation engine

#### Scenario: Gap settings remain optional for Drafts/Backlog use

- **WHEN** the operator uses Drafts IA or Backlog
- **THEN** those work areas function without requiring the operator to first discover Gap settings via Tools overflow

### Requirement: Prior BL-038 surfaces preserved after US-112

US-112 MUST preserve US-106 primary navigation and operator language, US-107 Action Inbox, US-108 Artículos, US-110 LinkedIn Health, US-109 Recovery Center, and US-111 Calendario SelectedDayAgenda behavior. Action Inbox destinations to Drafts IA and Backlog MUST open the first-class work areas (optionally selecting a draft/item when an id is provided and evidenced).

Google allowlist semantics, operator JWT console→API auth, US-040D session vocabulary, and `canMutate` gating MUST remain in force.

#### Scenario: Prior work areas remain reachable

- **WHEN** US-112 Drafts IA and Backlog depth is present
- **THEN** Inicio, Calendario (including SelectedDayAgenda), Artículos, LinkedIn Health, Recovery Center, Drafts IA, Backlog, and Sistema remain reachable from primary navigation or their established mounts

#### Scenario: Inbox opens first-class Drafts IA or Backlog

- **WHEN** an Action Inbox item targets Drafts IA or Backlog
- **THEN** the console opens the corresponding first-class work area without requiring a Tools-only path
