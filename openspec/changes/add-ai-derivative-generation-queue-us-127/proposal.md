# Change: Add AI Derivative Generation Queue Visibility and Management (US-127)

## Why

Flow A can now publish a blog article successfully and still fail later while generating downstream social derivatives. The immediate example was a DeepSeek `empty_response`: the blog was live, but LinkedIn/X derivative work did not complete. That is not a blog failure and it is not a social publish failure; it is incomplete derivative-generation work.

Today this state is too hidden. The operator sees a vague risk, a generic endpoint failure, or has to ask whether the article is safe. Authority Manager should treat derivative generation as visible operational work: pending, running, retryable, failed, completed, cancelled, and configuration-blocked.

## What Changes

- Add a durable AI derivative-generation queue model associated with articles/campaigns.
- Track LinkedIn package generation and X draft/image generation as queueable derivative tasks.
- Classify provider failures, including DeepSeek timeout, empty response, unavailable provider, rate limit, auth/config failure, insufficient balance, invalid request, and unknown failure.
- Add bounded retry/backoff for recoverable provider failures.
- Preserve partial success so retry/resume can continue missing derivative units without duplicating artifacts, schedules, blog publication, or social publishes.
- Expose queue status in Inicio/dashboard and Article detail.
- Add a queue management workflow in Authority Manager for inspect, retry, resume, cancel, acknowledge, and provider-health/config routing where eligible.
- Keep n8n orchestration HTTP-only and keep Silverman/worker as queue state owner.

## Out of Scope

- No blog republish or source reprocessing solely to retry derivatives.
- No bypass of LinkedIn/X publication guards.
- No automatic social publication merely because derivative generation succeeds.
- No mandatory extra approval gate for normal generated derivatives.
- No n8n Execute Command.
- No provider scraping/browser automation.
- No treatment of queue counts as follower growth, engagement, reach, clicks, or effectiveness evidence.
- No public worker API exposure or weakening of Google-authenticated console topology.

## Evidence

- Backend tests for queue model/state, failure classification, retry/backoff eligibility, partial-success preservation, idempotent retry, non-recoverable failures, no duplicate artifacts/schedules/publishes, no secret rendering, and n8n HTTP-only compatibility.
- Frontend tests for dashboard queue visibility, queue management drawer/detail, retry/resume/cancel/acknowledge actions, article-detail queue state, Spanish copy, diagnostics disclosure, responsive layout, and no broken routes.
- `openspec validate add-ai-derivative-generation-queue-us-127 --strict`
- `openspec validate --specs --strict`
- Operator walkthrough with simulated `deepseek_empty_response` followed by successful retry that completes missing derivatives without republishing the blog.
