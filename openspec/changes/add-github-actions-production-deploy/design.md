# Design

The workflow runs on GitHub-hosted Ubuntu, checks out the exact `main` revision,
and uses native `ssh`/`rsync` rather than an opaque deployment action. The
production environment supplies a pinned SSH key and known-hosts value. A
concurrency group prevents two production deploys from running at once.

The server receives an application checkout with runtime-only paths excluded.
The workflow places the existing deployment scripts and compose file at the
target-layout paths expected by `deploy-worker.sh`, then invokes the script with
the configured deployment directory and worker health URL. The script remains
the single source of truth for Docker build, recreation, public-blog checks, and
post-deploy verification.
