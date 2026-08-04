## ADDED Requirements

### Requirement: Artículos list of article records (US-108)

**Artículos** MUST list article records derived from Flow A campaign metadata and related calendar/schedule (and other existing console-readable operational) data using operator labels. Primary visible language MUST use **Artículo** for each record and MUST NOT use “Campaign” as a primary visible label.

Each article row/card MUST show at minimum when evidenced: article title or best available slug-derived title, flow origin when known (Flow A / Flow B-origin), blog status, LinkedIn package/schedule status, number of LinkedIn publications, next scheduled publication, and attention status.

Title and status MUST dominate the row; **ID técnico** (`campaign_id`) MUST be secondary and MUST NOT dominate the primary row presentation.

The list MUST support search/filter by title, status, origin, attention-required, and date window where data exists.

Article records MUST be derived without inventing publication truth: **Publicada en blog** MUST remain distinct from **Publicada en LinkedIn**; Programada / En espera de envío MUST NOT be labeled as LinkedIn live; `flow_a_complete` and `distribution_scheduled` MUST NOT appear as the primary operator-facing status vocabulary.

Prefer frontend aggregation over new worker endpoints. No campaign metadata schema rename and no persisted article concept as a new backend SoT unless a separate additive read-only helper is strictly necessary and justified.

#### Scenario: Artículos lists operator-facing articles

- **WHEN** an authenticated operator opens Artículos with at least one evidenced Flow A campaign / schedule article record
- **THEN** the work area lists article rows/cards using Artículo terminology (not Campaign) with the minimum fields required when evidenced

#### Scenario: Title and status dominate over ID técnico

- **WHEN** an article row is rendered with both a title (or slug-derived title) and an ID técnico
- **THEN** title and status are primary and the ID técnico is secondary

#### Scenario: Blog live is distinct from LinkedIn live

- **WHEN** an article has blog published/live evidence and separately LinkedIn publication states
- **THEN** blog status and LinkedIn package/schedule/live status are visually and verbally distinct and do not collapse into a single “live” claim

#### Scenario: List search and filters work where data exists

- **WHEN** the operator searches or filters by title, status, origin, attention-required, or date window and matching data exists
- **THEN** the list narrows accordingly without inventing articles that lack evidence

#### Scenario: No Campaign primary label on Artículos

- **WHEN** the operator views Artículos list chrome, headings, filters, cards, or empty states
- **THEN** “Campaign” does not appear as a primary visible label

### Requirement: Article detail pipeline and LinkedIn publications (US-108)

Article detail MUST show an article pipeline timeline from evidenced stages only, covering when available: approved/ready, queued, blog handoff / published-on-blog when evidenced, LinkedIn package generated, distribution scheduled, source processed, and failures/recovery state where available.

The timeline MUST help the operator understand whether the blog is live, whether LinkedIn is live, and what remains to do without requiring the operator to read `flow_a_complete` or `distribution_scheduled` as primary copy.

Article detail MUST show all derived LinkedIn publications grouped under that article with current operator states and next actions.

Stale/incomplete article states MUST be labeled **Procesamiento detenido** or **Requiere recuperación** (or compatible US-106 attention labels such as **Requiere atención** when that is the evidenced class) — never “expired campaign.”

#### Scenario: Pipeline timeline uses evidenced stages

- **WHEN** the operator opens article detail for an Artículo with partial pipeline evidence
- **THEN** the timeline shows only stages for which evidence exists and does not invent completed stages

#### Scenario: LinkedIn publications are grouped under the article

- **WHEN** an Artículo has one or more derived LinkedIn publications
- **THEN** article detail lists those publications under the article with operator states and next actions

#### Scenario: Stale incomplete is not expired campaign

- **WHEN** stale or incomplete processing is evidenced for an article
- **THEN** primary copy uses Procesamiento detenido or Requiere recuperación (or Requiere atención when that is the evidenced class) and does not say “expired campaign”

#### Scenario: Operator understands blog vs LinkedIn remaining work

- **WHEN** the operator views article detail
- **THEN** they can distinguish blog live vs LinkedIn live vs remaining work without reading flow_a_complete or distribution_scheduled as primary status text

### Requirement: Gated diagnostics and safe article actions (US-108)

Article detail MUST provide an advanced diagnostics section that exposes `campaign_id` / **ID técnico**, lifecycle / **Estado del flujo**, source paths, technical evidence, and raw reason codes only after deliberate expansion (collapsed by default).

