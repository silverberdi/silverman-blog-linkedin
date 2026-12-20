from __future__ import annotations

import httpx

from silverman_blog_linkedin.x_public_assets import (
    fetch_x_public_asset,
    upload_x_public_image,
)


def _minio_env() -> dict[str, str]:
    return {
        "SILVERMAN_X_PUBLIC_ASSET_BASE_URL": "https://x-assets.silverman.pro",
        "SILVERMAN_X_PUBLIC_ASSET_BUCKET": "silverman-x-public",
        "SILVERMAN_X_PUBLIC_ASSET_PREFIX": "x",
        "SILVERMAN_MINIO_BASE_URL": "http://minio:9000",
        "SILVERMAN_MINIO_ACCESS_KEY": "minio-access",
        "SILVERMAN_MINIO_SECRET_KEY": "minio-secret",
    }


def test_us117_upload_x_public_image_uses_dedicated_public_asset_url(monkeypatch):
    calls = []

    def fake_request(method, url, *, headers, content=b"", timeout):
        calls.append(
            {
                "method": method,
                "url": url,
                "headers": headers,
                "content": content,
                "timeout": timeout,
            }
        )
        return httpx.Response(200)

    monkeypatch.setattr("silverman_blog_linkedin.x_public_assets.httpx.request", fake_request)

    result = upload_x_public_image(
        campaign_id="flow-a-2026-08-05-example",
        x_post_id="angle-01-principle",
        png_bytes=b"png-bytes",
        environ=_minio_env(),
    )

    assert result.error_code is None
    assert result.object_path == "x/flow-a-2026-08-05-example/angle-01-principle.png"
    assert (
        result.public_url
        == "https://x-assets.silverman.pro/x/flow-a-2026-08-05-example/angle-01-principle.png"
    )
    assert calls[0]["method"] == "PUT"
    assert calls[0]["url"] == "http://minio:9000/silverman-x-public"
    assert calls[1]["method"] == "PUT"
    assert (
        calls[1]["url"]
        == "http://minio:9000/silverman-x-public/x/flow-a-2026-08-05-example/angle-01-principle.png"
    )
    assert "Authorization" in calls[1]["headers"]
    assert calls[1]["headers"]["Content-Type"] == "image/png"


def test_us117_upload_x_public_image_fails_closed_on_minio_dns_error(monkeypatch):
    def raise_dns_error(*args, **kwargs):
        raise httpx.ConnectError("temporary failure in name resolution")

    monkeypatch.setattr(
        "silverman_blog_linkedin.x_public_assets._signed_minio_request",
        raise_dns_error,
    )

    result = upload_x_public_image(
        campaign_id="campaign",
        x_post_id="angle-01-principle",
        png_bytes=b"png",
        environ=_minio_env(),
    )

    assert result.public_url is None
    assert result.error_code == "x_public_asset_bucket_failed"


def test_us117_fetch_x_public_asset_rejects_arbitrary_paths():
    try:
        fetch_x_public_asset("../secret.png", environ=_minio_env())
    except ValueError as exc:
        assert "invalid X public asset path" in str(exc)
    else:  # pragma: no cover - assertion guard.
        raise AssertionError("expected invalid public asset path")
