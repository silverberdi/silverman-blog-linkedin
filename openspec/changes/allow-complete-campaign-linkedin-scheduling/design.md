# Design

## Context

The article administration endpoint already validates future timestamps and eligible variant states. The LinkedIn distribution function separately rejected `flow_a_complete` before it could create the durable distribution record.

## Goals / Non-Goals

**Goals:** add a narrowly scoped opt-in from article scheduling for a blog-complete campaign with an unfinished LinkedIn tail.

**Non-Goals:** changing direct `/schedule-linkedin-distribution` behavior for callers that do not opt in.

## Decisions

- Add an explicit internal opt-in flag to the scheduling function rather than removing the lifecycle guard globally.
- Set the flag only from `schedule_article` after it has proven that a pending/queued variant exists.
- Reuse the existing distribution planner so idempotency, cadence, density, and calendar writes remain unchanged.

## Risks / Trade-offs

- [Legacy campaign metadata is inconsistent] → the existing variant eligibility and planner guards remain authoritative.
- [Repeated scheduling request] → existing distribution idempotency prevents duplicate schedule writes.
