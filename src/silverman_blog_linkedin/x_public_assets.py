"""Public X image asset storage for Buffer-readable media URLs."""

from __future__ import annotations

import hashlib
import hmac
import os
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Mapping
from urllib.parse import quote, urlparse

import httpx

ENV_X_PUBLIC_ASSET_BASE_URL = "SILVERMAN_X_PUBLIC_ASSET_BASE_URL"
ENV_X_PUBLIC_ASSET_BUCKET = "SILVERMAN_X_PUBLIC_ASSET_BUCKET"
ENV_X_PUBLIC_ASSET_PREFIX = "SILVERMAN_X_PUBLIC_ASSET_PREFIX"
ENV_MINIO_BASE_URL = "SILVERMAN_MINIO_BASE_URL"
ENV_MINIO_REGION = "SILVERMAN_MINIO_REGION"
ENV_MINIO_ACCESS_KEY = "SILVERMAN_MINIO_ACCESS_KEY"
ENV_MINIO_SECRET_KEY = "SILVERMAN_MINIO_SECRET_KEY"

DEFAULT_X_PUBLIC_ASSET_BASE_URL = "https://x-assets.silverman.pro"
DEFAULT_X_PUBLIC_ASSET_BUCKET = "silverman-x-public"
DEFAULT_X_PUBLIC_ASSET_PREFIX = "x"
DEFAULT_MINIO_BASE_URL = "http://minio:9000"
DEFAULT_MINIO_REGION = "us-east-1"

X_PUBLIC_ASSET_CONFIG_INVALID = "x_public_asset_config_invalid"
X_PUBLIC_ASSET_UPLOAD_FAILED = "x_public_asset_upload_failed"
X_PUBLIC_ASSET_NOT_FOUND = "x_public_asset_not_found"
X_PUBLIC_ASSET_BUCKET_FAILED = "x_public_asset_bucket_failed"


@dataclass(frozen=True)
class XPublicAssetSettings:
    public_base_url: str
    bucket: str
    prefix: str
    minio_base_url: str
    minio_region: str
    access_key: str
    secret_key: str


@dataclass(frozen=True)
class XPublicAssetUploadResult:
    public_url: str | None
    object_path: str | None
    error_code: str | None = None
    http_status: int | None = None


def _env(environ: Mapping[str, str] | None, key: str) -> str:
    return (environ or os.environ).get(key, "").strip()


def load_x_public_asset_settings(
    environ: Mapping[str, str] | None = None,
) -> XPublicAssetSettings | None:
    access_key = (
        _env(environ, ENV_MINIO_ACCESS_KEY)
        or _env(environ, "MINIO_ACCESS_KEY")
        or _env(environ, "MINIO_ROOT_USER")
    )
    secret_key = (
        _env(environ, ENV_MINIO_SECRET_KEY)
        or _env(environ, "MINIO_SECRET_KEY")
        or _env(environ, "MINIO_ROOT_PASSWORD")
    )
    if not access_key or not secret_key:
        return None
    public_base_url = (
        _env(environ, ENV_X_PUBLIC_ASSET_BASE_URL) or DEFAULT_X_PUBLIC_ASSET_BASE_URL
    ).rstrip("/")
    minio_base_url = (_env(environ, ENV_MINIO_BASE_URL) or DEFAULT_MINIO_BASE_URL).rstrip("/")
    bucket = _env(environ, ENV_X_PUBLIC_ASSET_BUCKET) or DEFAULT_X_PUBLIC_ASSET_BUCKET
    prefix = (_env(environ, ENV_X_PUBLIC_ASSET_PREFIX) or DEFAULT_X_PUBLIC_ASSET_PREFIX).strip("/")
    region = _env(environ, ENV_MINIO_REGION) or DEFAULT_MINIO_REGION
    if not public_base_url.startswith("https://") or not bucket or not prefix:
        return None
    return XPublicAssetSettings(
        public_base_url=public_base_url,
        bucket=bucket,
        prefix=prefix,
        minio_base_url=minio_base_url,
        minio_region=region,
        access_key=access_key,
        secret_key=secret_key,
    )


