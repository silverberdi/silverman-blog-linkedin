## Workflow

- [x] Add `main` push and manual triggers.
- [x] Add production environment and serialized concurrency on the dedicated
      self-hosted production runner.
- [x] Keep runtime data and secrets in the server deployment directory.
- [x] Reuse the existing deploy and verification scripts.

## Documentation and validation

- [x] Document runner labels, host prerequisites, and manual-deploy cutoff.
- [ ] Validate the workflow in GitHub Actions with the configured production
      environment.
- [ ] Confirm one successful automatic deploy and health verification after merge.
