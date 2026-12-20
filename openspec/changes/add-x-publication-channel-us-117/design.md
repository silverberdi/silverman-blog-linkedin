# Design: X Publication Channel (US-117)

## Decision 1: X Is a Separate Channel

X posts are associated with a Flow A article/campaign, but they are not LinkedIn variants. They need their own IDs, states, schedules, evidence, retry history, and health. This avoids reusing LinkedIn `variant_id`, audience sequence, OAuth state, or publication evidence in a misleading way.

## Decision 2: Server-Owned Publication

Authority Manager may trigger preview, schedule, cancel, recover, and publish-now requests, but due execution and real publish run through worker/server endpoints. The browser never owns a publication timer and never publishes by scraping or automating a session.

## Decision 3: Buffer Is the v1 Publication Provider

Real publish v1 uses Buffer's API as the X publication provider and stores Buffer/provider evidence. Silverman stores the long-term schedule and sends a post to Buffer only when it is due for immediate publication. If Buffer credentials, channel connectivity, provider permissions, rate limits, media attachment, or provider responses are insufficient, the item becomes blocked/failed/uncertain according to X-specific recovery rules. Manual copy/paste may be a diagnostic fallback, not the primary product path.

## Decision 4: X Does Not Gate Flow A v1

For US-117, X failure or missing credentials does not block blog publication or LinkedIn scheduling/publishing. The article can be complete for blog/LinkedIn while X remains blocked or pending.

## Decision 5: No Extra X Approval Gate

X follows the same operational posture as scheduled LinkedIn derivatives: once the upstream article is ready/published and X generation/scheduling succeeds, no additional mandatory approval is required before normal due publication. The operator may still review, edit, reschedule, cancel, recover, or publish now where eligible.

## Decision 6: Generated Images, Not Stock Selection

Each blog-derived X post gets its own generated image using the same configured Silverman image-generation workflow/provider family already used for blog/social images. "Stock-like" means illustration style/utility, not searching for existing stock images. US-117 does not introduce web image search, scraping, external stock libraries, or manual image upload.

When the image provider times out after the blog article is already live, the safer operational behavior is not to make X disappear. US-117 therefore allows a marked fallback to the article's public blog image so X posts can be scheduled, inspected, rescheduled, cancelled, or later repaired. The fallback is explicitly recorded as `x_image_fallback_blog_image` and does not satisfy the ideal "four unique generated images" quality target; US-127 owns queue/retry visibility for completing or regenerating failed derivative assets without reprocessing the blog blindly.

## Decision 7: Blog-derived X Only

US-117 closes article-derived X publication. Independent X micro-posts are intentionally deferred until after the Buffer-backed publication path is working and can be evaluated separately.

## Decision 8: Console Integration Without UX Regression

X is visible where operators already work: Article detail, Calendar, Action Inbox, and Health/System. The UI must use Spanish operator language, compact status badges, and progressive diagnostics consistent with BL-038.

## Implementation Notes

Implemented worker endpoints:

- `POST /generate-x-distribution`: preview/real generation of 4 X posts and 4 generated images.
- `POST /publish-x-due-posts`: cron/due path and targeted publish-now path. Silverman remains the schedule source of truth; Buffer receives `shareNow` for publish-now and `customScheduled` only for the due item being handed off.
- `POST /reschedule-x-post`: operator schedule change for one X post; does not call Buffer.
- `POST /cancel-x-post`: cancels one not-yet-published X post; future due runs must not publish it.
- `GET /x/health`: secret-safe Buffer/X readiness.

Implemented runtime variables:

- `SILVERMAN_X_PUBLICATION_ENABLED`: fail-closed publication guard, default off.
- `SILVERMAN_X_PROVIDER`: defaults to `buffer`; other providers are rejected in US-117.
- `SILVERMAN_BUFFER_API_KEY`: Buffer bearer token; never rendered.
- `SILVERMAN_BUFFER_X_CHANNEL_ID`: Buffer channel/account ID for X.
- `SILVERMAN_BUFFER_API_URL`: optional override, defaults to `https://api.buffer.com`.
- `SILVERMAN_GITHUB_PAGES_REPO_PATH` and `SILVERMAN_SITE_URL`: required for public X image URL handoff.
