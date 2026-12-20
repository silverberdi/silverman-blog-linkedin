## Workflow

- [x] Add `main` push and manual triggers.
- [x] Add production environment, serialized concurrency, pinned SSH setup, and
      secret validation.
- [x] Sync application files while excluding runtime data and secrets.
- [x] Reuse the existing deploy and verification scripts.

## Documentation and validation

- [x] Document required production environment secrets and manual-deploy cutoff.
- [ ] Validate the workflow in GitHub Actions with the configured production
      environment.
- [ ] Confirm one successful automatic deploy and health verification after merge.
