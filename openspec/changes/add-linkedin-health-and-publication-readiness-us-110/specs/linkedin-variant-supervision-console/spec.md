## ADDED Requirements

### Requirement: LinkedIn Health panel and publication readiness (US-110)

**Sistema** and/or **LinkedIn** MUST expose a clear **LinkedIn Health** panel that separates LinkedIn connection and publication readiness from the operator console session and from article state.

The panel MUST present, when evidenced from existing safe reads (frontend aggregation preferred; existing `GET /linkedin/oauth/status` and schedule/pending enablement fields):

- OAuth / token status (safe diagnostics only)
- Member identity status (presence of member URN / identity readiness — not secret payloads)
- Required scopes / scope status when available
- Publish guard state
- Last successful API publication when available
- Current blockers with severity and a precise next step

The panel MUST NOT invent LinkedIn API published success for **Programada** or **En espera de envío** items, MUST NOT equate operator session expiry with LinkedIn token/OAuth failure, and MUST NOT use “campaign expired” (or equivalent) for token or OAuth issues.

This requirement MUST NOT rename backend contracts or `campaign_id`, MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`, MUST NOT change cadence/sequence/density rules, MUST NOT expose the worker API publicly, MUST NOT introduce n8n Execute Command (ADR-0001), and MUST NOT claim US-109 Recovery Center depth, US-111 Calendar upgrades, or US-112 Drafts IA / Backlog deep workflows.

#### Scenario: LinkedIn Health panel is reachable

- **WHEN** an authenticated operator opens Sistema (or the LinkedIn Health entry under LinkedIn when provided)
- **THEN** a LinkedIn Health panel is visible with operator-facing readiness content (not US-106 scaffold-only copy claiming Health is unfinished)

#### Scenario: Panel shows readiness fields when evidenced

- **WHEN** safe OAuth status and/or schedule/pending readiness signals are available
- **THEN** the panel shows OAuth/token status, member identity status, scopes when available, publish guard state, last successful API publication when available, and current blockers

#### Scenario: Session and article state stay separate

- **WHEN** LinkedIn Health is rendered
- **THEN** operator session state and article/pipeline state are not presented as LinkedIn token readiness, and token/OAuth issues are not labeled “campaign expired”

#### Scenario: No enablement mutation or forbidden topology

- **WHEN** US-110 LinkedIn Health is implemented
- **THEN** `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` is not mutated by the panel, the worker API is not exposed publicly, and n8n Execute Command is not introduced

### Requirement: LinkedIn Health blocker vocabulary and severity (US-110)

LinkedIn Health MUST distinguish at least the following conditions when evidenced, each with clear severity and a precise next step (concise cards/rows — not raw JSON or long diagnostic paragraphs as the primary presentation):

- Operator session expired
- LinkedIn access token expired
- Refresh token missing or expired
- OAuth reauthorization required
- Publication guard disabled
- Insufficient permission
- Missing member URN
- LinkedIn API / publish failures

Operator session expired MUST use existing session chrome / vocabulary and MUST remain distinct from LinkedIn access-token expiry and OAuth reauthorization required. Publication guard disabled MUST remain distinct from OAuth/token problems.

Primary copy MUST answer “what happened?” and “what can I do?” without leading with raw error codes or secret material.

#### Scenario: Access token expiry is distinct from operator session expiry

- **WHEN** LinkedIn access token is expired (or OAuth status indicates access-token expiry) while the operator session is authenticated
- **THEN** LinkedIn Health presents LinkedIn access-token / reauth framing and does not claim the operator console session expired

#### Scenario: Operator session expiry is distinct from LinkedIn token problems

- **WHEN** the operator session is expired (or equivalent action-required session state)
- **THEN** the console uses session vocabulary / chrome and does not present that condition as LinkedIn access-token expiry alone

#### Scenario: Refresh missing/expired and reauth required are explicit

- **WHEN** refresh token is missing or expired, or OAuth status requires reauthorization
- **THEN** LinkedIn Health labels that condition distinctly from guard-disabled and from operator session expiry

#### Scenario: Guard disabled is distinct from OAuth failure

- **WHEN** publication enablement is off and OAuth/token evidence does not indicate reauth
- **THEN** LinkedIn Health presents publication guard disabled as its own blocker class

#### Scenario: Insufficient permission, missing URN, and API/publish failures are labeled

- **WHEN** evidence indicates insufficient permission, missing member URN, or LinkedIn API/publish failure
- **THEN** LinkedIn Health presents the matching blocker vocabulary with severity and next step

#### Scenario: Concise cards not raw JSON

- **WHEN** blockers are shown
- **THEN** primary presentation is concise cards/rows with severity and next step, not raw JSON dumps

### Requirement: Reconectar LinkedIn and publish guard operator language (US-110)

When reauthorization is required, LinkedIn Health MUST provide a clear **Reconectar LinkedIn** (or equivalent) action/path when supported by existing OAuth authorize endpoints. If browser reauth start is not available in the current deployment path, the panel MUST give a precise next step and MUST NOT pretend the console fixed LinkedIn connectivity.

Publish guard state MUST be explained in operator terms:

- **Publicación automática/API habilitada** when enablement is on
- **Publicación API deshabilitada** when enablement is off

Guard copy MUST NOT imply that scheduled or pending items are already **Publicada en LinkedIn**. LinkedIn Health MUST remain read-only for publication enablement and MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. Allowed adjacent mutations are limited to existing or explicitly added OAuth start / logout / reauth flows that target existing OAuth endpoints.

#### Scenario: Reconectar LinkedIn when authorize is supported

- **WHEN** OAuth reauthorization is required and existing authorize start is available to the console
- **THEN** LinkedIn Health exposes Reconectar LinkedIn (or equivalent) that starts the existing OAuth authorize path

#### Scenario: Precise next step when reauth UI cannot complete fix

- **WHEN** reauthorization is required but the console cannot complete reauth via an available authorize path
- **THEN** LinkedIn Health states a precise next step and does not claim LinkedIn was fixed

#### Scenario: Guard language is honest

- **WHEN** publication enablement is on or off
- **THEN** the panel shows Publicación automática/API habilitada or Publicación API deshabilitada respectively without claiming Programada or En espera de envío items are Publicada en LinkedIn

#### Scenario: Enablement remains non-mutable from Health

- **WHEN** the operator uses LinkedIn Health
- **THEN** the panel does not provide a control that writes or toggles `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`

### Requirement: LinkedIn Health links to affected publications and Action Inbox (US-110)

LinkedIn Health MUST link affected blocked or failed LinkedIn publications and related Action Inbox items when those items are evidenced in existing schedule / pending-supervision / Action Inbox data.

Links MUST reuse existing publication detail (EventModal or equivalent) and Inicio Action Inbox destinations. Links to Recovery Center MAY land on Sistema recovery framing but MUST NOT claim US-109 recovery mutation depth.

#### Scenario: Blocked or failed publications are linkable

- **WHEN** LinkedIn Health shows blockers that affect specific blocked or failed publications evidenced in console data
- **THEN** the operator can navigate to those publication details (or the most useful LinkedIn/Calendario detail path)

#### Scenario: Related Action Inbox items are reachable

- **WHEN** Action Inbox contains LinkedIn auth/token or readiness items that map to LinkedIn Health
- **THEN** LinkedIn Health provides a path back to Inicio Action Inbox (or equivalent) and inbox LinkedIn Health destinations open the real Health panel

### Requirement: LinkedIn Health secrets discipline and mobile UX (US-110)

Token cleartext, client secrets, refresh tokens, API keys, and sensitive OAuth payloads MUST NOT render in the LinkedIn Health UI, logs, tests, docs, or error banners.

On mobile, LinkedIn Health MUST keep the primary status and reauth action above technical details.

#### Scenario: No secrets in Health UI

- **WHEN** OAuth status or error content is rendered in LinkedIn Health
- **THEN** access tokens, refresh tokens, client secrets, API keys, and sensitive OAuth payloads are absent from the rendered UI and from test fixtures that assert UI output

#### Scenario: Mobile primary status above details

- **WHEN** an authenticated operator views LinkedIn Health on a narrow viewport
- **THEN** primary status and the reauth action (when shown) appear above technical detail sections

### Requirement: US-110 evidence expectations

Evidence for US-110 MUST include automated tests for:

- each health status vocabulary class listed in the blocker vocabulary requirement
- no-secret rendering
- operator-session-vs-LinkedIn-expiry distinction
- link-out to affected publications

Story acceptance MUST still require an operator walkthrough (or equivalent screenshots) covering healthy, reauth-required, and guard-disabled states on desktop and mobile. Implementation alone MUST NOT mark US-110 or BL-038 Story accepted / closed.

#### Scenario: Vitest covers vocabulary and secrets

- **WHEN** US-110 automated tests run
- **THEN** they cover each health status vocabulary class, no-secret rendering, session-vs-LinkedIn expiry distinction, and publication link-outs

#### Scenario: Story accepted still needs walkthrough

- **WHEN** implementation and Vitest pass
- **THEN** US-110 / BL-038 are not marked Story accepted solely by that evidence; operator walkthrough for healthy, reauth-required, and guard-disabled on desktop/mobile remains required

## MODIFIED Requirements

### Requirement: App-style primary navigation (US-106)

Silverman Authority Manager MUST expose primary navigation for at least: **Inicio**, **Calendario**, **Artículos**, **LinkedIn**, **Drafts IA**, **Backlog**, and **Sistema**.

A new authenticated operator on desktop MUST be able to identify where to review the calendar, LinkedIn publications, AI drafts, backlog, and system health within approximately 10 seconds from the primary chrome (navigation labels visible without opening a Tools-only overflow for those destinations).

**Drafts IA** and **Backlog** MUST be first-class navigation destinations (or equally visible work-area entry points) and MUST NOT be reachable only through a hidden/secondary Tools menu.

**Calendario** MUST keep the existing Week and Month calendar views reachable and operational.

**LinkedIn** MUST keep existing LinkedIn publication control-center capabilities from BL-032 / BL-037 reachable, and those controls MUST remain reachable from contextual item details where already appropriate.

**Inicio** MUST remain a primary destination. After US-107, Inicio MUST host the operational Action Inbox (see US-107 requirements); US-106 alone MUST NOT be cited as delivering Action Inbox content.

**Artículos** MUST remain a reachable destination. After US-108, Artículos MUST host article list/detail administration (see US-108 requirements); US-106 navigation reachability alone MUST NOT be cited as delivering Article administration.

**Sistema** MUST remain a reachable destination. After US-110, Sistema and/or LinkedIn MUST host the LinkedIn Health panel (see US-110 requirements); US-106 navigation reachability alone MUST NOT be cited as delivering LinkedIn Health. Recovery Center (US-109), Calendar operational upgrades (US-111), and Drafts IA / Backlog deep workflows (US-112) MUST NOT be claimed delivered by navigation reachability or US-106 scaffolding alone.

This requirement MUST NOT change backend contracts, `campaign_id` format, publication rules, cadence/sequence/density logic, auth topology, n8n workflows, or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. It MUST NOT expose the worker API publicly or introduce n8n Execute Command (ADR-0001).

#### Scenario: Seven primary nav destinations are present

- **WHEN** an authenticated operator views the console primary chrome
- **THEN** navigation exposes Inicio, Calendario, Artículos, LinkedIn, Drafts IA, Backlog, and Sistema as primary destinations

#### Scenario: Calendario keeps Week and Month operational

- **WHEN** the operator opens Calendario
- **THEN** existing Week and Month calendar views remain reachable and operational

#### Scenario: LinkedIn controls remain reachable

- **WHEN** the operator opens LinkedIn or a contextual LinkedIn item detail
- **THEN** existing LinkedIn publication control-center capabilities remain reachable without requiring a separate Tools-only path as the only entry

#### Scenario: Drafts IA and Backlog are first-class

- **WHEN** the operator needs Flow B drafts or editorial backlog
- **THEN** those work areas are reachable from primary navigation (or equally visible work-area entry points) and are not Tools-only destinations

#### Scenario: Later-owned destinations do not claim unfinished stories

- **WHEN** the operator opens Sistema for Recovery Center scaffolding or navigates via US-106 scaffolding alone for later-owned depth
- **THEN** Sistema is reachable with operator-facing framing, and US-109 / US-111 / US-112 products are not claimed delivered solely by that reachability

#### Scenario: Artículos administration is owned by US-108

- **WHEN** the operator opens Artículos after US-108
- **THEN** Artículos presents the article list/detail administration required by US-108 and US-106 is not cited as the sole delivery of that administration

#### Scenario: Inicio Action Inbox is owned by US-107

- **WHEN** the operator opens Inicio after US-107
- **THEN** Inicio presents the Action Inbox capability required by US-107 and US-106 is not cited as the sole delivery of that inbox

#### Scenario: LinkedIn Health is owned by US-110

- **WHEN** the operator opens Sistema (or the LinkedIn Health entry) after US-110
- **THEN** LinkedIn Health presents the publication-readiness panel required by US-110 and US-106 is not cited as the sole delivery of that Health panel

#### Scenario: US-106 navigation preserves contracts and guards

- **WHEN** US-106 navigation and language changes are applied
- **THEN** backend contracts, campaign_id format, publication rules, cadence/sequence/density logic, auth topology, n8n workflows, and SILVERMAN_LINKEDIN_PUBLICATION_ENABLED remain unchanged

### Requirement: Action Inbox destination routing (US-107)

Each action item MUST link to the most useful destination among: publication detail, article detail, Recovery Center, LinkedIn Health, Drafts IA, Backlog, or Calendar day.

After US-108, article destinations MUST open **Artículos** article detail (selecting/highlighting by **ID técnico** when provided and evidenced). After US-110, LinkedIn Health destinations MUST open the real LinkedIn Health panel under **Sistema** and/or **LinkedIn**. Where later stories still own depth (Recovery Center), destination links to existing scaffolded **Sistema** work areas remain sufficient. Drafts IA and Backlog MUST open their existing first-class work areas. Publication detail and Calendar day MUST reuse existing EventModal / Calendario day selection behavior.

#### Scenario: Publication and calendar destinations open useful targets

- **WHEN** the operator activates an inbox item for a LinkedIn publication or calendar-day issue
- **THEN** the console navigates to publication detail (EventModal or equivalent) or the relevant Calendar day

#### Scenario: Drafts IA and Backlog destinations are first-class

- **WHEN** the operator activates an inbox item for AI drafts waiting approval or backlog attention
- **THEN** the console opens Drafts IA or Backlog without requiring a Tools-only path

#### Scenario: Article destinations open Artículos detail after US-108

- **WHEN** the operator activates an inbox item whose destination is an article with an evidenced ID técnico
- **THEN** the console opens Artículos and selects or highlights that article detail

#### Scenario: LinkedIn Health destinations open Health after US-110

- **WHEN** the operator activates an inbox item whose destination is LinkedIn Health
- **THEN** the console opens the LinkedIn Health panel and does not leave the operator on scaffold-only copy that claims Health is unfinished

#### Scenario: Scaffold destinations remain acceptable for Recovery Center

- **WHEN** the operator activates an inbox item whose deepest fix belongs to Recovery Center
- **THEN** the console navigates to the most useful existing Sistema destination and does not claim US-109 depth solely from that link
