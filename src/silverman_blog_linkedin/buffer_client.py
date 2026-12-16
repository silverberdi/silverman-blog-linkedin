"""Small Buffer GraphQL client for X publication via Buffer."""

from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any, Protocol

import httpx

BUFFER_GRAPHQL_URL = "https://api.buffer.com"

BUFFER_PUBLISH_API_ERROR = "x_buffer_api_error"
BUFFER_PUBLISH_CONTENT_INVALID = "x_buffer_content_invalid"
BUFFER_PUBLISH_PERMISSION_DENIED = "x_buffer_permission_denied"
BUFFER_PUBLISH_RATE_LIMITED = "x_buffer_rate_limited"
BUFFER_PUBLISH_UNAUTHORIZED = "x_buffer_unauthorized"


class BufferHttpClientProtocol(Protocol):
    def post(
        self,
        url: str,
        *,
        json: dict[str, Any],
        headers: dict[str, str],
    ) -> httpx.Response: ...


@dataclass(frozen=True)
class BufferPostResult:
    post_id: str | None
    due_at: str | None
    status: str | None
    error_code: str | None
    http_status: int | None = None
    retryable: bool = False
    provider: str = "buffer_graphql"
    provider_message: str | None = None


def build_buffer_create_post_mutation(
    *,
    text: str,
    channel_id: str,
    mode: str,
    due_at: str | None = None,
    image_url: str | None = None,
) -> str:
    """Build a Buffer createPost mutation with escaped scalar values."""
    fields = [
        f"text: {json.dumps(text)}",
        f"channelId: {json.dumps(channel_id)}",
        "schedulingType: automatic",
        f"mode: {mode}",
    ]
    if due_at:
        fields.append(f"dueAt: {json.dumps(due_at)}")
    if image_url:
        fields.append(
            "assets: [{ image: { url: " + json.dumps(image_url) + " } }]"
        )
    joined = "\n          ".join(fields)
    return f"""
mutation CreateSilvermanXPost {{
  createPost(
    input: {{
          {joined}
    }}
  ) {{
    ... on PostActionSuccess {{
      post {{
        id
        text
        dueAt
        status
        assets {{
          id
          mimeType
        }}
      }}
    }}
    ... on MutationError {{
      message
    }}
  }}
}}
""".strip()


def _map_http_status(status_code: int) -> tuple[str, bool]:
    if status_code == 401:
        return BUFFER_PUBLISH_UNAUTHORIZED, False
    if status_code == 403:
        return BUFFER_PUBLISH_PERMISSION_DENIED, False
    if status_code in (400, 422):
        return BUFFER_PUBLISH_CONTENT_INVALID, False
    if status_code == 429:
        return BUFFER_PUBLISH_RATE_LIMITED, True
    if status_code >= 500:
        return BUFFER_PUBLISH_API_ERROR, True
    return BUFFER_PUBLISH_API_ERROR, False


def create_buffer_x_post(
    *,
    api_key: str,
    channel_id: str,
    text: str,
    image_url: str | None,
    mode: str,
    due_at: str | None = None,
    api_url: str = BUFFER_GRAPHQL_URL,
    client: BufferHttpClientProtocol | None = None,
) -> BufferPostResult:
    """Create a Buffer post for the configured X channel."""
    mutation = build_buffer_create_post_mutation(
        text=text,
        channel_id=channel_id,
        mode=mode,
        due_at=due_at,
        image_url=image_url,
    )
    owns_client = client is None
    if owns_client:
        client = httpx.Client(timeout=30.0)

    try:
        response = client.post(
            api_url,
            json={"query": mutation},
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
        )
    except httpx.HTTPError:
        return BufferPostResult(
            post_id=None,
            due_at=None,
            status=None,
            error_code=BUFFER_PUBLISH_API_ERROR,
            retryable=True,
        )
    finally:
        if owns_client and isinstance(client, httpx.Client):
            client.close()

    if response.status_code != 200:
        error_code, retryable = _map_http_status(response.status_code)
        return BufferPostResult(
            post_id=None,
            due_at=None,
            status=None,
            error_code=error_code,
            http_status=response.status_code,
            retryable=retryable,
        )

    try:
        payload = response.json()
    except json.JSONDecodeError:
        return BufferPostResult(
            post_id=None,
            due_at=None,
            status=None,
            error_code=BUFFER_PUBLISH_API_ERROR,
            http_status=200,
            retryable=True,
        )

    if isinstance(payload, dict) and payload.get("errors"):
        return BufferPostResult(
            post_id=None,
            due_at=None,
            status=None,
            error_code=BUFFER_PUBLISH_API_ERROR,
            http_status=200,
            retryable=True,
            provider_message=str(payload.get("errors")),
        )

    create_post = (
        payload.get("data", {}).get("createPost")
        if isinstance(payload, dict) and isinstance(payload.get("data"), dict)
        else None
    )
    if not isinstance(create_post, dict):
        return BufferPostResult(
            post_id=None,
            due_at=None,
            status=None,
            error_code=BUFFER_PUBLISH_API_ERROR,
            http_status=200,
            retryable=True,
        )

    message = create_post.get("message")
    if isinstance(message, str) and message.strip():
        return BufferPostResult(
            post_id=None,
            due_at=None,
            status=None,
            error_code=BUFFER_PUBLISH_CONTENT_INVALID,
            http_status=200,
            retryable=False,
            provider_message=message.strip(),
        )

    post = create_post.get("post")
    if not isinstance(post, dict):
        return BufferPostResult(
            post_id=None,
            due_at=None,
            status=None,
            error_code=BUFFER_PUBLISH_API_ERROR,
            http_status=200,
            retryable=True,
        )
    post_id = post.get("id")
    if not isinstance(post_id, str) or not post_id.strip():
        return BufferPostResult(
            post_id=None,
            due_at=None,
            status=None,
            error_code=BUFFER_PUBLISH_API_ERROR,
            http_status=200,
            retryable=True,
        )
    return BufferPostResult(
        post_id=post_id.strip(),
        due_at=post.get("dueAt") if isinstance(post.get("dueAt"), str) else None,
        status=post.get("status") if isinstance(post.get("status"), str) else None,
        error_code=None,
        http_status=200,
        retryable=False,
    )
