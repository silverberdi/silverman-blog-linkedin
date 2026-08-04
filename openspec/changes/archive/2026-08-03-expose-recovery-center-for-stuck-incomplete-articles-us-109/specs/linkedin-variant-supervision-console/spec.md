## ADDED Requirements

### Requirement: Recovery Center list and operator classification labels (US-109)

**Sistema** MUST expose a **Recovery Center** (**Centro de recuperación**) that lists articles/campaigns whose processing is incomplete, stale, blocked, or inconsistent according to existing worker data — not a new recovery taxonomy.

The list MUST classify candidates using existing BL-012 / `flow-a-operational-queue-lifecycle` / incomplete-campaign recovery vocabulary when evidenced, covering at least:

- incomplete
- stale (technical only — see wording rules below)
- retryable
- repair-required
- requeue-required
- active non-stale processing
- manual-intervention-required
- recovery-cancelled

Primary operator labels MUST use Spanish:

- **Procesamiento detenido**
- **Reintento disponible**
- **Reparación requerida**
- **Requiere reencolar**
- **En proceso**
- **Intervención manual requerida**
- **Recuperación cancelada**

The word “stale” (or equivalent English jargon) MUST appear only in advanced technical details. Primary copy MUST say processing is stopped or delayed and whether it is recoverable — never “expired campaign.”

Each list item MUST answer, when evidenced: affected article (title / operator entity, with **ID técnico** secondary), why it is stuck, risk level, recommended action, and what will happen if a mutating recovery is committed.

Prefer frontend aggregation over existing schedule/pending issues, Artículos attention signals, and existing incomplete-campaign recovery inspect responses. An additive read-only list/aggregation worker endpoint MAY be added only if those sources are strictly insufficient; inventing classifications without worker evidence is forbidden.

LinkedIn Health (US-110) MUST remain present and functional on Sistema; Recovery Center is additive alongside Health and MUST NOT regress Health.