def normalize_x_public_asset_object_path(campaign_id: str, x_post_id: str, *, prefix: str) -> str:
    if not _safe_identifier(campaign_id) or not _safe_identifier(x_post_id):
        raise ValueError("invalid X public asset path")
    clean_prefix = prefix.strip("/")
    return f"{clean_prefix}/{campaign_id}/{x_post_id}.png"


def x_public_asset_url(settings: XPublicAssetSettings, object_path: str) -> str:
    encoded = "/".join(quote(part, safe="") for part in object_path.split("/"))
    return f"{settings.public_base_url}/{encoded}"


def upload_x_public_image(
    *,
    campaign_id: str,
    x_post_id: str,
    png_bytes: bytes,
    environ: Mapping[str, str] | None = None,
    timeout: float = 20.0,
) -> XPublicAssetUploadResult:
    settings = load_x_public_asset_settings(environ)
    if settings is None:
        return XPublicAssetUploadResult(
            public_url=None,
            object_path=None,
            error_code=X_PUBLIC_ASSET_CONFIG_INVALID,
        )
    try:
        object_path = normalize_x_public_asset_object_path(
            campaign_id,
            x_post_id,
            prefix=settings.prefix,
        )
    except ValueError:
        return XPublicAssetUploadResult(
            public_url=None,
            object_path=None,
            error_code=X_PUBLIC_ASSET_CONFIG_INVALID,
        )
    try:
        bucket_response = _signed_minio_request(
            settings,
            method="PUT",
            object_path="",
            body=b"",
            timeout=timeout,
        )
    except httpx.HTTPError:
        return XPublicAssetUploadResult(
            public_url=None,
            object_path=object_path,
            error_code=X_PUBLIC_ASSET_BUCKET_FAILED,
        )
    if bucket_response.status_code not in {200, 409}:
        return XPublicAssetUploadResult(
            public_url=None,
            object_path=object_path,
            error_code=X_PUBLIC_ASSET_BUCKET_FAILED,
            http_status=bucket_response.status_code,
        )
    try:
        response = _signed_minio_request(
            settings,
            method="PUT",
            object_path=object_path,
            body=png_bytes,
            content_type="image/png",
            timeout=timeout,
        )
    except httpx.HTTPError:
        return XPublicAssetUploadResult(
            public_url=None,
            object_path=object_path,
            error_code=X_PUBLIC_ASSET_UPLOAD_FAILED,
        )
    if response.status_code < 200 or response.status_code >= 300:
        return XPublicAssetUploadResult(
            public_url=None,
            object_path=object_path,
            error_code=X_PUBLIC_ASSET_UPLOAD_FAILED,
            http_status=response.status_code,
        )
    return XPublicAssetUploadResult(
        public_url=x_public_asset_url(settings, object_path),
        object_path=object_path,
        http_status=response.status_code,
    )


def fetch_x_public_asset(
    object_path: str,
    *,
    method: str = "GET",
    environ: Mapping[str, str] | None = None,
    timeout: float = 10.0,
) -> httpx.Response:
    settings = load_x_public_asset_settings(environ)
    if settings is None:
        raise RuntimeError(X_PUBLIC_ASSET_CONFIG_INVALID)
    normalized = _normalize_public_request_path(object_path, prefix=settings.prefix)
    return _signed_minio_request(
        settings,
        method=method,
        object_path=normalized,
        timeout=timeout,
    )


