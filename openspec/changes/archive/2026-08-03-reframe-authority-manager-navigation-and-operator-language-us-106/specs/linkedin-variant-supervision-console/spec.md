## ADDED Requirements

### Requirement: App-style primary navigation (US-106)

Silverman Authority Manager MUST expose primary navigation for at least: **Inicio**, **Calendario**, **Artículos**, **LinkedIn**, **Drafts IA**, **Backlog**, and **Sistema**.

A new authenticated operator on desktop MUST be able to identify where to review the calendar, LinkedIn publications, AI drafts, backlog, and system health within approximately 10 seconds from the primary chrome (navigation labels visible without opening a Tools-only overflow for those destinations).

**Drafts IA** and **Backlog** MUST be first-class navigation destinations (or equally visible work-area entry points) and MUST NOT be reachable only through a hidden/secondary Tools menu.

**Calendario** MUST keep the existing Week and Month calendar views reachable and operational.

**LinkedIn** MUST keep existing LinkedIn publication control-center capabilities from BL-032 / BL-037 reachable, and those controls MUST remain reachable from contextual item details where already appropriate.

**Inicio**, **Artículos**, and **Sistema** MUST be reachable destinations under this story. Deeper Action Inbox content (US-107), Article administration (US-108), Recovery Center (US-109), LinkedIn Health depth (US-110), Calendar operational upgrades (US-111), and Drafts IA / Backlog deep workflows (US-112) MUST NOT be claimed delivered by US-106 alone; scaffolding or existing capability reuse is sufficient for those destinations.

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

#### Scenario: Scaffolded destinations do not claim later stories

- **WHEN** the operator opens Inicio, Artículos, or Sistema under US-106
- **THEN** those destinations are reachable with operator-facing framing, and US-107 / US-108 / US-109 / US-110 / US-111 / US-112 products are not claimed delivered solely by that reachability

#### Scenario: US-106 navigation preserves contracts and guards

- **WHEN** US-106 primary navigation is implemented
- **THEN** backend contracts, `campaign_id` format, publication rules, cadence/sequence/density logic, auth topology, n8n workflows, and LinkedIn publication enablement semantics remain unchanged

### Requirement: Operator editorial language and Campaign ban (US-106)

On primary operator-facing surfaces (navigation, page headings, filters, cards, primary buttons, and normal empty states), the console MUST use editorial/operational language:

- **Artículo** for the operator-facing representation of a campaign/blog-post record
- **Publicación LinkedIn** for a LinkedIn variant
- **ID técnico** for `campaign_id` when identity must be shown outside advanced diagnostics
- **Estado del flujo** for campaign lifecycle state when that concept is shown outside advanced diagnostics

The term **“Campaign”** MUST NOT appear as a primary visible label in navigation, page headings, filters, cards, primary buttons, or normal operator-facing empty states.

Raw backend identifiers (`campaign_id`, `variant_id`, `publish_state`, `operator_supervision`, and equivalent wire tokens) MUST remain available only in diagnostics, advanced details, tooltips, copy-to-debug affordances, or test IDs where implementation requires them. Backend field names MUST NOT be renamed.

Operator-visible content/system state labels on primary surfaces MUST use:

- **Programada**
- **En espera de envío**
- **Publicada en LinkedIn**
- **Publicada en blog**
- **Cancelada**
- **Fallida**
- **Bloqueada**
- **Requiere atención**
- **Procesamiento detenido**

US-083 honesty MUST be preserved under the Spanish labels: **En espera de envío** MUST NOT be presented as LinkedIn API published / **Publicada en LinkedIn**; **Publicada en blog** MUST remain visually and verbally distinct from **Publicada en LinkedIn**; campaign `flow_a_complete` and blog handoff MUST NOT be equated with LinkedIn live.

Session states MUST remain unmistakable and separate from content/system states: unauthenticated, authenticated, expired session, forbidden, and service unavailable (US-040D / US-100 meanings preserved).

#### Scenario: Primary surfaces use Artículo and Publicación LinkedIn

- **WHEN** the console renders primary headings, filters, cards, or empty states that refer to a campaign/blog-post record or LinkedIn variant
- **THEN** primary visible labels use Artículo and Publicación LinkedIn (not Campaign as the primary term)

