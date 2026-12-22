# Proposal

## Why

Authority Manager currently accepts a LinkedIn date for campaigns marked `flow_a_complete`, but the scheduling service rejects that lifecycle state, so the date is not represented in the calendar after refresh. This prevents recovery of campaigns whose blog is complete while LinkedIn variants remain pending.

## What Changes

- Permit the article scheduling path to create a LinkedIn distribution for a `flow_a_complete` campaign only when it still has pending/queued variants.
- Preserve the existing rejection for direct scheduling of completed campaigns with no eligible variants and for all other invalid states.
- Add regression coverage for persistence of the distribution and variant schedule.

## Capabilities

### New Capabilities
- None.

### Modified Capabilities
- `linkedin-distribution-scheduling-model`: allow an eligible incomplete LinkedIn tail on a blog-complete campaign to be scheduled.

## Impact

Worker scheduling API, Authority Manager article scheduling, calendar visibility, and tests. No LinkedIn API call or n8n activation is involved.

## Goals / Non-Goals

**Goals:** make the user-visible schedule durable and calendar-visible for pending variants.

**Non-Goals:** republish live variants, bypass sequence/cadence guards, or change the meaning of `flow_a_complete`.
