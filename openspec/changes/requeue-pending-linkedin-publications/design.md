# Design

## Context

See proposal.md. The worker already exposes authenticated queue and due-publish HTTP routes. Current production calls reached due processing, but the earliest variant remained `pending`, so sequence guarding prevented later queued variants from being sent.

## Goals / Non-Goals

**Goals:** repair campaign metadata through existing HTTP boundaries, choose future non-colliding UTC slots, and verify the durable queue before the due loop.

**Non-Goals:** code changes, n8n activation, API guard changes, or manual LinkedIn posting.

## Decisions

- Use the worker's queue endpoint rather than editing JSON on disk; this preserves validation, backups, and audit fields.
- Queue variants in sequence order with future timestamps and let the existing due endpoint enforce cadence and provider evidence.
- Use dry-run due processing as the preflight and inspect the resulting campaign metadata after real queue operations.

## Risks / Trade-offs

- [Worker scheduler is not active] → leave explicit queued metadata and report that provider evidence still depends on the existing due-publish invocation.
- [Provider or OAuth failure] → keep the variant failed/pending with the worker's error; do not claim success.

## Migration Plan

1. Inspect all affected campaigns and pending variants.
2. Queue each eligible variant with a future slot.
3. Run dry-run due processing and verify metadata.
4. At each due window, run the existing real due endpoint and verify provider evidence.

## Open Questions

None.
