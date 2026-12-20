"""LinkedIn REST Posts API client for personal-profile posts."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Protocol

import httpx

from silverman_blog_linkedin.linkedin_config import LinkedInPublicationSettings

LINKEDIN_POSTS_URL = "https://api.linkedin.com/rest/posts"
LINKEDIN_IMAGES_INITIALIZE_URL = (
    "https://api.linkedin.com/rest/images?action=initializeUpload"
)
RESTLI_PROTOCOL_VERSION = "2.0.0"


class HttpClientProtocol(Protocol):
    def post(
        self,
        url: str,
        *,
        json: dict[str, Any],
        headers: dict[str, str],
    ) -> httpx.Response: ...

    def put(
        self,
        url: str,
        *,
        content: bytes,
        headers: dict[str, str],
    ) -> httpx.Response: ...


@dataclass(frozen=True)
class LinkedInPostResult:
    post_urn: str | None
    error_code: str | None
    http_status: int | None = None
    retryable: bool = False
    provider: str = "linkedin_rest_posts"


@dataclass(frozen=True)
class LinkedInImageUploadResult:
    image_urn: str | None
    error_code: str | None
    http_status: int | None = None
    retryable: bool = False


def build_commentary(*, variant_text: str, blog_url: str) -> str:
    """Build LinkedIn post commentary from variant text and blog URL."""
    text = variant_text.strip()
    url = blog_url.strip()
    if url in text:
        return text
    if text:
        return f"{text}\n\n{url}"
    return url


def build_text_post_payload(
    *,
    member_urn: str,
    commentary: str,
) -> dict[str, Any]:
    """Build LinkedIn REST Posts API payload for a text-only personal post."""
    return {
        "author": member_urn,
        "commentary": commentary,
        "visibility": "PUBLIC",
        "distribution": {
            "feedDistribution": "MAIN_FEED",
            "targetEntities": [],
            "thirdPartyDistributionChannels": [],
        },
        "lifecycleState": "PUBLISHED",
        "isReshareDisabledByAuthor": False,
    }


def build_article_post_payload(
    *,
    member_urn: str,
    commentary: str,
    source_url: str,
    title: str,
    description: str,
    thumbnail_urn: str,
) -> dict[str, Any]:
    """Build LinkedIn REST Posts API payload for an article post with thumbnail."""
    return {
        "author": member_urn,
        "commentary": commentary,
        "visibility": "PUBLIC",
        "distribution": {
            "feedDistribution": "MAIN_FEED",
            "targetEntities": [],
            "thirdPartyDistributionChannels": [],
        },
        "content": {
            "article": {
                "source": source_url,
                "thumbnail": thumbnail_urn,
                "title": title,
                "description": description,
            }
        },
        "lifecycleState": "PUBLISHED",
        "isReshareDisabledByAuthor": False,
    }


def _map_http_status(status_code: int) -> tuple[str, bool]:
    if status_code == 401:
        return "linkedin_publish_token_invalid", False
    if status_code == 403:
        return "linkedin_publish_insufficient_permission", False
    if status_code in (400, 422):
        return "linkedin_publish_content_invalid", False
    if status_code == 429:
        return "linkedin_publish_api_error", True
    if status_code >= 500:
        return "linkedin_publish_api_error", True
    return "linkedin_publish_api_error", False


def _post_headers(settings: LinkedInPublicationSettings) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {settings.access_token}",
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": RESTLI_PROTOCOL_VERSION,
        "Linkedin-Version": settings.api_version,
    }


def _post_payload(
    settings: LinkedInPublicationSettings,
    *,
    payload: dict[str, Any],
    client: HttpClientProtocol | None = None,
    provider: str,
) -> LinkedInPostResult:
    headers = _post_headers(settings)

    owns_client = client is None
    if owns_client:
        client = httpx.Client(timeout=30.0)

    try:
        response = client.post(LINKEDIN_POSTS_URL, json=payload, headers=headers)
    except httpx.HTTPError:
        return LinkedInPostResult(
            post_urn=None,
            error_code="linkedin_publish_api_error",
            http_status=None,
            retryable=True,
            provider=provider,
        )
    finally:
        if owns_client and isinstance(client, httpx.Client):
            client.close()

    if response.status_code == 201:
        post_urn = response.headers.get("x-restli-id") or response.headers.get(
            "X-RestLi-Id"
        )
        if not post_urn:
            return LinkedInPostResult(
                post_urn=None,
                error_code="linkedin_publish_api_error",
                http_status=201,
                retryable=True,
                provider=provider,
            )
        return LinkedInPostResult(
            post_urn=post_urn,
            error_code=None,
            http_status=201,
            retryable=False,
            provider=provider,
        )

    error_code, retryable = _map_http_status(response.status_code)
    return LinkedInPostResult(
        post_urn=None,
        error_code=error_code,
        http_status=response.status_code,
        retryable=retryable,
        provider=provider,
    )


def create_member_text_post(
    settings: LinkedInPublicationSettings,
    *,
    commentary: str,
    client: HttpClientProtocol | None = None,
) -> LinkedInPostResult:
    """Create a personal-profile text post via LinkedIn REST Posts API."""
    payload = build_text_post_payload(
        member_urn=settings.member_urn,
        commentary=commentary,
    )
    return _post_payload(
        settings,
        payload=payload,
        client=client,
        provider="linkedin_rest_posts",
    )


def upload_member_image(
    settings: LinkedInPublicationSettings,
    *,
    image_bytes: bytes,
    client: HttpClientProtocol | None = None,
) -> LinkedInImageUploadResult:
    """Upload a member-owned image and return its LinkedIn image URN."""
    headers = _post_headers(settings)
    owns_client = client is None
    if owns_client:
        client = httpx.Client(timeout=60.0)

    try:
        init_response = client.post(
            LINKEDIN_IMAGES_INITIALIZE_URL,
            json={"initializeUploadRequest": {"owner": settings.member_urn}},
            headers=headers,
        )
    except httpx.HTTPError:
        if owns_client and isinstance(client, httpx.Client):
            client.close()
        return LinkedInImageUploadResult(
            image_urn=None,
            error_code="linkedin_publish_image_upload_failed",
            http_status=None,
            retryable=True,
        )

    if init_response.status_code != 200:
        if owns_client and isinstance(client, httpx.Client):
            client.close()
        error_code, retryable = _map_http_status(init_response.status_code)
        return LinkedInImageUploadResult(
            image_urn=None,
            error_code=(
                "linkedin_publish_image_upload_failed"
                if error_code == "linkedin_publish_api_error"
                else error_code
            ),
            http_status=init_response.status_code,
            retryable=retryable,
        )

    try:
        payload = init_response.json()
    except ValueError:
        if owns_client and isinstance(client, httpx.Client):
            client.close()
        return LinkedInImageUploadResult(
            image_urn=None,
            error_code="linkedin_publish_image_upload_failed",
            http_status=init_response.status_code,
            retryable=True,
        )

    value = payload.get("value") if isinstance(payload, dict) else None
    upload_url = value.get("uploadUrl") if isinstance(value, dict) else None
    image_urn = value.get("image") if isinstance(value, dict) else None
    if (
        not isinstance(upload_url, str)
        or not upload_url.strip()
        or not isinstance(image_urn, str)
        or not image_urn.strip()
    ):
        if owns_client and isinstance(client, httpx.Client):
            client.close()
        return LinkedInImageUploadResult(
            image_urn=None,
            error_code="linkedin_publish_image_upload_failed",
            http_status=init_response.status_code,
            retryable=True,
        )

    try:
        upload_response = client.put(
            upload_url,
            content=image_bytes,
            headers={
                "Authorization": f"Bearer {settings.access_token}",
                "Content-Type": "application/octet-stream",
            },
        )
    except httpx.HTTPError:
        if owns_client and isinstance(client, httpx.Client):
            client.close()
        return LinkedInImageUploadResult(
            image_urn=None,
            error_code="linkedin_publish_image_upload_failed",
            http_status=None,
            retryable=True,
        )
    finally:
        if owns_client and isinstance(client, httpx.Client):
            client.close()

    if 200 <= upload_response.status_code < 300:
        return LinkedInImageUploadResult(
            image_urn=image_urn,
            error_code=None,
            http_status=upload_response.status_code,
            retryable=False,
        )

    error_code, retryable = _map_http_status(upload_response.status_code)
    return LinkedInImageUploadResult(
        image_urn=None,
        error_code=(
            "linkedin_publish_image_upload_failed"
            if error_code == "linkedin_publish_api_error"
            else error_code
        ),
        http_status=upload_response.status_code,
        retryable=retryable,
    )


def create_member_article_post(
    settings: LinkedInPublicationSettings,
    *,
    commentary: str,
    source_url: str,
    title: str,
    description: str,
    thumbnail_urn: str,
    client: HttpClientProtocol | None = None,
) -> LinkedInPostResult:
    """Create a personal-profile article post with an explicit thumbnail."""
    payload = build_article_post_payload(
        member_urn=settings.member_urn,
        commentary=commentary,
        source_url=source_url,
        title=title,
        description=description,
        thumbnail_urn=thumbnail_urn,
    )
    return _post_payload(
        settings,
        payload=payload,
        client=client,
        provider="linkedin_rest_posts_article",
    )
