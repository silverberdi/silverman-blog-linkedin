# Change: Deploy production through GitHub Actions

## Why

Production updates currently depend on an operator running the deployment script
manually on the Ubuntu host. That makes the deployed revision difficult to audit
and allows local-machine mistakes. The repository already has a bounded deploy
and verification script that can be invoked remotely.

## What changes

- Trigger a serialized production deployment on every push to `main`.
- Allow an explicit manual redeploy through `workflow_dispatch`.
- Sync only tracked application/deployment files over pinned SSH while leaving
  server-local `.env`, editorial data, secrets, and public checkouts untouched.
- Reuse `deploy-worker.sh` and `verify-worker-deploy.sh` for build, recreate, and
  health/OpenAPI verification.

## Out of scope

- No production secrets in git or workflow files.
- No direct deployment from pull-request branches.
- No automatic mutation of n8n activation or external publication state.
