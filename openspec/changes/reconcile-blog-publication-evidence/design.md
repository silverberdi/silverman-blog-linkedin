# Design

## Context

See `proposal.md`. The worker currently derives Blog status from the campaign lifecycle state while LinkedIn status comes from variant evidence. Production campaign metadata already contains `blog_publish.status=published` for the affected records, including the confirmed `AI Needs Architectural Guardrails` article.

## Goals / Non-Goals

**Goals:**

- Make the worker projection honor authoritative Blog publication evidence.
- Preserve existing LinkedIn and X status behavior.
- Keep the change limited to the worker projection and regression coverage.

**Non-Goals:**

- No new table columns, badges, confirmation workflow, or reconciliation protocol.
- No mutation of public blog content or LinkedIn publication state.
- No n8n workflow or deployment architecture changes.

## Decisions

- Use `blog_publish.status` as the primary completed signal because it is the campaign's durable publication record and already carries the public URL/path when available.
- Retain lifecycle-state fallbacks (`blog_published`, `flow_a_complete`, `distribution_complete`) for legacy metadata that predates the explicit status field.
- Do not promote Blog based on LinkedIn variant state; that would fabricate canonical publication evidence.
- Add a focused fixture assertion for a published blog with `derivatives_pending` campaign state.

## Risks / Trade-offs

- [Risk] Legacy metadata may contain a stale `blog_publish.status=published`. → Existing publication metadata and public-repo verification remain the operational source; this change only stops the projection from hiding that evidence behind an intermediate lifecycle state.
- [Risk] The production UI may cache the old projection. → Verify the deployed worker and refresh the operator console after deployment.

## Migration Plan

1. Apply the projection and test change.
2. Run focused and full tests.
3. Deploy through the existing GitHub Actions workflow.
4. Refresh Artículos and verify the seven reconciled records.

## Open Questions

None.
