# Design

## Context

`CreateArticleModal` currently wraps `ArticleUploadModal`, while `ArticleUploadModal` still exposes the US-113 preview/mode/dry-run stepper. The request is a narrower operator intake, not a new backend ingestion pipeline.

## Decisions

1. Keep the worker multipart preview/commit contracts as the validation authority. The frontend will call preview internally, then commit with `dry_run: false` and `mode: ready_only`; it will not present those concepts as operator choices.
2. Implement a true drop zone with keyboard-accessible file selection, one-file enforcement, concise validation/commit progress, and errors only when useful.
3. Keep scheduling separate: successful intake refreshes the list but never writes calendar schedule metadata.
4. Map origin labels at the presentation boundary (`flow_a` → `Human`, `flow_b_origin` → `IA`) without changing stored origin values.
5. Make month the initial `ConsoleView` state and use a centered max-width wrapper/full-width calendar surface rather than a left-aligned fixed-width child.

## Verification

- Focused Vitest coverage for drop, invalid, commit/refresh, origin labels, icon size/accessibility, month default, and centered layout.
- Existing upload pytest coverage remains green; no worker contract changes are expected.
- Build, strict OpenSpec validation, Actions deployment, and production walkthrough.
