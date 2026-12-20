## ADDED Requirements

### Requirement: Production deploys are GitHub Actions controlled

The repository SHALL provide a GitHub Actions workflow that deploys only the
`main` branch to production, serializes concurrent deployments, keeps runtime
secrets/data on the production host, invokes the existing deployment script on
the dedicated self-hosted runner, and fails
unless post-deploy worker health/OpenAPI verification succeeds. Manual deploys
from developer machines are not the production operating procedure.

#### Scenario: Merged main revision deploys

- **WHEN** a commit reaches `main`
- **THEN** one production deployment is queued
- **AND** the checked-out commit is the revision deployed on the production host
- **AND** the worker and separated operator UI are rebuilt/recreated
- **AND** post-deploy verification must pass.

#### Scenario: Runtime secrets remain server-local

- **WHEN** the workflow syncs the application checkout
- **THEN** `.env`, editorial data, OAuth files, and deployment secrets are excluded
- **AND** a missing server-local `.env` fails the deployment rather than creating one.
