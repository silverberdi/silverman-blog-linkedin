#!/usr/bin/env bash
# Fail-closed production preflight for LinkedIn OAuth refresh readiness.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="${DEPLOY_DIR:-${SCRIPT_DIR}}"
ENV_FILE="${ENV_FILE:-${DEPLOY_DIR}/.env}"
WORKER_CONTAINER="${WORKER_CONTAINER:-silverman-blog-linkedin-worker}"
WORKER_BASE_URL="${WORKER_BASE_URL:-http://localhost:8010}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "FAIL: missing server-local env file: ${ENV_FILE}" >&2
  exit 1
fi

load_env_var() {
  local key="$1"
  local line
  line="$(grep -E "^${key}=" "${ENV_FILE}" | tail -n 1 || true)"
  [[ -n "${line}" ]] || return 1
  line="${line#*=}"
  line="${line%\"}"; line="${line#\"}"
  line="${line%\'}"; line="${line#\'}"
  printf '%s' "${line}"
}

API_KEY="$(load_env_var SILVERMAN_BLOG_LINKEDIN_API_KEY || true)"
TOKEN_STORE_PATH="$(load_env_var SILVERMAN_LINKEDIN_TOKEN_STORE_PATH || true)"

if [[ -z "${API_KEY}" || -z "${TOKEN_STORE_PATH}" ]]; then
  echo "FAIL: API key and SILVERMAN_LINKEDIN_TOKEN_STORE_PATH are required" >&2
  exit 1
fi
if [[ "${TOKEN_STORE_PATH}" != /secrets/linkedin-oauth/* ]]; then
  echo "FAIL: token store must be under /secrets/linkedin-oauth/; got ${TOKEN_STORE_PATH}" >&2
  exit 1
fi

if ! docker exec "${WORKER_CONTAINER}" test -f "${TOKEN_STORE_PATH}"; then
  echo "FAIL: token store is not mounted at ${TOKEN_STORE_PATH}" >&2
  exit 1
fi

STATUS_JSON="$(curl -fsS "${WORKER_BASE_URL}/linkedin/oauth/status" \
  -H "Authorization: Bearer ${API_KEY}")"
python3 -c '
import json, sys
body = json.loads(sys.argv[1])
if not body.get("token_store_configured") or not body.get("token_store_exists"):
    raise SystemExit("FAIL: OAuth token store is not configured or does not exist")
if not body.get("token_present"):
    raise SystemExit("FAIL: OAuth token record is missing")
if body.get("action_required"):
    raise SystemExit("FAIL: OAuth action required: {}".format(body.get("action_required_code")))
if not body.get("member_urn"):
    raise SystemExit("FAIL: OAuth member URN is missing")
if not body.get("publication_enabled"):
    raise SystemExit("FAIL: LinkedIn publication is disabled")
print("PASS: OAuth store, token, member URN, and refresh readiness are valid")
' "${STATUS_JSON}"
