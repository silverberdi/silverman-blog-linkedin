## ADDED Requirements

### Requirement: X channel records are separate from LinkedIn variants

The system SHALL model X/Twitter publication as a first-class channel associated with Flow A articles/campaigns, but separate from LinkedIn variant metadata. X records MUST have their own identifiers, draft text, generated image reference, Silverman-owned schedule, state, Buffer/provider evidence, X post URL/evidence when available, retry/recovery history, and audit metadata.

X state MUST be represented with operator-readable states equivalent to: draft, scheduled, queued, published, failed, cancelled, and blocked. A separate pending-approval state MUST NOT be required for normal Flow A-derived X publication. X state MUST NOT be inferred from LinkedIn `publish_state`, LinkedIn `variant_id`, LinkedIn audience sequence, LinkedIn OAuth state, or LinkedIn publication evidence.

#### Scenario: Article can have LinkedIn and X distribution independently

- **GIVEN** a Flow A article with LinkedIn publications
- **WHEN** X distribution is generated for the same article
- **THEN** X records are associated to the article/campaign
- **AND** LinkedIn variant IDs and LinkedIn publication evidence are unchanged
- **AND** the article can show different LinkedIn and X states at the same time

### Requirement: X draft generation is previewable, idempotent, and X-specific

The worker SHALL generate 4 X-ready draft posts by default from a Flow A article using the article title, article context, canonical public URL, and approved X strategy. Generated drafts MUST respect X length limits after URL handling, include the public article URL exactly once unless a no-link strategy is explicitly selected, and avoid LinkedIn-specific wording unless the X strategy explicitly permits shared text.

Draft generation MUST support preview/dry-run without mutation. Real generation MUST be idempotent for the same article, strategy, and generation version.

Generated X drafts MAY be reviewed or edited by the operator, but the normal Flow A-derived X path MUST be able to schedule and publish according to strategy without an additional approval action.

Generated X drafts MUST be written in English for the public Silverman audience. The generation prompt MUST require concrete architecture judgment, trade-offs, failure modes, or delivery consequences grounded in the source article. Before a real draft is persisted or scheduled, the worker MUST reject output that contains detectable Spanish or mixed-language markers, generic engagement bait, repeated boilerplate, duplicate posts, or no substantive claim. A rejected set MUST remain unpublished and return an operator-readable validation error.

Each X post SHOULD receive one generated image using the existing Silverman image-generation workflow/provider family. Images for the 4 posts of the same article SHOULD be distinct records and MUST NOT all reuse the same generated image when the provider succeeds. US-117 MUST NOT search for, scrape, download, or select existing stock images.

If the image provider times out or is unavailable after the blog article is already published, the system MAY schedule the X posts with the article's public blog image as an explicit operational fallback so the X distribution remains visible and recoverable. The fallback MUST be marked in metadata with a warning equivalent to `x_image_fallback_blog_image`, MUST preserve the original image error code on each affected X post, and MUST NOT be presented as four successfully generated unique images.

#### Scenario: Preview does not mutate

- **WHEN** the operator previews X draft generation for an article
- **THEN** the response contains 4 proposed X drafts, image-generation plan/status, and validation status
- **AND** no X records, schedules, blog files, LinkedIn metadata, calendar metadata, or recovery state are written
- **AND** Buffer and X are not called

#### Scenario: Image timeout uses visible blog-image fallback

- **GIVEN** a Flow A article is already published with a public blog image
- **AND** X draft generation is requested for real scheduling
- **AND** the configured image provider times out or is unavailable
- **WHEN** the system creates the X distribution
- **THEN** it schedules the 4 X posts in Silverman instead of dropping the X distribution
- **AND** each affected X post references the public blog image URL
- **AND** each affected X post records the provider image error code
- **AND** the distribution records a warning equivalent to `x_image_fallback_blog_image`
- **AND** the console can show the X work as scheduled/recoverable rather than absent

#### Scenario: Real generation avoids duplicate X drafts