#### Scenario: Campaign banned on primary surfaces

- **WHEN** an authenticated operator scans navigation, page headings, filters, cards, primary buttons, and normal empty states
- **THEN** “Campaign” does not appear as a primary visible label on those surfaces

#### Scenario: Technical IDs stay secondary

- **WHEN** `campaign_id` or equivalent wire identifiers are shown
- **THEN** they appear as ID técnico / diagnostics / advanced / tooltip / copy-to-debug / test-id surfaces rather than as the primary row title language

#### Scenario: Spanish publication states preserve honesty

- **WHEN** the console renders LinkedIn items in pending, queued, published, failed, cancelled, or blog completed states
- **THEN** primary labels use Programada / En espera de envío / Publicada en LinkedIn / Fallida / Cancelada / Publicada en blog as applicable, En espera de envío is not claimed Publicada en LinkedIn, and Publicada en blog stays distinct from Publicada en LinkedIn

#### Scenario: Session states stay separate from content states

- **WHEN** the session is anonymous, expired, forbidden, or service unavailable
- **THEN** the UI presents those session states unmistakably and does not relabel them as content states such as Cancelada, Fallida, or Procesamiento detenido

### Requirement: Desktop and mobile navigation UX (US-106)

Desktop layout MUST use app-style navigation that uses available width and MUST NOT cram every feature into one crowded header.

Mobile navigation MUST be touch-friendly and collapsible, and MUST NOT hide critical session or system warnings while collapsed or while the operator opens navigation.

Long educational or disclaimer text MUST NOT permanently dominate the first viewport; such details MAY remain available on demand (including AccountMenu / diagnostics patterns from US-100).

The dark theme MUST be preserved with modern spacing, hierarchy, and controls. The result MUST NOT look like a legacy form/table skin.

Story accepted for US-106 still REQUIRES an operator desktop and mobile visual walkthrough or screenshots in addition to automated Vitest coverage for navigation presence and language replacement.

#### Scenario: Desktop nav is app-style and not a crowded header dump

- **WHEN** an authenticated operator views the console on a desktop-width viewport
- **THEN** primary destinations are presented in app-style navigation that uses available width and does not cram every feature into one crowded header

#### Scenario: Mobile nav collapses without hiding critical warnings

- **WHEN** an authenticated operator views the console on a narrow viewport and opens or collapses navigation
- **THEN** navigation is touch-friendly and collapsible, and critical session/system warnings remain operator-visible

#### Scenario: Disclaimer text is on demand

- **WHEN** the session is authenticated and the first viewport is shown
- **THEN** long educational/disclaimer text does not permanently dominate the first viewport and remains available on demand

#### Scenario: Dark modern visual baseline

- **WHEN** the US-106 navigation and language reframing is rendered
- **THEN** the dark theme remains with modern spacing/hierarchy/controls and does not present as a legacy form/table skin

## MODIFIED Requirements

### Requirement: Operator-language LinkedIn publication status (US-083)

For LinkedIn-channel items on the Silverman Authority Manager / LinkedIn console (Week, Month, EventModal, status chips/filters/count cards, and related surfaces that surface publication labels), the console MUST present **operator-language primary status** that distinguishes at least:

- **Programada** — not yet authorized to send (maps from `pending` / equivalent pre-send supervision window; formerly English “Scheduled”)
- **En espera de envío** — authorized to send but not yet on LinkedIn (maps from `queued`, and from in-flight `publishing` when shown; formerly English “Waiting to send”)
- **Publicada en LinkedIn** — confirmed LinkedIn API publication evidence (maps from `published` and/or `linkedin_api_published === true`; formerly English “Live on LinkedIn”)
- **Fallida** — publication failed (maps from `failed`; formerly English “Failed”)
- **Cancelada** — will not send unless restored via approved reopen (maps from `cancelled`; formerly English “Cancelled”)

Additional primary operator labels required by US-106 for attention/system framing on primary surfaces include **Bloqueada**, **Requiere atención**, and **Procesamiento detenido** where those conditions are already evidenced by console data (without inventing new publication wire values).

Technical `publish_state` / `publication_state` MAY remain visible as secondary diagnostics. The console MUST NOT invent new campaign `publish_state` wire values solely for this labeling. Backend identifiers remain diagnostics/advanced/tooltip/test-id only under US-106.

