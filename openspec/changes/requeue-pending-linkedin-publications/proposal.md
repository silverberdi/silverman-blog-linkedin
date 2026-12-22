# Proposal

## Why

Several LinkedIn variants are still pending or partially sent even though their campaigns were scheduled. The first pending variant blocked sequence-guarded delivery, so the operator needs a durable, future schedule that can be verified before the worker's due-publish loop runs.

## What Changes

- Reconcile the affected campaigns and identify variants that are pending or in progress.
- Requeue pending variants with future UTC publish times that respect sequence order and the existing cadence guard.
- Verify queued metadata and run the due-publish endpoint in dry-run mode before each publish window; record real publication evidence only when LinkedIn confirms it.
- Preserve fail-closed behavior for disabled or failed publication; do not bypass sequence, cadence, or provider guards.

## Capabilities

### New Capabilities
- `linkedin-publication-recovery`: Operator recovery of stuck pending LinkedIn variants with verifiable future scheduling.

### Modified Capabilities
- None. This is an operational recovery using existing HTTP contracts; no runtime requirement is changed.

## Impact

Production campaign metadata on the worker's editorial mount and authenticated worker endpoints (`/queue-linkedin-publication`, `/publish-linkedin-due-variants`). No n8n shell execution, API credentials, or LinkedIn guard configuration changes are required.

## Goals / Non-Goals

**Goals:** restore delivery for the identified pending campaigns and leave an auditable queued state.

**Non-Goals:** changing cadence policy, publishing out of sequence, activating n8n, or claiming publication without provider evidence.
