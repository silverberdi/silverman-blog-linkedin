# Spec Delta

## MODIFIED Requirements

### Requirement: Token provider and refresh

The worker SHALL resolve a valid access token and member URN before real LinkedIn API publication. If the access token is expired or within refresh skew, it MUST refresh using the stored refresh token, persist the refreshed record, and return `ok`. If the refresh token is missing, expired, revoked, or the token store cannot be resolved, it MUST return `action_required` with a stable error code and the publication operation MUST remain queued without calling LinkedIn. Operational diagnostics MUST expose the action-required condition without secrets.

#### Scenario: Production token store is correctly mounted
- **WHEN** the worker starts with `SILVERMAN_LINKEDIN_TOKEN_STORE_PATH` pointing to the mounted OAuth store
- **THEN** the OAuth status reports the store as configured and does not report a missing-store condition

#### Scenario: Valid token returned without refresh
- **WHEN** access token in store is not expired beyond skew
- **THEN** provider returns `ok` with access token and member URN

#### Scenario: Expired access token has a refresh token
- **WHEN** a due publication resolves an expired access token and the stored refresh token is valid
- **THEN** the worker refreshes and persists the token record before calling LinkedIn

#### Scenario: Expired token refreshed
- **WHEN** access token is expired or within skew and valid refresh token exists
- **THEN** provider refreshes, updates store, and returns `ok`

#### Scenario: Refresh token is absent in production
- **WHEN** a due publication resolves an expired access token without a refresh token
- **THEN** the worker reports `action_required` with reauthorization guidance, leaves the variant queued, and does not call LinkedIn

#### Scenario: Missing refresh token fails safe
- **WHEN** access token is expired and no refresh token is stored
- **THEN** provider returns `action_required` without calling LinkedIn publication API

#### Scenario: OAuth action is repaired
- **WHEN** an operator completes OAuth authorization and the status reports a valid access token, refresh token, member URN, and publication enablement
- **THEN** the next due-publication run may publish the queued variant once and persist its LinkedIn publication URN

## ADDED Requirements

### Requirement: Same-origin OAuth proxy

The production operator origin SHALL proxy `/linkedin/oauth/authorize`, `/linkedin/oauth/status`, and `/linkedin/oauth/callback` to the private worker while preserving the authenticated session and callback forwarding. The public UI MUST NOT fall back to its SPA for these paths.

#### Scenario: Authorize route reaches the worker
- **WHEN** an authenticated operator requests LinkedIn authorization from the production console
- **THEN** the request reaches the worker OAuth endpoint and returns an authorization URL or a safe configuration error

#### Scenario: OAuth callback reaches the worker
- **WHEN** LinkedIn redirects to the configured production callback
- **THEN** the callback is handled by the worker and the browser receives the worker's success or failure page without exposing secrets

### Requirement: OAuth operational preflight

Before a production recovery or controlled retry, the worker or its documented operational script MUST validate token-store path, token presence, refresh-token presence, member URN, expiry/action-required state, and publication enablement without printing secret values. A failed preflight MUST block retry and identify the corrective action.

#### Scenario: Preflight blocks missing refresh token
- **WHEN** the production preflight detects an absent refresh token
- **THEN** it reports reauthorization as the required action and does not retry publication

#### Scenario: Preflight passes after reauthorization
- **WHEN** the production preflight finds a valid token record and publication is enabled
- **THEN** it reports a safe success summary and allows an idempotent retry of queued due variants
