## MODIFIED Requirements

### Requirement: Inicio provides an operational control-center dashboard

Authority Manager Inicio SHALL act as the operator's first control-center surface. It MUST summarize operational health, upcoming publications, channel coverage, actionable risks, and evidence-backed metric readiness without requiring SSH, raw JSON, or backend terminology as the primary experience.

Inicio MUST also surface AI derivative-generation queue state when derivative work is pending, retryable, failed, or configuration-blocked. Queue visibility MUST include affected article, impacted channel/task, retry/configuration status, oldest relevant age, and a functional primary action that opens the exact queue item or article context.

Queue status on Inicio MUST NOT be counted as engagement, follower growth, reach, click, or effectiveness evidence.

#### Scenario: Derivative queue risk appears on Inicio

- **GIVEN** a blog article is live
- **AND** LinkedIn or X derivative generation is pending, retryable, failed, or configuration-blocked
- **WHEN** the operator opens Inicio
- **THEN** the dashboard shows the derivative queue condition as operational work
- **AND** the primary action opens a functional queue/article detail workflow
- **AND** the dashboard does not imply the blog publication failed