This requirement MUST NOT rename backend contracts or `campaign_id`, MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`, MUST NOT change cadence/sequence/density rules, MUST NOT expose the worker API publicly, MUST NOT introduce n8n Execute Command (ADR-0001), MUST NOT invent a new recovery taxonomy, and MUST NOT claim US-111 Calendar upgrades or US-112 Drafts IA / Backlog deep workflows.

#### Scenario: Recovery Center is reachable on Sistema

- **WHEN** an authenticated operator opens Sistema
- **THEN** Centro de recuperación is visible with operator-facing recovery content (not US-106/US-110 placeholder-only copy claiming Recovery is unfinished) and LinkedIn Health remains present

#### Scenario: List uses existing classification vocabulary

- **WHEN** worker-evidenced incomplete, retryable, repair-required, requeue-required, active non-stale processing, manual-intervention-required, or recovery-cancelled candidates exist
- **THEN** Recovery Center lists them with the matching Spanish operator labels without introducing new taxonomy values

#### Scenario: Stale is not primary copy

- **WHEN** a candidate is stale by worker rules
- **THEN** primary copy uses Procesamiento detenido (or another Spanish primary label from the required set that matches the evidenced recoverable/blocked state) and “stale” appears only in advanced technical details

#### Scenario: Each item answers stuck / risk / recommended / commit effect

- **WHEN** the operator views a Recovery Center list item or selected detail
- **THEN** the UI answers affected article, why stuck, risk level, recommended action, and what happens if committed when those facts are evidenced

#### Scenario: Empty recovery list is honest

- **WHEN** no recovery candidates are evidenced
- **THEN** Recovery Center shows a useful empty state and does not invent stuck articles

#### Scenario: Health is preserved

- **WHEN** Recovery Center is implemented on Sistema
- **THEN** the LinkedIn Health panel required by US-110 remains reachable and functional on Sistema

### Requirement: Recovery Center inspect depth (US-109)

Selecting or inspecting a Recovery Center candidate MUST call the existing incomplete-campaign recovery inspect capability (`GET /flow-a/incomplete-campaign-recovery/{campaign_id}` or the console’s authenticated equivalent) and MUST display when returned:

- last valid stage
- recommended recovery action
- reason (stable reason code and/or operator-readable reason)
- summary
- next stage when known
- recent recovery attempts (newest attempts readable; technical fields secondary)

Inspect MUST remain read-only: opening Recovery Center or inspecting a candidate MUST NOT resume, repair, cancel, move files, edit campaign JSON, or invent stage success.

#### Scenario: Inspect shows last-valid-stage and recommendation

- **WHEN** the operator inspects an evidenced Recovery Center candidate
- **THEN** the console shows last valid stage, recommended recovery action, reason, summary, next stage when known, and recent attempts from the inspect response

#### Scenario: Inspect does not mutate

- **WHEN** the operator opens Recovery Center or inspects a candidate
- **THEN** no resume, repair, cancel, filesystem move, or raw JSON edit occurs from that open/inspect alone

#### Scenario: Attempt history is readable

- **WHEN** inspect returns recovery attempts
- **THEN** newest attempts are readable in the primary history presentation and raw technical fields are secondary

### Requirement: Confirmation-gated recovery mutations with dry-run honesty (US-109)

Mutating recovery actions offered by Recovery Center MUST be limited to existing incomplete-campaign recovery capabilities:

- resume
- repair (including allowlisted `clear_stale_execution_claim` when the backend reports it eligible)
- cancel recovery

Every mutating action MUST be explicit and confirmation-gated. When the console’s global dry-run mode is active, mutating recovery actions MUST default to preview/dry-run. Dry-run vs commit MUST be clear before and after every mutating recovery operation.

Destructive or irreversible choices (especially cancel recovery) MUST use stronger confirmation language than routine resume/refresh.

Successful applied (`dry_run=false`) mutations MUST refresh Action Inbox, Article detail, Calendar/LinkedIn views where affected, and System health signals without requiring a full page reload.

Recovery Center MUST NOT invent stage success, move files directly from the browser, edit raw JSON, bypass recovery cancellation, or bypass existing claim/stale/idempotency rules. Clear stale execution claim MUST go through the allowlisted repair path only when eligible.

#### Scenario: Dry-run default when global dry-run is active

- **WHEN** global dry-run is active and the operator initiates resume, repair, clear stale claim, or cancel recovery
- **THEN** the console defaults to preview/dry-run and labels the mode clearly before submission

#### Scenario: Dry-run vs commit visible after mutation

- **WHEN** a mutating recovery operation completes
- **THEN** the UI clearly indicates whether the result was dry-run preview or committed mutation

#### Scenario: Resume repair and cancel are confirmation-gated

- **WHEN** the operator chooses resume, repair (including clear stale claim when eligible), or cancel recovery
- **THEN** the console requires explicit confirmation before calling the mutating worker endpoint

#### Scenario: Cancel uses stronger confirmation

- **WHEN** the operator chooses cancel recovery
- **THEN** confirmation language is stronger than routine resume/refresh and states the irreversible eligibility impact

#### Scenario: Applied mutation refreshes related surfaces

- **WHEN** an applied recovery mutation succeeds
- **THEN** Action Inbox, Article detail, Calendar/LinkedIn views where affected, and System health refresh without a full page reload

#### Scenario: Browser cannot bypass recovery rules

- **WHEN** Recovery Center is used
- **THEN** the console does not move editorial files itself, edit raw campaign JSON, invent stage success, clear cancel state outside worker rules, or bypass claim/stale/idempotency gates

### Requirement: Refuse unsafe recovery actions with next safe step (US-109)

The UI MUST refuse or hide unsafe mutating recovery actions when the backend reports non-stale processing, ambiguous evidence, cancelled recovery, or an otherwise ineligible state.

When an action is refused or hidden, Recovery Center MUST explain the next safe step in operator language (for example wait for active processing, repair ambiguity first, requeue explicitly, or accept that recovery is cancelled).

#### Scenario: Active non-stale processing blocks unsafe mutations

- **WHEN** inspect or a mutation response reports active non-stale processing / manual intervention required
- **THEN** unsafe resume/repair actions are refused or hidden and the UI explains the next safe step

#### Scenario: Cancelled recovery blocks resume and repair

- **WHEN** recovery is cancelled
- **THEN** resume and repair are refused or hidden, cancel bypass is not offered, and the UI explains that recovery eligibility remains cancelled

#### Scenario: Ambiguous or ineligible evidence blocks unsafe actions

- **WHEN** the backend reports ambiguous evidence or an ineligible repair/resume state
- **THEN** unsafe actions are refused or hidden with a next-safe-step explanation

### Requirement: Recovery destination wiring from Action Inbox and Artículos (US-109)

Action Inbox destinations of kind Recovery Center / `sistema_recovery` MUST open the real Recovery Center on Sistema (not placeholder-only copy). When an **ID técnico** / `campaign_id` is evidenced on the destination, Recovery Center MUST select or highlight that candidate when present in the recovery list or after inspect.

Artículos “open Recovery Center” for an eligible article MUST navigate to the real Recovery Center and select/highlight that article’s recovery candidate when the ID técnico is evidenced.

#### Scenario: Inbox sistema_recovery opens real Recovery Center

- **WHEN** the operator activates an Action Inbox item whose destination is Recovery Center / `sistema_recovery`
- **THEN** the console opens Sistema Recovery Center depth and does not leave the operator on placeholder-only unfinished copy

#### Scenario: Inbox selects campaign when ID técnico evidenced

- **WHEN** a Recovery Center inbox destination includes an evidenced ID técnico that resolves to a recovery candidate or inspectable campaign
- **THEN** Recovery Center selects or highlights that candidate

#### Scenario: Artículos open Recovery Center selects the article

- **WHEN** the operator chooses open Recovery Center from an eligible Artículos detail
- **THEN** the console opens Recovery Center and selects or highlights that article’s recovery candidate when the ID técnico is evidenced

### Requirement: US-109 evidence expectations

Evidence for US-109 MUST include:

- frontend tests for each recovery class/label mapping in scope
- frontend tests for each mutating recovery action path (resume, repair/clear-stale-claim when eligible, cancel)
- dry-run vs commit confirmation tests
- blocked-action / refuse-unsafe-action tests
- backend/API contract tests **if** a new aggregation endpoint is added

Story acceptance MUST still require an operator walkthrough with at least one retryable fixture and one blocked fixture. Implementation alone MUST NOT mark US-109 or BL-038 Story accepted / closed.

#### Scenario: Vitest covers classes actions dry-run and blocked paths

- **WHEN** US-109 automated tests run
- **THEN** they cover recovery class/label mapping, mutating action confirmation paths, dry-run vs commit honesty, and blocked-action cases

#### Scenario: Aggregation endpoint requires contract tests when added

- **WHEN** an additive recovery list/aggregation worker endpoint is introduced
- **THEN** backend/API contract tests cover that endpoint

#### Scenario: Story accepted still needs walkthrough

- **WHEN** implementation and automated tests pass
- **THEN** US-109 / BL-038 are not marked Story accepted solely by that evidence; operator walkthrough with at least one retryable and one blocked fixture remains required

## MODIFIED Requirements

### Requirement: App-style primary navigation (US-106)

Silverman Authority Manager MUST expose primary navigation for at least: **Inicio**, **Calendario**, **Artículos**, **LinkedIn**, **Drafts IA**, **Backlog**, and **Sistema**.

A new authenticated operator on desktop MUST be able to identify where to review the calendar, LinkedIn publications, AI drafts, backlog, and system health within approximately 10 seconds from the primary chrome (navigation labels visible without opening a Tools-only overflow for those destinations).

**Drafts IA** and **Backlog** MUST be first-class navigation destinations (or equally visible work-area entry points) and MUST NOT be reachable only through a hidden/secondary Tools menu.

**Calendario** MUST keep the existing Week and Month calendar views reachable and operational.

**LinkedIn** MUST keep existing LinkedIn publication control-center capabilities from BL-032 / BL-037 reachable, and those controls MUST remain reachable from contextual item details where already appropriate.

**Inicio** MUST remain a primary destination. After US-107, Inicio MUST host the operational Action Inbox (see US-107 requirements); US-106 alone MUST NOT be cited as delivering Action Inbox content.

**Artículos** MUST remain a reachable destination. After US-108, Artículos MUST host article list/detail administration (see US-108 requirements); US-106 navigation reachability alone MUST NOT be cited as delivering Article administration.

**Sistema** MUST remain a reachable destination. After US-110, Sistema and/or LinkedIn MUST host the LinkedIn Health panel (see US-110 requirements); US-106 navigation reachability alone MUST NOT be cited as delivering LinkedIn Health. After US-109, Sistema MUST host the Recovery Center (see US-109 requirements); US-106 navigation reachability alone MUST NOT be cited as delivering Recovery Center. Calendar operational upgrades (US-111) and Drafts IA / Backlog deep workflows (US-112) MUST NOT be claimed delivered by navigation reachability or US-106 scaffolding alone.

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

- **WHEN** the operator navigates via US-106 scaffolding alone for later-owned depth (US-111 / US-112)
- **THEN** those destinations remain reachable with operator-facing framing, and US-111 / US-112 products are not claimed delivered solely by that reachability

#### Scenario: Artículos administration is owned by US-108

- **WHEN** the operator opens Artículos after US-108
- **THEN** Artículos presents the article list/detail administration required by US-108 and US-106 is not cited as the sole delivery of that administration

#### Scenario: Inicio Action Inbox is owned by US-107

- **WHEN** the operator opens Inicio after US-107
- **THEN** Inicio presents the Action Inbox capability required by US-107 and US-106 is not cited as the sole delivery of that inbox

#### Scenario: LinkedIn Health is owned by US-110

- **WHEN** the operator opens Sistema (or the LinkedIn Health entry) after US-110
- **THEN** LinkedIn Health presents the publication-readiness panel required by US-110 and US-106 is not cited as the sole delivery of that Health panel

#### Scenario: Recovery Center is owned by US-109

- **WHEN** the operator opens Sistema Recovery Center after US-109
- **THEN** Recovery Center presents the inspect/mutation depth required by US-109 and US-106 is not cited as the sole delivery of that Recovery Center

#### Scenario: US-106 navigation preserves contracts and guards

- **WHEN** US-106 navigation and language changes are applied
- **THEN** backend contracts, campaign_id format, publication rules, cadence/sequence/density logic, auth topology, n8n workflows, and SILVERMAN_LINKEDIN_PUBLICATION_ENABLED remain unchanged

### Requirement: Action Inbox destination routing (US-107)

Each action item MUST link to the most useful destination among: publication detail, article detail, Recovery Center, LinkedIn Health, Drafts IA, Backlog, or Calendar day.

After US-108, article destinations MUST open **Artículos** article detail (selecting/highlighting by **ID técnico** when provided and evidenced). After US-110, LinkedIn Health destinations MUST open the real LinkedIn Health panel under **Sistema** and/or **LinkedIn**. After US-109, Recovery Center destinations MUST open the real Recovery Center under **Sistema** (selecting/highlighting by **ID técnico** when provided and evidenced). Drafts IA and Backlog MUST open their existing first-class work areas. Publication detail and Calendar day MUST reuse existing EventModal / Calendario day selection behavior.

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

#### Scenario: Recovery Center destinations open Recovery after US-109

- **WHEN** the operator activates an inbox item whose deepest fix belongs to Recovery Center
- **THEN** the console opens the real Recovery Center on Sistema and does not leave the operator on placeholder-only unfinished Recovery copy

### Requirement: Gated diagnostics and safe article actions (US-108)

Article detail MUST provide an advanced diagnostics section that exposes `campaign_id` / **ID técnico**, lifecycle / **Estado del flujo**, source paths, technical evidence, and raw reason codes only after deliberate expansion (collapsed by default).

Actions shown from Article detail MUST be only those backed by existing safe capabilities or explicitly implemented by this story or a later story that owns the action depth: open publications, open calendar slot, open Recovery Center for an eligible article, refresh, and view diagnostics.

Opening Recovery Center from Artículos MUST navigate to the real **Sistema** Recovery Center (US-109). Opening the link alone MUST NOT perform recovery mutations; inspect/mutation depth is owned by Recovery Center after navigation.

Opening or listing articles MUST NOT trigger Flow A re-execution, publish, package, schedule, recovery mutation, or LinkedIn mutation.

This requirement MUST NOT rename backend contracts or `campaign_id`, MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`, MUST NOT change cadence/sequence/density rules, MUST NOT expose the worker API publicly, and MUST NOT introduce n8n Execute Command (ADR-0001). US-106 navigation/language and US-107 Action Inbox MUST remain in force. US-111–US-112 product depth MUST NOT be claimed delivered by this story.

