# Design

## Context

See `proposal.md`. The worker already contains an OAuth token provider and refresh-before-publish logic. Production currently has publication enabled but lacks a usable stored refresh token, so the provider correctly fails closed and leaves variants queued. The deployment mounts OAuth secrets under `/secrets/linkedin-oauth`; the effective `SILVERMAN_LINKEDIN_TOKEN_STORE_PATH` must point to that mounted file.

## Goals / Non-Goals

**Goals:** make the production token-store path explicit, expose safe action-required diagnostics, perform one operator reauthorization, and verify idempotent publication recovery.

**Non-Goals:** changing publication cadence, n8n orchestration, LinkedIn payloads, or publication enablement.

## Decisions

1. Reuse the existing OAuth provider and callback rather than adding a second credential path. This preserves refresh semantics and avoids duplicated secret handling.
2. Treat missing/invalid refresh credentials as an operational block, not a publication failure. Queued variants remain retryable and no LinkedIn API call is attempted.
3. Validate the configured path inside the running container before retrying. The expected production path is `/secrets/linkedin-oauth/linkedin-oauth-tokens.json`; the value comes from the deployment environment, not source code.
4. Use the existing authenticated HTTP status/preflight and due-publication endpoints. n8n remains an HTTP orchestrator and does not execute shell commands.

## Risks / Trade-offs

- [Risk] LinkedIn may require interactive consent or revoke the refresh token → [Mitigation] use the existing authorize/callback flow and verify status before retrying.
- [Risk] A stale deployment environment can point at a legacy path → [Mitigation] add a deployment assertion and container-level preflight.
- [Risk] Retrying due variants could duplicate an external post → [Mitigation] preserve durable URN/idempotency checks and retry only queued variants with no URN.

## Migration Plan

1. Add tests and deployment assertions.
2. Deploy the worker and confirm the effective token-store path and safe OAuth status.
3. Run the existing OAuth authorize/callback flow once if the refresh token is absent.
4. Recheck OAuth status, then invoke due publication for queued variants only.
5. Verify each successful variant has a durable URN and no duplicate publication.

Rollback is the previous worker image and environment; no editorial metadata is deleted.
