# Spec Delta

## MODIFIED Requirements

### Requirement: Honest channel status display

The console MUST distinguish a generated-but-unpublished LinkedIn package from actual publication. It MUST display LinkedIn as pending when zero variants are published, as in progress when at least one but fewer than all variants are published, and as completed only when all variants are published. The in-progress state MUST include a compact sent/total badge.

#### Scenario: Package ready but no variants published

- **WHEN** a campaign has a generated LinkedIn package and zero published variants
- **THEN** LinkedIn remains white/pending and the UI may indicate package readiness separately

#### Scenario: Partial LinkedIn publication

- **WHEN** one or more but fewer than all LinkedIn variants are published
- **THEN** the channel uses the in-progress color and shows the published/total badge

#### Scenario: All LinkedIn publications confirmed

- **WHEN** every LinkedIn variant has `publish_state` `published` or `completed`
- **THEN** the channel is green and is labeled completed

#### Scenario: Package readiness is not publication evidence

- **WHEN** `linkedin_package_ready` is true but no variant is published
- **THEN** the console MUST NOT render LinkedIn as completed or green
