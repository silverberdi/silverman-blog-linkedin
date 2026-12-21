# Spec Delta

## ADDED Requirements

### Requirement: Honest channel status in article administration

The article administration projection MUST report Blog as completed when campaign metadata contains authoritative blog publication evidence (`blog_publish.status` is `published` or an equivalent completed status), regardless of whether the overall campaign lifecycle has advanced to a later distribution state. It MUST NOT infer Blog completion from LinkedIn evidence alone.

#### Scenario: Published blog with intermediate campaign state

- **WHEN** a campaign has `blog_publish.status` equal to `published` but its lifecycle state is `derivatives_pending` or another intermediate state
- **THEN** the article administration projection reports Blog as `completed`

#### Scenario: LinkedIn evidence without blog evidence

- **WHEN** a campaign has a completed LinkedIn variant but no authoritative blog publication evidence
- **THEN** the projection does not report Blog as `completed`

#### Scenario: Existing fully completed campaign

- **WHEN** a campaign already has Blog and LinkedIn publication evidence
- **THEN** both channel statuses remain `completed` and no status is downgraded
