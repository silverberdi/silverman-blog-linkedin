# GitHub Actions production deployment

Production deployment is owned by `.github/workflows/deploy-production.yml`.
Every push to `main` queues one serialized deployment; `workflow_dispatch` is
available for an explicit redeploy of the checked-in revision. The workflow
runs on a dedicated self-hosted runner installed on the production Ubuntu host,
then executes the existing `deploy-worker.sh` locally. This is the same model
used by the other products: Docker, volumes, `.env`, editorial checkout and
OAuth files never leave the production host.

The runner must be registered for this repository with all of these labels:

`self-hosted`, `linux`, `x64`, `silverman-blog-linkedin-prod`

The runner service account needs access to Docker and write access to
`/home/silverman/silverman-blog-linkedin-worker` (normally the `silverman`
account). The directory must already contain the server-local `.env`, data,
public blog checkout and secrets. No GitHub SSH secrets are required.

The production `.env`, editorial data, public blog checkout, OAuth files, and
other runtime secrets stay on the server. The workflow deliberately excludes
them from rsync. A deployment fails if the server-local `.env` or required
public blog checkout is absent; it does not create or guess production secrets.

After this workflow is enabled, deploys must be made by merging to `main` or by
running the workflow manually. Do not run `deploy-worker.sh` from a developer
machine as a production deployment. The one-time infrastructure step is
installing/registering the runner on the production host; after that, GitHub
Actions is the only deployment path.
