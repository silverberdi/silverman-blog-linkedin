"""Configuration for Buffer-backed X publication."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Mapping

from silverman_blog_linkedin.buffer_client import BUFFER_GRAPHQL_URL

ENV_X_PUBLICATION_ENABLED = "SILVERMAN_X_PUBLICATION_ENABLED"
ENV_X_PROVIDER = "SILVERMAN_X_PROVIDER"
ENV_BUFFER_API_KEY = "SILVERMAN_BUFFER_API_KEY"
ENV_BUFFER_X_CHANNEL_ID = "SILVERMAN_BUFFER_X_CHANNEL_ID"
ENV_BUFFER_API_URL = "SILVERMAN_BUFFER_API_URL"


@dataclass(frozen=True)
class XPublicationSettings:
    publication_enabled: bool
    provider: str
    buffer_api_key: str
    buffer_x_channel_id: str
    buffer_api_url: str


@dataclass(frozen=True)
class XPublicationSettingsLoadResult:
    settings: XPublicationSettings
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


def _bool(value: str | None) -> bool:
    return (value or "").strip().lower() in {"1", "true", "yes", "on"}


def load_x_publication_settings(
    environ: Mapping[str, str] | None = None,
) -> XPublicationSettingsLoadResult:
    env = environ or {}
    publication_enabled = _bool(env.get(ENV_X_PUBLICATION_ENABLED))
    provider = (env.get(ENV_X_PROVIDER) or "buffer").strip().lower()
    buffer_api_key = (env.get(ENV_BUFFER_API_KEY) or "").strip()
    buffer_x_channel_id = (env.get(ENV_BUFFER_X_CHANNEL_ID) or "").strip()
    buffer_api_url = (env.get(ENV_BUFFER_API_URL) or BUFFER_GRAPHQL_URL).strip()

    errors: list[str] = []
    if provider != "buffer":
        errors.append("x_provider_unsupported")
    if publication_enabled:
        if not buffer_api_key:
            errors.append("x_buffer_api_key_missing")
        if not buffer_x_channel_id:
            errors.append("x_buffer_channel_missing")
        if not buffer_api_url:
            errors.append("x_buffer_api_url_missing")

    return XPublicationSettingsLoadResult(
        settings=XPublicationSettings(
            publication_enabled=publication_enabled,
            provider=provider,
            buffer_api_key=buffer_api_key,
            buffer_x_channel_id=buffer_x_channel_id,
            buffer_api_url=buffer_api_url,
        ),
        errors=errors,
    )
