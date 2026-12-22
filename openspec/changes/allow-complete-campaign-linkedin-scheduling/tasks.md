# Tasks

## 1. Worker scheduling

- [ ] 1.1 Add a narrowly scoped `flow_a_complete` opt-in to the distribution planner and call it only when article scheduling finds pending/queued variants; verify direct callers remain guarded.
- [ ] 1.2 Add regression coverage for durable distribution and variant schedule metadata; verify the test suite passes.

## 2. Production validation

- [ ] 2.1 Deploy through GitHub Actions and verify the production worker build and health endpoint.
- [ ] 2.2 Schedule the remaining eligible articles, excluding Local Comfy, and verify their events remain after a refresh.

## Workflow follow-up

- Archive after production calendar verification and LinkedIn evidence.
