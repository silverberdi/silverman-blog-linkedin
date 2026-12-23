# Spec Delta

## MODIFIED Requirements

### Requirement: Package and variant preview metadata

Successful package generation MUST persist `linkedin_package.article_preview` and matching preview summary fields on every generated variant. The metadata contains status, public image/path when resolved, public URL, article title/description when available, and stable error code when applicable; it never contains image bytes, OAuth tokens, or variant body text. HTTP responses expose the same metadata. A package intended for scheduling must be repaired or rejected unless status is `available`.

#### Scenario: Package records article_preview on success

- **WHEN** package generation completes with `status` `completed` and a valid public image
- **THEN** campaign `linkedin_package.article_preview` and HTTP response `article_preview` are populated with `status` `available`
- **AND** every generated variant carries the same image reference

#### Scenario: Incomplete preview cannot enter a scheduled distribution

- **WHEN** package generation has a missing, invalid, or unreadable preview image
- **THEN** the package may report the preview warning for repair
- **AND** `schedule_linkedin_distribution` refuses to create or update distribution schedule metadata until preview status is `available`

#### Scenario: Incomplete preview warns but completes

- **WHEN** preview status is `missing` and variant artifacts are generated successfully
- **THEN** package generation reports `completed` with the stable preview warning
- **AND** variant `publish_state` is not written

### Requirement: Metadata safety and orchestration boundaries

This change MUST NOT activate n8n workflows, cron jobs, or automatic LinkedIn publication. Package-generation preview recovery MAY invoke only the existing configured image provider and local/public-blog artifact paths; it MUST NOT call LinkedIn APIs. Scheduling remains an authenticated HTTP worker operation.

#### Scenario: Recovery has no LinkedIn side effect

- **WHEN** preview recovery runs during package generation or repair
- **THEN** no LinkedIn image upload or post creation request is made

#### Scenario: No package-generation publish side effects

- **WHEN** package generation resolves article preview metadata
- **THEN** no LinkedIn image upload or post creation request is made

#### Scenario: No n8n or cron activation

- **WHEN** the change is deployed
- **THEN** existing workflow activation state and cron configuration remain unchanged

## ADDED Requirements

### Requirement: Automatic preview image recovery before scheduling

When a Flow A package has no usable public preview image and the article is eligible for LinkedIn scheduling, the worker MUST invoke the existing configured blog image-generation path before scheduling. Recovery MUST be idempotent and MUST reuse an existing valid image instead of generating a duplicate.

#### Scenario: Missing image is generated before scheduling

- **WHEN** an eligible package has valid article content but no readable canonical preview image
- **THEN** the worker generates or reuses the article image through the configured image provider
- **AND** persists the canonical image artifact and preview metadata
- **AND** continues to schedule only after status becomes `available`

#### Scenario: Image generation failure blocks scheduling

- **WHEN** the image provider cannot generate or persist a usable image
- **THEN** scheduling returns an actionable image-generation error
- **AND** no LinkedIn distribution schedule is created or advanced

### Requirement: Repair of pending packages

The worker MUST provide an authenticated, idempotent repair operation for pending or queued LinkedIn variants whose package lacks usable preview metadata. Repair MUST not mutate variants already published or cancelled.

#### Scenario: Pending variants are repaired without republishing

- **WHEN** an operator repairs a campaign with pending variants and an existing article image is available or can be generated
- **THEN** the package and pending variants receive `article_preview_status=available` and the public image reference
- **AND** their existing schedule times and publication evidence remain unchanged

#### Scenario: Published variants are immutable during repair

- **WHEN** repair runs for a campaign containing published variants
- **THEN** published variant content, state, URN, and publication evidence are unchanged

