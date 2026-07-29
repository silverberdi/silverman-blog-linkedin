## ADDED Requirements

### Requirement: Compact authenticated session chrome (US-100)

When the operator session state is `authenticated`, the supervision console MUST NOT keep a full-width educational session strip (long ADR-0001 / allowlist / pending-≠-LinkedIn-API-published lecture copy) as permanent primary chrome.

Authenticated identity MUST be reachable via compact account chrome (avatar, initials, or equivalent account menu) that includes clear session / sign-out.

Brief post-login success feedback MAY use the existing toast / short-lived notice path; it MUST dismiss without requiring the operator to hunt for a close control on a permanent banner.

Non-happy session states that require action (`anonymous`, `expired`, `forbidden`, `service_unavailable`) MUST remain unmistakable and operator-visible and MUST NOT look like a successful idle authenticated session.

ADR-0001 / “pending ≠ LinkedIn API published” (and related glossary-qualified honesty) MUST remain available on demand or in diagnostics and MUST NOT dominate the first viewport after login when the session is authenticated.

This requirement MUST NOT change Google allowlist semantics, operator JWT console→API auth, US-040D session vocabulary meanings, n8n→worker API-key auth (ADR-0001), or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. It MUST NOT implement US-101 header secondary-action menus or US-102 mobile operational-metrics reflow.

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
- **THEN** Google allowlist + operator JWT path, US-040D session vocabulary meanings, n8n API-key machine auth, and LinkedIn publication enablement semantics remain unchanged, and US-101 / US-102 products are not claimed delivered

## MODIFIED Requirements

### Requirement: Quiet app-bar context instead of green success banners

The primary scan path MUST NOT show persistent full-width green “everything is fine” success or enablement banners for happy-path status. LinkedIn publish-guard MAY remain visible as a compact chip or quiet status in the app bar.

When the session state is `authenticated`, session context MUST appear as compact account chrome (avatar, initials, or equivalent account menu per US-100) and MUST NOT appear as a permanent full-width educational session strip. When the session requires action (`anonymous`, `expired`, `forbidden`, `service_unavailable`), prominent session messaging remains required and MUST stay unmistakable.

Structural warn/error context that is not happy-path success (for example filter-hidden critical notices or calendar issue warnings) MAY remain as non-green banners where already required.

#### Scenario: Publish-guard is quiet, not full-width green

- **WHEN** LinkedIn publication enablement context is shown on the primary scan path
- **THEN** it appears as a compact chip or quiet status and not as a persistent full-width green success banner

#### Scenario: Happy-path green success banners absent

- **WHEN** the operator is scanning Week or Month without an active error condition after a successful prior action
- **THEN** the primary scan path does not retain a persistent full-width green success banner from that action

#### Scenario: Authenticated session context is compact (US-100)

- **WHEN** the session state is `authenticated` and the operator is on the primary scan path
- **THEN** session identity appears as compact account chrome and not as a permanent full-width educational session strip
