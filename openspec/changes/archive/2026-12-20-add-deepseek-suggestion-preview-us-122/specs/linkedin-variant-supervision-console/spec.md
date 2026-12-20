## ADDED Requirements

### Requirement: DeepSeek suggestion preview is bounded and non-mutating

The console SHALL provide an authenticated operator-triggered suggestion preview that uses only explicit alarm evidence and metric source states. The preview MUST NOT mutate content, schedules, provider state, or publication state.

#### Scenario: Operator requests a suggestion

- **GIVEN** an actionable alarm with evidence and a supported safe action
- **WHEN** the operator selects the DeepSeek suggestion action
- **THEN** the worker receives only the bounded evidence payload and the guarded prompt
- **AND** the console labels the result as a suggestion with provider/model/source metadata
- **AND** no content, schedule, provider, or publication state changes

#### Scenario: Operator applies a suggestion

- **GIVEN** a visible suggestion and its explicit confirmation control
- **WHEN** the operator confirms the existing safe action
- **THEN** the console invokes that safe action through its existing guardrails
- **AND** the action result is refreshed in Action Inbox and the destination work area

#### Scenario: DeepSeek cannot support the preview

- **GIVEN** missing configuration, unavailable provider, invalid evidence, or a rate limit
- **WHEN** the operator requests a suggestion
- **THEN** the UI shows a Spanish unavailable/manual fallback state
- **AND** no mutation is attempted

#### Scenario: Scheduled content is not performance evidence

- **GIVEN** the evidence includes scheduled or pending records without provider/manual measurement
- **WHEN** the prompt is built
- **THEN** those records are included only as planning context
- **AND** the output is prevented from claiming reach, impressions, engagement, follower growth, or effectiveness.
