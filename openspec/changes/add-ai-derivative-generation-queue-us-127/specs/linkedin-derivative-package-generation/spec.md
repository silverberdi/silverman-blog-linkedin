## MODIFIED Requirements

### Requirement: LinkedIn package service entry point

The worker SHALL expose a package generation service entry point (for example `generate_linkedin_package(base_path, *, campaign_id=None, source_relative_path=None, variants=None, topic_theme=None, ...)`) that orchestrates campaign eligibility, lifecycle transitions, multi-variant generation, artifact persistence, derivative queue state, and campaign metadata updates for one Flow A campaign.

The entry point MUST return a structured `LinkedInPackageResult` (or equivalent dataclass) serializable to JSON for HTTP and n8n consumers.

The entry point MUST NOT move editorial source files between `ready`, `processed`, or `error` folders.

The entry point MUST NOT run `git commit` or `git push`.

The entry point MUST NOT create scheduling metadata (`schedule_at`, `publish_state`, schedule idempotency keys).

The entry point MUST NOT call LinkedIn API publish endpoints.

If provider generation fails after one or more variants were generated successfully, the service MUST preserve the successful variant artifacts and record derivative queue state that allows retry/resume of only missing or failed variants when identity metadata proves the partial package.

#### Scenario: Generate package by campaign_id

- **WHEN** `generate_linkedin_package` is called with `campaign_id` for a `flow_a` campaign in state `blog_published` with confirmed `source_public_url` and matching source file hash
- **THEN** the function generates all default canonical variants, writes artifact files, updates campaign metadata, transitions to `derivatives_generated`, and returns a structured result without relocating the source Markdown file

#### Scenario: Generate package by source_relative_path

- **WHEN** `generate_linkedin_package` is called with `source_relative_path` and campaign metadata exists for that path
- **THEN** the function resolves `campaign_id` from campaign metadata and proceeds with package generation

#### Scenario: No scheduling or LinkedIn API side effects

- **WHEN** this child change is applied and package generation succeeds
- **THEN** no `schedule_at` or `publish_state` fields are written and no LinkedIn API publish is attempted

#### Scenario: Partial package failure remains retryable

- **GIVEN** a package generation run has written one or more canonical variant artifacts
- **WHEN** DeepSeek or another approved generation provider fails before all required variants are generated
- **THEN** the generated artifacts are preserved with identity metadata
- **AND** the derivative queue records the missing or failed variants
- **AND** a retry/resume does not overwrite or duplicate the successful artifacts
