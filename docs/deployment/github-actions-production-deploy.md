# GitHub Actions production deployment

Production deployment is owned by `.github/workflows/deploy-production.yml`.
Every push to `main` queues one serialized deployment; `workflow_dispatch` is
available for an explicit redeploy of the checked-in revision. The workflow
syncs the repository to the Ubuntu deployment directory over SSH, runs the
existing `deploy-worker.sh`, rebuilds/recreates the worker and separated
Authority Manager UI, and runs `verify-worker-deploy.sh` against the configured
worker URL.

The GitHub Actions `production` environment must contain these secrets:

| Secret | Purpose |
|---|---|
| `PRODUCTION_SSH_PRIVATE_KEY` | SSH private key for the deploy user |
| `PRODUCTION_KNOWN_HOSTS` | Pinned `known_hosts` entry for the production host |
| `PRODUCTION_HOST` | Production host name or address |
| `PRODUCTION_USER` | SSH user, normally `silverman` |
| `PRODUCTION_DEPLOY_DIR` | Deployment directory, normally `/home/silverman/silverman-blog-linkedin-worker` |
| `PRODUCTION_WORKER_BASE_URL` | Worker health URL, normally `http://127.0.0.1:8010` from the server |

The production `.env`, editorial data, public blog checkout, OAuth files, and
other runtime secrets stay on the server. The workflow deliberately excludes
them from rsync. A deployment fails if the server-local `.env` or required
public blog checkout is absent; it does not create or guess production secrets.

After this workflow is enabled, deploys must be made by merging to `main` or by
running the workflow manually. Do not run `deploy-worker.sh` from a developer
machine as a production deployment.
