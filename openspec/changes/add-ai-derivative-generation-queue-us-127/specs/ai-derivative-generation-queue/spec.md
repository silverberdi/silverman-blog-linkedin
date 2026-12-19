## ADDED Requirements

### Requirement: AI derivative work is tracked as an operator-visible queue

The system SHALL track AI derivative-generation work as queue items associated with a Flow A article/campaign. Queue items MUST distinguish blog publication from derivative generation and MUST support at minimum LinkedIn package generation and X draft/image generation when those capabilities are enabled.

Queue items MUST include stable identity, article/campaign reference, task type, channel, state, attempt summary, latest sanitized reason, provider where applicable, idempotency/correlation key, and references to completed or missing derivative units.

#### Scenario: Blog is live while derivatives are incomplete

- **GIVEN** a Flow A article has been published to the live blog
- **AND** social derivative generation fails afterward
- **WHEN** the operator opens Authority Manager
- **THEN** the article is shown as blog-published
- **AND** derivative-generation work is shown as pending, retryable, failed, or configuration-blocked
- **AND** the article is not presented as an unpublished blog failure

### Requirement: Queue states and failure reasons are explicit and Spanish-friendly

The derivative queue SHALL expose operator-readable states equivalent to pending, in process, retryable, failed, completed, cancelled, and requires configuration. Provider failures MUST be classified with stable reason codes and Spanish-first operator copy.

DeepSeek failures MUST distinguish timeout, empty response, unavailable provider, rate limit, invalid request, authentication/configuration failure, insufficient balance, and unknown failure. Raw provider codes MAY appear in diagnostics, but primary UI copy MUST explain what happened, why it matters, and what to do next.

#### Scenario: DeepSeek returns empty content

- **WHEN** DeepSeek responds without usable content for a derivative generation task
- **THEN** the queue records a retryable `deepseek_empty_response` or equivalent stable reason
- **AND** the dashboard/detail UI explains that the provider responded but did not return usable text
- **AND** the failure is not mislabeled as a timeout unless a timeout actually occurred

### Requirement: Recoverable derivative failures use bounded retry

Recoverable derivative failures SHALL be eligible for bounded retry with backoff and jitter. Recoverable failures include DeepSeek empty response, timeout, unavailable provider, and rate limit, plus equivalent transient failures from approved derivative providers.

Non-recoverable failures such as invalid/missing provider configuration, insufficient balance, invalid request/content, missing public URL, or unsupported channel configuration MUST fail closed until the operator fixes the underlying issue.

Retry eligibility, attempt count, maximum attempts, latest attempt, and next retry timing MUST be visible through the worker API and console.

#### Scenario: Retryable failure is retried safely

- **GIVEN** a derivative queue item failed with a recoverable DeepSeek reason
- **WHEN** the operator chooses retry now or the backend retry window becomes eligible
- **THEN** the system attempts the failed derivative work again within the bounded retry limit
- **AND** records the new attempt
- **AND** does not republish the blog or duplicate completed derivative artifacts

#### Scenario: Non-recoverable failure blocks retry

- **GIVEN** a derivative queue item failed because provider credentials are missing or invalid
- **WHEN** the operator opens the queue item
- **THEN** retry is disabled or blocked with a clear configuration next step
- **AND** no provider call is made until configuration is corrected

### Requirement: Partial derivative success is preserved and resumable

The system SHALL preserve successful derivative units when another unit in the same generation workflow fails. Retry/resume MUST reuse completed artifacts where metadata proves identity and MUST attempt only missing or failed derivative units when possible.

Retry/resume MUST NOT duplicate generated files, LinkedIn variants, X drafts, X images, schedules, Buffer sends, LinkedIn publishes, blog commits, or campaign metadata records.

#### Scenario: LinkedIn variants partially generated

- **GIVEN** two LinkedIn variants were generated successfully
- **AND** DeepSeek failed while generating a later variant
- **WHEN** the operator retries the derivative queue item
- **THEN** the two successful variant artifacts are preserved
- **AND** only the missing/failed variants are generated
- **AND** the package completes only after all required variants are present and validated

### Requirement: Authority Manager manages derivative queue items

Authority Manager SHALL expose derivative queue status in Inicio/dashboard and Article detail, and SHALL provide a management workflow for eligible queue items. The workflow MUST support inspect, retry, resume, cancel, acknowledge, or route to provider configuration/health according to backend eligibility.

Dashboard queue actions MUST route to the exact affected queue item or contextual article detail. They MUST NOT route to blank pages, duplicate screens, or generic destinations without next steps.

#### Scenario: Dashboard opens exact queue item

- **GIVEN** the dashboard shows a failed or retryable derivative queue item
- **WHEN** the operator chooses the primary action
- **THEN** Authority Manager opens the queue item detail or drawer with the affected article, channel, reason, attempts, and eligible actions already in context

### Requirement: Queue operation preserves existing orchestration and evidence boundaries

The derivative queue SHALL be owned by the worker/editorial metadata layer and exposed through documented HTTP APIs. n8n MAY trigger or observe queue work only through those APIs. n8n MUST NOT use Execute Command and MUST NOT become the durable queue state store.

Queue data is operational evidence only. It MUST NOT be treated as follower growth, engagement, reach, clicks, or effectiveness metrics.

#### Scenario: n8n observes queue through HTTP

- **WHEN** Flow A orchestration needs to continue derivative work
- **THEN** n8n calls documented worker HTTP endpoints
- **AND** queue state remains in the worker/editorial metadata layer
- **AND** no n8n Execute Command path is introduced