The console MUST make clear that **En espera de envío** / `queued` is **not** LinkedIn API published / **Publicada en LinkedIn**.

Blog-channel **Publicada en blog** (`publication_state: completed`; formerly English “Published on blog”) MUST remain visually and verbally distinct from **Publicada en LinkedIn**. The console MUST NOT label blog completed items as Publicada en LinkedIn.

This requirement remains the BL-032 / US-083 control-center **foundation** for honest status, updated by US-106 for Spanish primary labels. Postpone/reschedule **control redesign** for not-Live variants including `pending` and `queued` remains US-084. Cancel for not-Live variants including `queued` remains US-085. Publish now for eligible not-Live variants remains US-086. This requirement MUST NOT reopen BL-015 as supervision-only product closure.

#### Scenario: Pending shows as Programada, not live

- **WHEN** the console renders a LinkedIn item whose display/publication state is `pending`
- **THEN** the primary operator label is **Programada** (not Publicada en LinkedIn) and the presentation does not claim LinkedIn API published

#### Scenario: Queued shows as En espera de envío, not live

- **WHEN** the console renders a LinkedIn item whose display/publication state is `queued`
- **THEN** the primary operator label is **En espera de envío** and the presentation makes clear the item is not yet on LinkedIn / not LinkedIn API published

#### Scenario: Published evidence shows Publicada en LinkedIn

- **WHEN** the console renders a LinkedIn item with `publication_state` `published` or `linkedin_api_published` true
- **THEN** the primary operator label is **Publicada en LinkedIn**

#### Scenario: Failed and cancelled use operator language

- **WHEN** the console renders LinkedIn items with display states `failed` and `cancelled`
- **THEN** primary labels are **Fallida** and **Cancelada** respectively and neither is labeled Publicada en LinkedIn

#### Scenario: Blog published-on-site stays distinct from LinkedIn live

- **WHEN** the console renders a blog item labeled Publicada en blog beside a LinkedIn item labeled Publicada en LinkedIn
- **THEN** the two labels remain distinct and the blog item MUST NOT claim LinkedIn API published / Publicada en LinkedIn

#### Scenario: US-083 foundation does not forbid later control-center mutations

- **WHEN** the US-083 honest-status foundation is considered alone
- **THEN** postpone/reschedule is owned by US-084, cancel for pending and queued is owned by US-085, and publish now is owned by US-086 rather than forbidden by US-083

### Requirement: Primary vs secondary header affordances (US-101)

The supervision console MUST keep contextual primary operator affordances immediately visible within the active work area as applicable: Week/Month view switching when on **Calendario**, Filters, Refresh, and dry-run vs commit (or an equally clear primary safety control).

US-106 app-style primary navigation supersedes Tools-only access for **Drafts IA** (Flow B drafts) and **Backlog** (editorial content backlog). Those destinations MUST be first-class navigation (or equally visible work-area entry points) and MUST NOT be presented only as Tools overflow items.

Secondary / settings actions that remain non-destination tools (at minimum Gap settings, and optionally enablement detail) MUST be reached from an overflow / More / Tools menu, AccountMenu, or equivalent and MUST NOT appear as a permanent peer row of full-width buttons competing with primary controls on mobile.

Long LinkedIn enablement / publish-guard prose MUST be quiet or on-demand (compact chip, menu detail, or tooltip) and MUST NOT permanently occupy a large header chunk after login.

The UAT/prod pairing env badge MUST remain visible without requiring a permanent educational authenticated session banner (US-100 compact account chrome remains the authenticated identity surface).

Gap settings modal capability MUST remain reachable from an overflow / Account / Tools path. Flow B drafts and Content backlog capabilities MUST remain reachable via their US-106 first-class destinations (and MAY additionally remain linked from Tools for continuity). This requirement MUST NOT change Google allowlist semantics, operator JWT console→API auth, US-040D session vocabulary meanings, n8n→worker API-key auth (ADR-0001), or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. It MUST NOT restore a permanent educational authenticated session strip.

#### Scenario: Calendario contextual affordances stay immediately visible

- **WHEN** the operator is on Calendario
- **THEN** Week/Month, Filters, Refresh, and dry-run vs commit (or an equally clear primary safety control) remain immediately visible without opening an overflow menu

