#!/usr/bin/env bash
# Publish due X posts through the worker HTTP API.
# Defaults to real publish respecting schedule; dry-run can be requested explicitly.
set -euo pipefail

WORKER_BASE_URL="${WORKER_BASE_URL:-http://127.0.0.1:8010}"
ENV_FILE="${ENV_FILE:-/home/silverman/silverman-blog-linkedin-worker/.env}"
DRY_RUN=false
CAMPAIGN_ID=""
X_POST_ID=""

usage() {
  cat <<'EOF'
Usage: run-publish-due-x-posts.sh [--dry-run|--real] [--campaign-id ID] [--x-post-id ID]

Calls POST /publish-x-due-posts. Real mode respects schedule and publishes only due
scheduled/failed X posts. The worker remains the source of safety checks.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --real)
      DRY_RUN=false
      shift
      ;;
    --campaign-id)
      CAMPAIGN_ID="${2:-}"
      shift 2
      ;;
    --x-post-id)
      X_POST_ID="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

API_KEY="${SILVERMAN_BLOG_LINKEDIN_API_KEY:-}"
if [[ -z "$API_KEY" && -f "$ENV_FILE" ]]; then
  API_KEY="$(
    python3 - "$ENV_FILE" <<'PY'
import sys
from pathlib import Path

for raw in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
    line = raw.strip()
    if not line or line.startswith("#") or "=" not in line:
        continue
    key, value = line.split("=", 1)
    if key.strip() == "SILVERMAN_BLOG_LINKEDIN_API_KEY":
        print(value.strip().strip('"').strip("'"))
        break
PY
  )"
fi
if [[ -z "$API_KEY" ]]; then
  echo "SILVERMAN_BLOG_LINKEDIN_API_KEY is required" >&2
  exit 2
fi

payload="$(python3 - "$DRY_RUN" "$CAMPAIGN_ID" "$X_POST_ID" <<'PY'
import json
import sys

dry_run = sys.argv[1].lower() == "true"
campaign_id = sys.argv[2].strip()
x_post_id = sys.argv[3].strip()
body = {"dry_run": dry_run, "publish_now": False}
if campaign_id:
    body["campaign_id"] = campaign_id
if x_post_id:
    body["x_post_id"] = x_post_id
print(json.dumps(body))
PY
)"

echo "==> POST /publish-x-due-posts"
curl -fsS \
  -X POST "${WORKER_BASE_URL}/publish-x-due-posts" \
  -H "Authorization: Bearer ${API_KEY}" \
  -H "Content-Type: application/json" \
  --data "$payload"
echo
