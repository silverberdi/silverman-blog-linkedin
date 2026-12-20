# Design

The workflow runs on a dedicated self-hosted Ubuntu runner installed on the
production host, checks out the exact `main` revision, and invokes the existing
deployment script locally. A concurrency group prevents two production deploys
from running at once. This matches the deployment pattern used by the other
products and avoids managing a second SSH trust/key path inside Actions.

The runner receives an application checkout while runtime-only paths remain in
the existing server deployment directory. The workflow invokes
`deploy-worker.sh` with that directory and the local worker health URL. The
script remains the single source of truth for Docker build, recreation,
public-blog checks, and post-deploy verification.