Actions shown from Article detail MUST be only those backed by existing safe capabilities or explicitly implemented by this story: open publications, open calendar slot, open Recovery Center for an eligible article, refresh, and view diagnostics.

Opening Recovery Center from Artículos MAY navigate to **Sistema** / Recovery framing; this requirement MUST NOT implement US-109 recovery mutations or inspect depth beyond linking / light framing.

Opening or listing articles MUST NOT trigger Flow A re-execution, publish, package, schedule, recovery mutation, or LinkedIn mutation.

This requirement MUST NOT rename backend contracts or `campaign_id`, MUST NOT mutate `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`, MUST NOT change cadence/sequence/density rules, MUST NOT expose the worker API publicly, and MUST NOT introduce n8n Execute Command (ADR-0001). US-106 navigation/language and US-107 Action Inbox MUST remain in force. US-109–US-112 product depth MUST NOT be claimed delivered by this story.

#### Scenario: Diagnostics are collapsed by default

- **WHEN** the operator opens article detail
- **THEN** advanced diagnostics (ID técnico, Estado del flujo, source paths, technical evidence, raw reason codes) are not the primary first-viewport content and appear only after deliberate expansion

#### Scenario: Safe actions only

- **WHEN** the operator views article detail actions
- **THEN** only open publications, open calendar slot, open Recovery Center (when eligible), refresh, and view diagnostics are offered as article-administration actions

#### Scenario: Open and list do not mutate pipelines

- **WHEN** the operator opens Artículos or an article detail
- **THEN** no Flow A re-execution, publish, package, schedule, recovery mutation, or LinkedIn mutation is triggered by that open/list alone

#### Scenario: Recovery link does not claim US-109

- **WHEN** the operator chooses open Recovery Center for an eligible article
- **THEN** the console navigates to the most useful Sistema / Recovery destination and does not claim US-109 recovery mutation depth solely from that link

### Requirement: Action Inbox deep-link into Artículos detail (US-108)

When an Action Inbox item (or equivalent deep link) targets an article with an **ID técnico** / `campaign_id`, opening that destination MUST navigate to **Artículos** and select or highlight the matching article detail when that article is evidenced in the article catalog.

If the targeted ID técnico is not present in the current evidenced catalog, the console MUST open Artículos with a clear not-found / unavailable framing and MUST NOT invent an article record.

#### Scenario: Inbox article destination selects the article

- **WHEN** the operator activates an Action Inbox item whose destination is Artículos with a known ID técnico that exists in the article catalog
- **THEN** Artículos opens and that article is selected or highlighted in detail

#### Scenario: Missing ID técnico is honest

- **WHEN** the operator activates an article destination whose ID técnico is not in the evidenced catalog
- **THEN** Artículos opens without inventing the article and shows a clear unavailable/not-found framing

### Requirement: Artículos dense empty and mobile UX (US-108)

Artículos MUST remain usable on desktop and mobile within the US-106 app-style navigation shell.

On desktop, list and detail MUST use available width with clear hierarchy (title/status primary; diagnostics secondary). On mobile, list rows MUST remain touch-friendly; detail MUST keep title, blog vs LinkedIn status, and attention status above folded diagnostics and long technical evidence.

When no articles are evidenced, Artículos MUST show a useful empty state that explains no articles are available yet and points the operator toward Inicio / Calendario / refresh — not a blank panel and not Campaign jargon.

#### Scenario: Useful empty Artículos state

- **WHEN** no article records are evidenced
- **THEN** Artículos shows a useful empty state without Campaign jargon and without implying LinkedIn or blog live content exists

#### Scenario: Mobile keeps status above diagnostics

- **WHEN** an authenticated operator views article detail on a narrow/mobile viewport
- **THEN** title, blog vs LinkedIn status, and attention status appear before folded diagnostics

### Requirement: US-108 evidence expectations

US-108 implementation evidence MUST include automated tests for article grouping, status vocabulary, diagnostics gating, linked publication association, no-mutation reads, and dense/empty/mobile article views.

Story accepted for US-108 still REQUIRES an operator walkthrough of dense and empty Artículos states on desktop and mobile (screenshots or equivalent) in addition to Vitest. Vitest alone is insufficient for Story accepted.

#### Scenario: Automated tests cover core article behaviors

- **WHEN** the US-108 test suite runs
- **THEN** article grouping, status vocabulary, diagnostics gating, linked publication association, no-mutation reads, and dense/empty/mobile article views are covered

#### Scenario: Story accepted needs operator walkthrough

