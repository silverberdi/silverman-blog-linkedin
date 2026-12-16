## ADDED Requirements

### Requirement: Authority Manager exposes X as a separate channel

Authority Manager SHALL expose Buffer-backed X/Twitter publication work as a separate channel beside Blog and LinkedIn in article, calendar, action inbox, and health surfaces. The console MUST use X-specific channel badges, Buffer-aware health/action labels, generated-image previews, state labels, actions, and diagnostics. It MUST NOT present X posts as LinkedIn variants or reuse LinkedIn-only actions for X items.

#### Scenario: Article detail shows X distribution separately

- **GIVEN** an article has generated X distribution records
- **WHEN** the operator opens Article detail
- **THEN** the UI shows Blog, LinkedIn, and X distribution status as separate channel sections
- **AND** X items expose X-specific draft/image/schedule/Buffer-publish/recovery actions
- **AND** LinkedIn status and actions remain unchanged

#### Scenario: Operator copy remains Spanish-first

- **WHEN** X channel states, failures, or health blockers are shown
- **THEN** primary copy is Spanish operator language
- **AND** English API fields appear only in diagnostics or immutable external evidence
