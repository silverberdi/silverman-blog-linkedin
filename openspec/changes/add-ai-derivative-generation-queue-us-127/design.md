# Design: AI Derivative Generation Queue (US-127)

## Scope

US-127 adds an operational queue for AI-generated derivatives after article publication. It is intentionally broader than the current DeepSeek failure because the same operational shape applies to LinkedIn package generation, X draft generation, X image generation, and future approved derivative tasks.

## Principles

1. **Blog state and derivative state are separate.** A live blog post must not be shown as failed merely because social derivatives failed.
2. **Partial success is valuable.** Generated variants/images/drafts must not be discarded when a later provider call fails.
3. **Retries are bounded and classified.** Retry recoverable provider behavior; fail closed for configuration/auth/request problems.
4. **The dashboard is operational, not decorative.** Queue state must appear as action-ready work, not as vague risk copy.
5. **No duplicate side effects.** Retry/resume must be idempotent and must not duplicate files, schedules, Buffer sends, LinkedIn publishes, or blog commits.

## Queue Model

Each queue item should include:

- `queue_item_id`
- `campaign_id` / article identity
- `channel` (`linkedin`, `x`, or future approved value)
- `task_type` (`linkedin_package_generation`, `x_draft_generation`, `x_image_generation`, `derivative_scheduling`, etc.)
- `state`
- `attempt_count`, `max_attempts`, `next_retry_at`
- `provider`
- `reason_code`
- sanitized operator message
- attempt history
- correlation/idempotency key
- references to generated artifacts or missing units

The implementation may store queue records in existing campaign metadata or a dedicated metadata file, but it must expose a stable API contract and avoid making the browser inspect raw files.

## Retry Policy

Recoverable:

- `deepseek_empty_response`
- `deepseek_timeout`
- `deepseek_unavailable`
- `deepseek_rate_limited`
- equivalent transient image/provider failures

Non-recoverable until configuration/content changes:

- missing/invalid provider key
- insufficient balance
- invalid request/prompt/content
- missing public URL or required article data
- unsupported provider/channel configuration

Retry should use bounded exponential backoff with jitter. A manual **Reintentar ahora** action can run only when the backend reports eligibility.

## UI

Inicio should show a compact queue summary: pending/retryable/failed, oldest age, affected article, channel, and a direct action.

Article detail should show derivative status independently from blog publication. Example: **Blog publicado**, **LinkedIn: generación pendiente**, **X: imágenes fallidas**.

Queue detail should use Spanish operator copy:

- **Qué pasó**
- **Por qué importa**
- **Qué hacer ahora**
- **Diagnóstico** behind disclosure

## n8n

n8n can call documented worker HTTP endpoints to trigger or observe queue progress. It must not own queue state and must not use Execute Command.

## Risks

- Overbuilding a generic job system. Mitigation: limit v1 to derivative-generation tasks already needed by Flow A/US-117.
- Retrying non-idempotent work. Mitigation: artifact and schedule writes require identity proof/idempotency.
- Dashboard clutter. Mitigation: show queue only as high-signal operational work; details live in drawer/detail.
