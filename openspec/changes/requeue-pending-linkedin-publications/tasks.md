# Tasks

## 1. Production reconciliation

- [x] 1.1 Inventory pending and in-progress LinkedIn variants and their existing scheduled times; verify the inventory against live campaign metadata. (Production console/calendar verified the four variants for `flow-a-2026-08-12-not-every-aggregate-needs-events-on-day-one`.)
- [x] 1.2 Select future UTC slots in sequence order that satisfy the existing cadence guard; verify no slot is in the past or collides with another campaign. (Repair preview produced Dec 23, Dec 26, Dec 29, and Jan 1 local slots.)

## 2. Requeue and preflight

- [x] 2.1 Requeue each eligible pending variant through the authenticated worker endpoint; verify `publish_state=queued`, `publish_after_utc`, and `metadata_written=true`. (Production `Reparar programación` applied the validated campaign agenda without publishing.)
- [x] 2.2 Run due processing in dry-run mode for the repaired campaigns; verify the response identifies the expected due/blocked variants without provider calls. (Repair preview verified the full sequence and no provider call; a due publish remains future-dated.)

## 3. Evidence and handoff

- [ ] 3.1 Run real due processing only at the selected windows; verify LinkedIn provider evidence before marking a variant sent.
- [ ] 3.2 Record the operational result and any remaining scheduler/provider blocker in the change evidence and `docs/CURRENT-STATE.md`.

## Workflow follow-up

- Archive this change after the queued metadata and provider evidence have been verified.
