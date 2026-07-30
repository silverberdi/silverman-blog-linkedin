## ADDED Requirements

### Requirement: Responsive operational metrics for mobile (US-102)

On a narrow viewport, the supervision console’s seven operational count cards MUST NOT force a long vertical gauntlet before Week/Month content. The console MUST reflow those counts via a denser strip, a collapsible metrics summary, or an equivalent compact presentation so calendar supervision remains reachable near the top of the primary scan path after header chrome.

Desktop-width presentation MAY keep the existing multi-column count strip.

Metric focus navigation MUST remain available after the mobile reflow: activating a count MUST still apply the existing shared focus-filter behavior and navigate or focus within Week or Month (MUST NOT reopen or depend on a List view; MUST NOT require the Filters modal solely to apply focus).

Count labels and semantics MUST remain honest to US-083 / glossary vocabulary:

- Scheduled (pending) MUST NOT be labeled or counted as Live on LinkedIn / LinkedIn API published
- Live recently MUST reflect LinkedIn API published evidence in the documented recent window and MUST NOT mean blog Published on blog or campaign `flow_a_complete`

This requirement MUST NOT change operational count derivation formulas, publish/queue/schedule pipeline semantics, Google allowlist semantics, operator JWT console→API auth, US-040D session vocabulary meanings, n8n→worker API-key auth (ADR-0001), or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED`. It MUST preserve US-100 compact account chrome (`AccountMenu`) and US-101 Tools overflow + quiet enablement chip, and MUST NOT redesign those surfaces.

#### Scenario: Narrow viewport avoids metric gauntlet before Week/Month

- **WHEN** an authenticated operator views the loaded operational console on a narrow viewport (~375px class width)
- **THEN** the seven operational counts are presented in a denser strip, collapsible summary, or equivalent compact form and do not force a long single-column vertical stack of tall count cards before Week/Month content

#### Scenario: Desktop strip may remain

- **WHEN** an authenticated operator views the loaded operational console on a desktop-width viewport
- **THEN** the console MAY keep the existing multi-column operational count strip

#### Scenario: Metric focus remains after mobile reflow

- **WHEN** the operator activates an operational count after the narrow-viewport reflow (including after expanding a collapsible metrics summary when that pattern is used)
- **THEN** the console applies the existing metric focus-filter behavior and stays on Week or Month without opening a List view

#### Scenario: Scheduled and Live recently stay honest

- **WHEN** operational counts are shown after the mobile reflow
- **THEN** the pending count remains labeled Scheduled (not Live on LinkedIn) and the recently-published count remains labeled Live recently (not blog Published on blog)

#### Scenario: US-102 preserves US-100/US-101 chrome and baselines

- **WHEN** US-102 mobile metrics reflow is implemented
- **THEN** US-100 `AccountMenu` remains for authenticated sessions, US-101 Tools overflow + quiet enablement chip remain, and Google allowlist + operator JWT path, US-040D session vocabulary meanings, n8n API-key machine auth, LinkedIn publication enablement semantics, and operational count meanings remain unchanged