#### Scenario: Diagnostics are collapsed by default

- **WHEN** the operator opens article detail
- **THEN** advanced diagnostics (ID técnico, Estado del flujo, source paths, technical evidence, raw reason codes) are not the primary first-viewport content and appear only after deliberate expansion

#### Scenario: Safe actions only

- **WHEN** the operator views article detail actions
- **THEN** only open publications, open calendar slot, open Recovery Center (when eligible), refresh, and view diagnostics are offered as article-administration actions

#### Scenario: Open and list do not mutate pipelines

- **WHEN** the operator opens Artículos or an article detail
- **THEN** no Flow A re-execution, publish, package, schedule, recovery mutation, or LinkedIn mutation is triggered by that open/list alone

#### Scenario: Recovery link opens real Recovery Center after US-109

- **WHEN** the operator chooses open Recovery Center for an eligible article
- **THEN** the console navigates to Sistema Recovery Center depth and selects or highlights that article when the ID técnico is evidenced, without performing a recovery mutation from the Artículos click alone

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

This requirement MUST NOT rename backend contracts or `campaign_id`, MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`, MUST NOT change cadence/sequence/density rules, MUST NOT expose the worker API publicly, MUST NOT introduce n8n Execute Command (ADR-0001), and MUST NOT claim US-111 Calendar upgrades or US-112 Drafts IA / Backlog deep workflows. Recovery Center depth is owned by US-109 and MUST remain available on Sistema alongside Health without Health regressing.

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

### Requirement: LinkedIn Health links to affected publications and Action Inbox (US-110)

LinkedIn Health MUST link affected blocked or failed LinkedIn publications and related Action Inbox items when those items are evidenced in existing schedule / pending-supervision / Action Inbox data.

Links MUST reuse existing publication detail (EventModal or equivalent) and Inicio Action Inbox destinations. Links to Recovery Center MUST open the real Sistema Recovery Center (US-109) when the destination is recovery-related; Health MUST NOT claim Recovery Center mutation depth as part of LinkedIn Health itself.

#### Scenario: Blocked or failed publications are linkable

- **WHEN** LinkedIn Health shows blockers that affect specific blocked or failed publications evidenced in console data
- **THEN** the operator can navigate to those publication details (or the most useful LinkedIn/Calendario detail path)

#### Scenario: Related Action Inbox items are reachable

- **WHEN** Action Inbox contains LinkedIn auth/token or readiness items that map to LinkedIn Health
- **THEN** LinkedIn Health provides a path back to Inicio Action Inbox (or equivalent) and inbox LinkedIn Health destinations open the real Health panel