#### Scenario: Drafts IA and Backlog are not Tools-only

- **WHEN** the operator needs Drafts IA or Backlog
- **THEN** those destinations are reachable from primary navigation (or equally visible work-area entry points) and are not solely Tools overflow items

#### Scenario: Gap settings remains secondary

- **WHEN** the operator needs Gap settings
- **THEN** that action is reached from an overflow / More / Tools / Account path (or equivalent) and is not presented as a permanent peer row of full-width header buttons on mobile

#### Scenario: Secondary settings modal remains reachable

- **WHEN** the operator chooses Gap settings from the overflow / Account / Tools path
- **THEN** the corresponding modal still opens with existing capability preserved

#### Scenario: Enablement prose is quiet or on-demand

- **WHEN** LinkedIn publication enablement / publish-guard context is shown after login
- **THEN** long enablement prose does not permanently occupy a large header chunk and is quiet or on-demand (compact chip, menu detail, or tooltip)

#### Scenario: Env badge remains without educational session banner

- **WHEN** environment pairing succeeds and the session is authenticated
- **THEN** the UAT/prod env badge remains visible and the UI does not require a permanent educational authenticated session strip to show pairing

#### Scenario: US-101 plus US-106 preserves auth, enablement, and US-100 chrome

- **WHEN** US-106 navigation reframing updates header/secondary affordances
- **THEN** Google allowlist + operator JWT path, US-040D session vocabulary meanings, n8n API-key machine auth, and LinkedIn publication enablement semantics remain unchanged, and US-100 compact account chrome remains (no restored educational session strip)

### Requirement: Responsive operational metrics for mobile (US-102)

On a narrow viewport, the supervision console’s seven operational count cards MUST NOT force a long vertical gauntlet before Week/Month content. The console MUST reflow those counts via a denser strip, a collapsible metrics summary, or an equivalent compact presentation so calendar supervision remains reachable near the top of the primary scan path after header chrome.

Desktop-width presentation MAY keep the existing multi-column count strip.

Metric focus navigation MUST remain available after the mobile reflow: activating a count MUST still apply the existing shared focus-filter behavior and navigate or focus within Week or Month (MUST NOT reopen or depend on a List view; MUST NOT require the Filters modal solely to apply focus).

Count labels and semantics MUST remain honest to US-083 / US-106 vocabulary:

- **Programada** (`pending`) MUST NOT be labeled or counted as Publicada en LinkedIn / LinkedIn API published
- Live recently / **Publicada en LinkedIn** recent counts MUST reflect LinkedIn API published evidence in the documented recent window and MUST NOT mean Publicada en blog or campaign `flow_a_complete`

This requirement MUST NOT change operational count derivation formulas, publish/queue/schedule pipeline semantics, Google allowlist semantics, operator JWT console→API auth, US-040D session vocabulary meanings, n8n→worker API-key auth (ADR-0001), or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. It MUST preserve US-100 compact account chrome (`AccountMenu`) and quiet enablement chip patterns, and MUST remain compatible with US-106 primary navigation (Drafts IA / Backlog first-class destinations).

#### Scenario: Narrow viewport avoids metric gauntlet before Week/Month

- **WHEN** an authenticated operator views the loaded operational console on a narrow viewport (~375px class width)
- **THEN** the seven operational counts are presented in a denser strip, collapsible summary, or equivalent compact form and do not force a long single-column vertical stack of tall count cards before Week/Month content

#### Scenario: Desktop strip may remain

- **WHEN** an authenticated operator views the loaded operational console on a desktop-width viewport
- **THEN** the console MAY keep the existing multi-column operational count strip

#### Scenario: Metric focus remains after mobile reflow

- **WHEN** the operator activates an operational count after the narrow-viewport reflow (including after expanding a collapsible metrics summary when that pattern is used)
- **THEN** the console applies the existing metric focus-filter behavior and stays on Week or Month without opening a List view

#### Scenario: Programada and Publicada en LinkedIn stay honest

- **WHEN** operational counts are shown after US-106 language reframing
- **THEN** Programada counts are not labeled as Publicada en LinkedIn, and recent Publicada en LinkedIn counts do not mean Publicada en blog or `flow_a_complete`