def public_asset_path_from_local_image(relative_image_path: str) -> str | None:
    path = Path(relative_image_path)
    parts = path.parts
    if len(parts) >= 4 and parts[0] == "x-posts" and parts[1] == "generated":
        campaign_id = parts[2]
        filename = parts[3]
        if filename.endswith(".png"):
            x_post_id = filename[:-4]
            if _safe_identifier(campaign_id) and _safe_identifier(x_post_id):
                return f"{DEFAULT_X_PUBLIC_ASSET_PREFIX}/{campaign_id}/{x_post_id}.png"
    return None


def _normalize_public_request_path(object_path: str, *, prefix: str) -> str:
    clean = object_path.strip("/")
    parts = clean.split("/")
    if len(parts) != 3 or parts[0] != prefix.strip("/"):
        raise ValueError("invalid X public asset path")
    campaign_id, filename = parts[1], parts[2]
    if not filename.endswith(".png"):
        raise ValueError("invalid X public asset path")
    x_post_id = filename[:-4]
    if not _safe_identifier(campaign_id) or not _safe_identifier(x_post_id):
        raise ValueError("invalid X public asset path")
    return clean


def _safe_identifier(value: str) -> bool:
    return bool(value) and len(value) <= 180 and all(
        ch.isalnum() or ch in {"-", "_"} for ch in value
    )


def _signed_minio_request(
    settings: XPublicAssetSettings,
    *,
    method: str,
    object_path: str,
    body: bytes = b"",
    content_type: str | None = None,
    timeout: float,
) -> httpx.Response:
    endpoint = urlparse(settings.minio_base_url)
    encoded_path = "/".join(quote(part, safe="") for part in object_path.split("/"))
    encoded_bucket = quote(settings.bucket, safe="")
    canonical_uri = f"/{encoded_bucket}" if not encoded_path else f"/{encoded_bucket}/{encoded_path}"
    url = f"{settings.minio_base_url}{canonical_uri}"
    now = datetime.now(timezone.utc)
    amz_date = now.strftime("%Y%m%dT%H%M%SZ")
    date_stamp = now.strftime("%Y%m%d")
    payload_hash = hashlib.sha256(body).hexdigest()
    headers: dict[str, str] = {
        "host": endpoint.netloc,
        "x-amz-content-sha256": payload_hash,
        "x-amz-date": amz_date,
    }
    if content_type:
        headers["content-type"] = content_type
    signed_header_names = sorted(headers)
    canonical_headers = "".join(f"{name}:{headers[name]}\n" for name in signed_header_names)
    signed_headers = ";".join(signed_header_names)
    canonical_request = "\n".join(
        [
            method.upper(),
            canonical_uri,
            "",
            canonical_headers,
            signed_headers,
            payload_hash,
        ]
    )
    credential_scope = f"{date_stamp}/{settings.minio_region}/s3/aws4_request"
    string_to_sign = "\n".join(
        [
            "AWS4-HMAC-SHA256",
            amz_date,
            credential_scope,
            hashlib.sha256(canonical_request.encode("utf-8")).hexdigest(),
        ]
    )
    signature = _hmac(
        _signing_key(settings.secret_key, date_stamp, settings.minio_region, "s3"),
        string_to_sign,
    ).hex()
    request_headers = {key.title(): value for key, value in headers.items()}
    request_headers[
        "Authorization"
    ] = f"AWS4-HMAC-SHA256 Credential={settings.access_key}/{credential_scope}, SignedHeaders={signed_headers}, Signature={signature}"
    return httpx.request(method.upper(), url, headers=request_headers, content=body, timeout=timeout)


def _signing_key(secret_key: str, date_stamp: str, region: str, service: str) -> bytes:
    k_date = _hmac(f"AWS4{secret_key}".encode("utf-8"), date_stamp)
    k_region = _hmac(k_date, region)
    k_service = _hmac(k_region, service)
    return _hmac(k_service, "aws4_request")


def _hmac(key: bytes | str, value: str) -> bytes:
    if isinstance(key, str):
        key = key.encode("utf-8")
    return hmac.new(key, value.encode("utf-8"), hashlib.sha256).digest()
