## ADDED Requirements

### Requirement: Console effectiveness metrics are evidence-backed

Authority Manager SHALL display follower growth, interactions, engagement, traffic, and effectiveness metrics only when backed by provider evidence, configured analytics evidence, or explicit manual/operator evidence aligned with the documented business/content metrics model. Scheduled or pending publication records MUST NOT be treated as performance evidence.

#### Scenario: Scheduled items do not create performance metrics

- **GIVEN** an article has scheduled LinkedIn or X posts but no live engagement evidence
- **WHEN** the dashboard renders effectiveness metrics
- **THEN** the UI may show scheduled/channel coverage
- **BUT** it MUST NOT count those scheduled items as reach, impressions, follower growth, interactions, engagement, or effectiveness

#### Scenario: Missing metric permissions are explicit

- **GIVEN** the configured LinkedIn, X/Buffer, or blog analytics source cannot provide a metric because of missing permissions, unavailable API access, or absent configuration
- **WHEN** the metric card renders
- **THEN** the UI shows an explicit source state such as no configurado, sin permiso, no disponible por API, pendiente de carga manual, or sin evidencia
- **AND** it offers a setup/import/manual-capture action when supported
- **AND** it does not silently render zero

#### Scenario: DeepSeek does not infer unevidenced performance

- **GIVEN** the operator asks DeepSeek for effectiveness suggestions
- **WHEN** the prompt is built
- **THEN** it includes only explicit metric evidence and source states
- **AND** DeepSeek output cannot claim performance, trends, or follower growth from schedule data alone
- **AND** any suggested planning action remains operator-approved before mutation