- **GIVEN** X drafts already exist for an article and strategy version
- **WHEN** the same real generation request is retried
- **THEN** the system returns the existing draft set or a stable duplicate/collision response
- **AND** it does not create duplicate X scheduled items or duplicate generated-image records

### Requirement: X scheduling and publication use X-specific guards

The worker SHALL schedule X posts using an X-specific strategy with quantity 4, preferred windows, minimum spacing, maximum posts per local day, mandatory blog URL policy, unique-image-per-post policy, and thread/independent mode. X scheduling MUST NOT silently reuse LinkedIn audience sequence or cadence constants as X truth.

Real X publication v1 MUST use Buffer's API as the publication provider and MUST be guarded by dedicated Buffer credentials, Buffer X channel/account configuration, and a dedicated X/Buffer publication enablement flag. The browser MUST NOT own scheduled execution and MUST NOT publish by scraping or browser automation.

Silverman MUST remain the source of truth for future X schedule. Buffer receives only the post that is due now as immediate publish work. The system MUST NOT depend on Buffer's scheduled queue as the long-term schedule store.

Successful X publication MUST store immutable external evidence, including the Buffer post/provider ID, Buffer status, X post/tweet URL or ID when returned or later resolvable, publication timestamp, Buffer channel/account context when available, and request correlation. A publish attempt without required Buffer/provider evidence MUST NOT be marked as published.

#### Scenario: X publish disabled blocks publish without touching LinkedIn

- **GIVEN** X/Buffer publication enablement is disabled
- **WHEN** an X post becomes due or the operator attempts X publish-now
- **THEN** the X item is blocked with a clear X-specific reason
- **AND** no Buffer publish call is made
- **AND** blog and LinkedIn state are unchanged

#### Scenario: Successful X publish stores evidence

- **GIVEN** a generated or scheduled X item is eligible and Buffer credentials/channel configuration are valid
- **WHEN** the due-publish path sends it to Buffer as immediate publish work
- **THEN** the item becomes published on X
- **AND** Buffer/provider evidence is stored
- **AND** the operation is idempotent on retry

### Requirement: X recovery preserves evidence and prevents duplicates

Failed or uncertain X publication attempts SHALL have a recovery path that preserves previous attempt evidence, classifies the failure, prevents duplicate publication after uncertain outcomes, and allows safe retry/cancel where eligible.

Cancelled X posts MUST NOT be published by future due runs. Recovering or cancelling one X item MUST NOT delete the blog post, LinkedIn publications, article metadata, or unrelated X posts.

#### Scenario: Failed X item can be recovered without duplicate loss

- **GIVEN** an X item failed after an API error
- **WHEN** the operator opens recovery
- **THEN** the system shows failure evidence, retry eligibility, and the next safe action
- **AND** a real retry preserves previous attempt history
- **AND** the item is not duplicated if the retry succeeds

### Requirement: X visibility is operationally clear in Authority Manager

Authority Manager SHALL show X distribution in Article detail, Calendar, Action Inbox, and Health/System areas using X channel badges and Spanish operator copy. X details MUST show draft text, public URL, local schedule, state, external evidence when available, and eligible actions.

X Health SHALL distinguish Buffer API credentials, Buffer X channel connectivity when available, X/Buffer publish guard, Buffer/provider rate-limit/permission problems, last successful X publish, and affected blocked/failed X posts. It MUST NOT describe X problems as LinkedIn/OAuth/campaign expiration problems.

Secrets MUST NOT render in UI, tests, docs, logs, or error banners.

#### Scenario: Calendar distinguishes X from LinkedIn

- **GIVEN** an article has LinkedIn and X scheduled items
- **WHEN** the operator views Month or Week calendar
- **THEN** X items have distinct X channel labels/badges
- **AND** opening an X item shows X-specific actions and evidence
- **AND** LinkedIn actions are not shown as if they applied to X

#### Scenario: X Health names X blockers

- **GIVEN** Buffer credentials are missing, expired, insufficient, rate-limited, or the X channel is disconnected
- **WHEN** the operator opens Health/System
- **THEN** the console shows an X-specific blocked state and next step
- **AND** it does not expose secrets or raw credential values
