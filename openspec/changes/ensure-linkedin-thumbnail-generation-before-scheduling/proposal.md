# Proposal

## Why

Some older LinkedIn packages were scheduled without `article_preview` metadata even though the article image existed in the blog. Those packages can publish text-only posts, which violates the current expectation that every LinkedIn derivative carries the article image.

## What Changes

- During LinkedIn package generation, resolve the article image from the canonical blog artifact and, when it is missing, invoke the existing ComfyUI image-generation path before continuing.
- Persist the resulting preview metadata and public image reference in the package and every generated variant.
- Prevent scheduling of a package whose image could not be generated, resolved, or made publicly readable.
- Provide an idempotent repair path for already-pending variants whose package lacks preview metadata, without changing already-published posts.
- Add end-to-end tests proving that a pending package cannot be scheduled without an image and that generated images are carried into LinkedIn publication metadata.

## Goals

- Ensure all future LinkedIn publications have a validated article thumbnail.
- Reuse the existing image provider and public-blog asset conventions.
- Repair only not-yet-published work; published evidence remains immutable.

## Non-goals

- Do not edit or republish LinkedIn posts that were already sent.
- Do not generate images at cron/publication time.
- Do not change LinkedIn cadence, audience, or scheduling policy.
- Do not activate n8n or add a second image-generation pipeline.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `linkedin-article-preview-image-support`: package generation and scheduling must guarantee an available preview image for future LinkedIn variants, with automatic generation/recovery before scheduling.

## Impact

- Worker package-generation and scheduling flows, existing ComfyUI image provider, public-blog asset validation, campaign metadata repair, and their pytest coverage.
- No new external service; no LinkedIn API call during package generation.
- Related intent: BL-009 / US-023–US-025 (LinkedIn article preview image support) and the current Flow A package/scheduling stories.
