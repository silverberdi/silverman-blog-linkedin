## ADDED Requirements

### Requirement: Primary vs secondary header affordances (US-101)

The supervision console header MUST keep primary operator affordances immediately visible on the primary scan path: Week/Month view switching, Filters, Refresh, and dry-run vs commit (or an equally clear primary safety control).

Secondary actions (at minimum Gap settings, Content backlog, and Flow B drafts) MUST be reached from an overflow / More / Tools menu (or equivalent) and MUST NOT appear as a permanent peer row of full-width buttons competing with primary controls on mobile.

Long LinkedIn enablement / publish-guard prose MUST be quiet or on-demand (compact chip, menu detail, or tooltip) and MUST NOT permanently occupy a large header chunk after login.

The UAT/prod pairing env badge MUST remain visible without requiring a permanent educational authenticated session banner (US-100 compact account chrome remains the authenticated identity surface).

Gap settings, Content backlog, and Flow B drafts modal capabilities MUST remain reachable from the overflow path. This requirement MUST NOT change Google allowlist semantics, operator JWT console→API auth, US-040D session vocabulary meanings, n8n→worker API-key auth (ADR-0001), or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. It MUST NOT restore a permanent educational authenticated session strip, and MUST NOT implement US-102 mobile operational-metrics reflow.

#### Scenario: Primary affordances stay immediately visible

- **WHEN** the operator views the authenticated console header
- **THEN** Week/Month, Filters, Refresh, and dry-run vs commit (or an equally clear primary safety control) remain immediately visible without opening an overflow menu

#### Scenario: Secondary actions live behind overflow menu

- **WHEN** the operator needs Gap settings, Content backlog, or Flow B drafts
- **THEN** those actions are reached from an overflow / More / Tools menu (or equivalent) and are not presented as a permanent peer row of full-width header buttons on mobile

#### Scenario: Secondary modals remain reachable

- **WHEN** the operator chooses Gap settings, Content backlog, or Flow B drafts from the overflow path
- **THEN** the corresponding modal still opens with existing capability preserved

#### Scenario: Enablement prose is quiet or on-demand

- **WHEN** LinkedIn publication enablement / publish-guard context is shown after login
- **THEN** long enablement prose does not permanently occupy a large header chunk and is quiet or on-demand (compact chip, menu detail, or tooltip)

#### Scenario: Env badge remains without educational session banner

- **WHEN** environment pairing succeeds and the session is authenticated
- **THEN** the UAT/prod env badge remains visible and the UI does not require a permanent educational authenticated session strip to show pairing

#### Scenario: US-101 preserves auth, enablement, and US-100 chrome

- **WHEN** US-101 header menu collapse is implemented
- **THEN** Google allowlist + operator JWT path, US-040D session vocabulary meanings, n8n API-key machine auth, and LinkedIn publication enablement semantics remain unchanged, US-100 compact account chrome remains (no restored educational session strip), and US-102 mobile metrics reflow is not claimed delivered

## MODIFIED Requirements

### Requirement: Quiet app-bar context instead of green success banners

The primary scan path MUST NOT show persistent full-width green “everything is fine” success or enablement banners for happy-path status. LinkedIn publish-guard MAY remain visible as a compact chip or quiet status in the app bar, but long enablement / publish-guard prose MUST NOT permanently occupy a large header chunk after login (US-101 — chip, menu detail, or tooltip is acceptable).

When the session state is `authenticated`, session context MUST appear as compact account chrome (avatar, initials, or equivalent account menu per US-100) and MUST NOT appear as a permanent full-width educational session strip. When the session requires action (`anonymous`, `expired`, `forbidden`, `service_unavailable`), prominent session messaging remains required and MUST stay unmistakable.

Structural warn/error context that is not happy-path success (for example filter-hidden critical notices or calendar issue warnings) MAY remain as non-green banners where already required.

#### Scenario: Publish-guard is quiet, not full-width green

- **WHEN** LinkedIn publication enablement context is shown on the primary scan path
- **THEN** it appears as a compact chip or quiet status and not as a persistent full-width green success banner

#### Scenario: Long enablement prose does not dominate header (US-101)

- **WHEN** LinkedIn publication enablement / publish-guard context is shown after login
- **THEN** long enablement prose does not permanently occupy a large header chunk (quiet chip, menu detail, or tooltip is acceptable)

#### Scenario: Happy-path green success banners absent

- **WHEN** the operator is scanning Week or Month without an active error condition after a successful prior action
- **THEN** the primary scan path does not retain a persistent full-width green success banner from that action

#### Scenario: Authenticated session context is compact (US-100)

- **WHEN** the session state is `authenticated` and the operator is on the primary scan path
- **THEN** session identity appears as compact account chrome and not as a permanent full-width educational session strip

### Requirement: Compact authenticated session chrome (US-100)

When the operator session state is `authenticated`, the supervision console MUST NOT keep a full-width educational session strip (long ADR-0001 / allowlist / pending-≠-LinkedIn-API-published lecture copy) as permanent primary chrome.

Authenticated identity MUST be reachable via compact account chrome (avatar, initials, or equivalent account menu) that includes clear session / sign-out.

Brief post-login success feedback MAY use the existing toast / short-lived notice path; it MUST dismiss without requiring the operator to hunt for a close control on a permanent banner.

Non-happy session states that require action (`anonymous`, `expired`, `forbidden`, `service_unavailable`) MUST remain unmistakable and operator-visible and MUST NOT look like a successful idle authenticated session.

ADR-0001 / “pending ≠ LinkedIn API published” (and related glossary-qualified honesty) MUST remain available on demand or in diagnostics and MUST NOT dominate the first viewport after login when the session is authenticated.

This requirement MUST NOT change Google allowlist semantics, operator JWT console→API auth, US-040D session vocabulary meanings, n8n→worker API-key auth (ADR-0001), or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. It MUST NOT implement US-102 mobile operational-metrics reflow. Header secondary-action menus are owned by US-101 and MUST NOT restore a permanent educational authenticated session strip when that work lands.

#### Scenario: Authenticated session has no permanent educational strip

- **WHEN** the session state is `authenticated`
- **THEN** the primary chrome does not show a full-width permanent educational session strip with long ADR/disclaimer lecture copy

#### Scenario: Compact account control exposes clear session

- **WHEN** the session state is `authenticated`
- **THEN** the operator can open compact account chrome (avatar, initials, or equivalent menu) and clear the session / sign out from that control

#### Scenario: Post-login success is transient

- **WHEN** the operator newly enters an authenticated session and brief success feedback is shown
- **THEN** that feedback uses toast or an equivalently short-lived notice that auto-dismisses or is dismissible without living as a permanent full-width banner

#### Scenario: Action-required session states stay unmistakable

- **WHEN** the session state is `anonymous`, `expired`, `forbidden`, or `service_unavailable`
- **THEN** the UI presents unmistakable operator-visible session messaging distinct from a successful idle authenticated session (including Sign in affordance when re-auth is required)

#### Scenario: Honesty copy available without dominating authenticated viewport

- **WHEN** the session state is `authenticated`
- **THEN** ADR-0001 / pending-≠-LinkedIn-API-published honesty remains reachable on demand or in diagnostics and does not permanently dominate the first viewport

#### Scenario: US-100 preserves auth and enablement baselines

- **WHEN** US-100 compact session chrome is implemented
- **THEN** Google allowlist + operator JWT path, US-040D session vocabulary meanings, n8n API-key machine auth, and LinkedIn publication enablement semantics remain unchanged, and US-102 product is not claimed delivered by US-100 alone
