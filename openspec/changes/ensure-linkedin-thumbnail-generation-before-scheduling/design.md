# Design

## Context

The existing preview resolver can describe a missing image, and the LinkedIn publisher can upload a thumbnail when metadata is available. The gap is between those two pieces: reconstructed packages can be scheduled with no preview metadata, allowing a text-only publication path. See `proposal.md` and the existing `linkedin-article-preview-image-support` spec.

## Goals / Non-Goals

**Goals:**

- Make image recovery happen during package generation/repair, never during the due-publication cron.
- Reuse the existing blog image provider, canonical asset path, and public-blog validation.
- Gate schedule creation on `article_preview.status=available`.
- Repair the two currently pending `Search Is Not One Model` variants without touching published evidence.

**Non-Goals:**

- No new image provider, LinkedIn API flow, n8n workflow, or cron.
- No republishing or editing of already published LinkedIn posts.
- No changes to cadence, audience selection, or random scheduling times.

## Decisions

1. **Recover at package/repair time.** The package flow will first resolve the canonical image. If it is absent, it will call the existing image-generation seam and then resolve preview metadata again. Generating at publication time was rejected because it would make the due worker latency and failure surface unpredictable.

2. **Keep the public image contract unchanged.** The recovered artifact must still be the canonical blog image under the configured public-blog path. The package stores only metadata/URL, never image bytes; the LinkedIn publisher remains responsible for uploading the thumbnail at publication time.

3. **Gate schedule writes.** The schedule operation will refuse to create or advance LinkedIn distribution when preview status is not `available`. This closes the existing text-only escape hatch while preserving diagnostic package generation.

4. **Repair is idempotent and publish-safe.** The repair operation will reuse an existing valid image, regenerate only when necessary, and update only package/variant preview metadata for not-yet-published variants. Published/cancelled evidence is immutable.

5. **HTTP boundary remains the worker.** n8n continues to orchestrate over HTTP only; no Execute Command, workflow activation, or new public endpoint is introduced beyond the authenticated worker repair contract.

## Risks / Trade-offs

- **Image provider unavailable** → scheduling fails with an actionable error instead of silently creating a text-only schedule.
- **Existing packages have inconsistent metadata** → repair is explicit and idempotent; already published posts are left untouched.
- **Public-blog checkout is unavailable** → preview remains unavailable and scheduling is blocked until the asset can be validated.
- **Generation adds package latency** → it runs once during package generation/repair and is skipped when a valid PNG already exists.

## Migration Plan

1. Deploy worker changes and run focused package, scheduling, and publication tests.
2. Invoke the authenticated repair operation for the two pending `Search Is Not One Model` variants.
3. Confirm their package metadata is `available` and their existing schedule slots are unchanged.
4. Verify a fresh package with a missing image generates/reuses the image before scheduling.
5. Roll back the worker image if validation fails; no published LinkedIn evidence is mutated by this change.
