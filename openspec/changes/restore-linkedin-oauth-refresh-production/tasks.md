# Tasks

## 1. Worker and deployment safeguards

- [x] 1.1 Add a safe OAuth preflight/diagnostic assertion for the effective token-store path, refresh-token presence, member URN, expiry, and publication guard; verify unit tests cover missing refresh token and missing path without exposing secrets.
- [x] 1.2 Add deployment validation that the configured token-store path exists inside the worker container and is mounted from the protected OAuth directory; verify the deployment smoke command fails closed on mismatch.
- [x] 1.3 Preserve queued-state and idempotency behavior for action-required OAuth outcomes; verify publication-flow tests prove no LinkedIn API call occurs without resolved credentials.
- [x] 1.4 Proxy the LinkedIn OAuth routes through the same-origin operator UI nginx hop; verify the production console no longer serves the SPA for `/linkedin/oauth/authorize` and `/linkedin/oauth/callback`.

## 2. Production recovery

- [x] 2.1 Deploy the validated worker and run the safe OAuth status/preflight against production; verify it reports the exact corrective action without token values.
- [x] 2.2 Complete LinkedIn OAuth reauthorization when the refresh token is absent or invalid; verify the persisted record contains access token metadata, reports refresh-token presence/absence explicitly, expiry, and member URN with restrictive permissions.
- [x] 2.3 Recheck OAuth status and run the due-publication endpoint only for queued variants with no durable URN; verify each successful result records one URN and no duplicate external post.

## 3. Documentation and business validation

- [x] 3.1 Update deployment and runtime documentation with the effective mounted path, preflight, reauthorization, and recovery sequence; verify links and commands are accurate.
- [x] 3.2 Record the demonstrated production outcome in `docs/CURRENT-STATE.md` and `docs/product/progress-checklist.md`; verify only actually demonstrated criteria are marked complete.
- [x] 3.3 Run the focused OAuth/publication tests and the relevant frontend/API integration checks; verify all selected tests pass.

## Workflow follow-up

- Archive the change after implementation and operational verification.