- **WHEN** Story accepted is evaluated for US-108
- **THEN** Vitest alone is insufficient and an operator dense/empty Artículos walkthrough on desktop and mobile is still required

## MODIFIED Requirements

### Requirement: App-style primary navigation (US-106)

Silverman Authority Manager MUST expose primary navigation for at least: **Inicio**, **Calendario**, **Artículos**, **LinkedIn**, **Drafts IA**, **Backlog**, and **Sistema**.

A new authenticated operator on desktop MUST be able to identify where to review the calendar, LinkedIn publications, AI drafts, backlog, and system health within approximately 10 seconds from the primary chrome (navigation labels visible without opening a Tools-only overflow for those destinations).

**Drafts IA** and **Backlog** MUST be first-class navigation destinations (or equally visible work-area entry points) and MUST NOT be reachable only through a hidden/secondary Tools menu.

**Calendario** MUST keep the existing Week and Month calendar views reachable and operational.

**LinkedIn** MUST keep existing LinkedIn publication control-center capabilities from BL-032 / BL-037 reachable, and those controls MUST remain reachable from contextual item details where already appropriate.

**Inicio** MUST remain a primary destination. After US-107, Inicio MUST host the operational Action Inbox (see US-107 requirements); US-106 alone MUST NOT be cited as delivering Action Inbox content.

**Artículos** MUST remain a reachable destination. After US-108, Artículos MUST host article list/detail administration (see US-108 requirements); US-106 navigation reachability alone MUST NOT be cited as delivering Article administration. **Sistema** MUST remain a reachable destination; Recovery Center (US-109), LinkedIn Health depth (US-110), Calendar operational upgrades (US-111), and Drafts IA / Backlog deep workflows (US-112) MUST NOT be claimed delivered by navigation reachability or US-106 scaffolding alone.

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

- **WHEN** the operator opens Sistema (or navigates via US-106 scaffolding alone for later-owned depth)
- **THEN** Sistema is reachable with operator-facing framing, and US-109 / US-110 / US-111 / US-112 products are not claimed delivered solely by that reachability

#### Scenario: Artículos administration is owned by US-108

- **WHEN** the operator opens Artículos after US-108
- **THEN** Artículos presents the article list/detail administration required by US-108 and US-106 is not cited as the sole delivery of that administration

#### Scenario: Inicio Action Inbox is owned by US-107

- **WHEN** the operator opens Inicio after US-107
- **THEN** Inicio presents the Action Inbox capability required by US-107 and US-106 is not cited as the sole delivery of that inbox

#### Scenario: US-106 navigation preserves contracts and guards

- **WHEN** US-106 navigation and language changes are applied
- **THEN** backend contracts, campaign_id format, publication rules, cadence/sequence/density logic, auth topology, n8n workflows, and SILVERMAN_LINKEDIN_PUBLICATION_ENABLED remain unchanged

### Requirement: Action Inbox destination routing (US-107)

Each action item MUST link to the most useful destination among: publication detail, article detail, Recovery Center, LinkedIn Health, Drafts IA, Backlog, or Calendar day.

After US-108, article destinations MUST open **Artículos** article detail (selecting/highlighting by **ID técnico** when provided and evidenced). Where later stories still own depth (Recovery Center, LinkedIn Health), destination links to existing scaffolded **Sistema** (or LinkedIn) work areas remain sufficient. Drafts IA and Backlog MUST open their existing first-class work areas. Publication detail and Calendar day MUST reuse existing EventModal / Calendario day selection behavior.

#### Scenario: Publication and calendar destinations open useful targets

- **WHEN** the operator activates an inbox item for a LinkedIn publication or calendar-day issue
- **THEN** the console navigates to publication detail (EventModal or equivalent) or the relevant Calendar day

#### Scenario: Drafts IA and Backlog destinations are first-class

- **WHEN** the operator activates an inbox item for AI drafts waiting approval or backlog attention
- **THEN** the console opens Drafts IA or Backlog without requiring a Tools-only path

#### Scenario: Article destinations open Artículos detail after US-108

- **WHEN** the operator activates an inbox item whose destination is an article with an evidenced ID técnico
- **THEN** the console opens Artículos and selects or highlights that article detail

#### Scenario: Scaffold destinations remain acceptable for Recovery and LinkedIn Health

- **WHEN** the operator activates an inbox item whose deepest fix belongs to Recovery Center or LinkedIn Health
- **THEN** the console navigates to the most useful existing Sistema / LinkedIn destination and does not claim US-109 / US-110 depth solely from that link
