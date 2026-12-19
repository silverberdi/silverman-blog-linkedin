## ADDED Requirements

### Requirement: Inicio default landing and Action Inbox (US-107)

After successful authentication, Silverman Authority Manager MUST land the operator on **Inicio** as the default work area unless a deep link targets another work area, calendar view/day, or specific item.

**Inicio** MUST present a prioritized **Action Inbox** that aggregates actionable operational work from existing schedule-visibility, pending-supervision, filter/hidden-critical, freshness, Flow B drafts, backlog, session, and LinkedIn readiness signals already available to the console (frontend aggregation preferred). The inbox MUST NOT invent new publication truth, MUST NOT equate **En espera de envío** with **Publicada en LinkedIn**, and MUST NOT introduce background publish cron, browser-owned auto-publish, n8n activation, or LinkedIn auto-publish behavior.

Action counts and item presence MUST stay consistent with existing schedule / pending-supervision / operational count data already shown elsewhere in the console.

This requirement MUST NOT rename backend contracts or `campaign_id`, MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`, MUST NOT change cadence/sequence/density rules, MUST NOT expose the worker API publicly, and MUST NOT introduce n8n Execute Command (ADR-0001). US-106 navigation and operator language MUST remain in force. US-108–US-112 product depth MUST NOT be claimed delivered by inbox destination links alone.

#### Scenario: Default landing is Inicio after auth

- **WHEN** an authenticated operator opens the console without a deep link to another work area, day, or item
- **THEN** the active work area is Inicio with the Action Inbox visible

#### Scenario: Deep link preserves non-Inicio target

- **WHEN** a deep link targets another work area, calendar day, or specific item
- **THEN** the console opens that target and does not force Inicio over the deep link

#### Scenario: Inbox does not invent publication truth

- **WHEN** Action Inbox items and counts are derived
- **THEN** they remain consistent with existing schedule-visibility / pending-supervision / operational data and do not claim LinkedIn API published for Programada or En espera de envío items

#### Scenario: No auto-publish or n8n activation from US-107

- **WHEN** US-107 Action Inbox is implemented
- **THEN** no background publish cron, browser-owned auto-publish, n8n activation, or LinkedIn auto-publish behavior is introduced

### Requirement: Action Inbox item shape, severity, and grouping (US-107)

Each Action Inbox item MUST include: a plain title, a short reason, an affected entity label, a severity, a last observed time when available, and one recommended next step.

The inbox MUST group and prioritize actionable work by severity and type, covering at least when evidenced: critical failures, blocked LinkedIn publications, due-but-not-sent / sequence / cadence blockers, stale/incomplete articles, LinkedIn auth/token problems, AI drafts waiting approval, calendar gaps, and critical items hidden by filters.

Highest-risk items MUST appear first. Severity MUST be conveyed with both text and visual treatment, not color alone. Primary copy MUST answer “what happened?” and “what can I do?” without exposing raw error codes as the first sentence.

Dashboard metrics shown with Inicio MUST be operational counts (schedule/pending/health/freshness class), not business-performance or engagement analytics, and MUST NOT imply reach/engagement unless sourced from real metrics capabilities (out of scope for this story).

#### Scenario: Item fields are present

- **WHEN** an actionable condition is evidenced and rendered in the Action Inbox
- **THEN** the item shows plain title, short reason, affected entity label, severity, recommended next step, and last observed time when available

#### Scenario: Highest-risk items appear first

- **WHEN** multiple action items of different severities are present
- **THEN** the highest-risk item appears first and severity is communicated with text and visual treatment

#### Scenario: Plain language before raw codes

- **WHEN** an action item describes a failure or blocker
- **THEN** the first sentence answers what happened and what the operator can do without leading with a raw error code

#### Scenario: Metrics stay operational

- **WHEN** Inicio shows summary counts beside or below the inbox
- **THEN** labels remain operational (not engagement/reach analytics) and preserve US-083 / US-106 honesty

### Requirement: Action Inbox destination routing (US-107)

Each action item MUST link to the most useful destination among: publication detail, article detail, Recovery Center, LinkedIn Health, Drafts IA, Backlog, or Calendar day.

Where later stories own depth (Artículos detail, Recovery Center, LinkedIn Health), destination links to existing scaffolded **Artículos** / **Sistema** (or LinkedIn) work areas are sufficient for US-107. Drafts IA and Backlog MUST open their existing first-class work areas. Publication detail and Calendar day MUST reuse existing EventModal / Calendario day selection behavior.

#### Scenario: Publication and calendar destinations open useful targets

- **WHEN** the operator activates an inbox item for a LinkedIn publication or calendar-day issue
- **THEN** the console navigates to publication detail (EventModal or equivalent) or the relevant Calendar day

#### Scenario: Drafts IA and Backlog destinations are first-class

- **WHEN** the operator activates an inbox item for AI drafts waiting approval or backlog attention
- **THEN** the console opens Drafts IA or Backlog without requiring a Tools-only path

#### Scenario: Scaffold destinations are acceptable for later-owned depth

- **WHEN** the operator activates an inbox item whose deepest fix belongs to Artículos, Recovery Center, or LinkedIn Health
- **THEN** the console navigates to the most useful existing Artículos / Sistema / LinkedIn destination and does not claim US-108 / US-109 / US-110 depth solely from that link

### Requirement: Action Inbox empty state and first viewport (US-107)

When nothing needs action, Inicio MUST show a useful empty state: the next scheduled publications and confirmation of system data freshness, not a blank dashboard.

On desktop, the first viewport MUST show the Action Inbox plus a compact system freshness/health summary. On mobile, the first viewport MUST show the top urgent inbox items before secondary metrics.

#### Scenario: Useful empty state

- **WHEN** the Action Inbox has no actionable items
- **THEN** Inicio shows next scheduled publications and system data freshness instead of a blank dashboard

#### Scenario: Desktop first viewport

- **WHEN** an authenticated operator views Inicio on desktop with actionable items present
- **THEN** the first viewport shows the Action Inbox plus a compact freshness/health summary

#### Scenario: Mobile urgent-first

- **WHEN** an authenticated operator views Inicio on a narrow/mobile viewport with actionable items present
- **THEN** top urgent items appear before secondary metrics

### Requirement: Session vs LinkedIn expiry and hidden-critical surfacing (US-107)

The Action Inbox and Inicio copy MUST distinguish operator session expiry from LinkedIn OAuth/token expiry. The console MUST NOT tell the operator a campaign or article expired when the actual issue is operator login/session expiry or LinkedIn reauthorization.

Stale/incomplete article conditions, when evidenced, MUST use operator labels such as **Procesamiento detenido**, **Requiere atención**, or recovery-oriented framing — not “expired campaign.”

Critical items hidden by filters MUST be surfaced from Inicio without requiring the operator to know which filter hides them.

#### Scenario: Operator session expiry is not campaign expiry

- **WHEN** the operator session is expired (or otherwise action-required session vocabulary applies)
- **THEN** messaging uses session vocabulary and does not claim a campaign or article expired

#### Scenario: LinkedIn token/OAuth problem is distinct

- **WHEN** LinkedIn OAuth/token/reauthorization problems are evidenced
- **THEN** inbox copy identifies LinkedIn reauthorization/token issues and does not describe them as operator session expiry or campaign expiry

#### Scenario: Hidden critical items surface on Inicio

- **WHEN** filters hide one or more critical failures
- **THEN** Inicio Action Inbox surfaces that condition with a recommended next step that does not require the operator to know which filter is hiding them

### Requirement: US-107 evidence expectations

US-107 implementation evidence MUST include automated tests for prioritization, empty state, destination routing, hidden-critical surfacing, and session-vs-LinkedIn-expiry wording.

Story accepted for US-107 still REQUIRES an operator walkthrough of dense and empty Action Inbox states on desktop and mobile (screenshots or equivalent) in addition to Vitest. Vitest alone is insufficient for Story accepted.

#### Scenario: Automated tests cover core inbox behaviors

- **WHEN** the US-107 test suite runs
- **THEN** prioritization, empty state, destination routing, hidden-critical surfacing, and session-vs-LinkedIn-expiry wording are covered

#### Scenario: Story accepted needs operator walkthrough

- **WHEN** US-107 is evaluated for Story accepted
- **THEN** dense and empty inbox walkthrough evidence on desktop and mobile is required unless the operator explicitly waives the formal pack, and Vitest alone is not treated as Story accepted

## MODIFIED Requirements

### Requirement: App-style primary navigation (US-106)

Silverman Authority Manager MUST expose primary navigation for at least: **Inicio**, **Calendario**, **Artículos**, **LinkedIn**, **Drafts IA**, **Backlog**, and **Sistema**.

A new authenticated operator on desktop MUST be able to identify where to review the calendar, LinkedIn publications, AI drafts, backlog, and system health within approximately 10 seconds from the primary chrome (navigation labels visible without opening a Tools-only overflow for those destinations).

**Drafts IA** and **Backlog** MUST be first-class navigation destinations (or equally visible work-area entry points) and MUST NOT be reachable only through a hidden/secondary Tools menu.

**Calendario** MUST keep the existing Week and Month calendar views reachable and operational.

**LinkedIn** MUST keep existing LinkedIn publication control-center capabilities from BL-032 / BL-037 reachable, and those controls MUST remain reachable from contextual item details where already appropriate.

**Inicio** MUST remain a primary destination. After US-107, Inicio MUST host the operational Action Inbox (see US-107 requirements); US-106 alone MUST NOT be cited as delivering Action Inbox content. **Artículos** and **Sistema** MUST remain reachable destinations; Article administration (US-108), Recovery Center (US-109), LinkedIn Health depth (US-110), Calendar operational upgrades (US-111), and Drafts IA / Backlog deep workflows (US-112) MUST NOT be claimed delivered by navigation reachability or US-106 scaffolding alone.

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

- **WHEN** the operator opens Artículos or Sistema (or navigates via US-106 scaffolding alone)
- **THEN** those destinations are reachable with operator-facing framing, and US-108 / US-109 / US-110 / US-111 / US-112 products are not claimed delivered solely by that reachability

#### Scenario: Inicio Action Inbox is owned by US-107

- **WHEN** the operator opens Inicio after US-107
- **THEN** Inicio presents the Action Inbox capability required by US-107 and US-106 is not cited as the sole delivery of that inbox

#### Scenario: US-106 navigation preserves contracts and guards

- **WHEN** US-106 primary navigation is implemented
- **THEN** backend contracts, `campaign_id` format, publication rules, cadence/sequence/density logic, auth topology, n8n workflows, and LinkedIn publication enablement semantics remain unchanged
