"""Effective X publication control and operator mutations."""

from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any, Mapping

from silverman_blog_linkedin.x_publication_config import ENV_X_PUBLICATION_ENABLED, _bool
from silverman_blog_linkedin.x_publication_control_store import (
    CONCURRENT_UPDATE,
    STORE_UNAVAILABLE,
    get_x_publication_control_store,
)
from silverman_blog_linkedin.run_metadata import utc_now_iso

DISABLED_ERROR = "x_publication_disabled"


@dataclass(frozen=True)
class XPublicationControlSnapshot:
    enabled: bool
    source: str
    updated_at_utc: str | None = None
    updated_by: str | None = None
    reason: str | None = None
    row_version: int | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "enabled": self.enabled,
            "source": self.source,
            "updated_at_utc": self.updated_at_utc,
            "updated_by": self.updated_by,
            "reason": self.reason,
            "row_version": self.row_version,
        }


def load_x_publication_control(
    *, environ: Mapping[str, str] | None = None,
) -> XPublicationControlSnapshot:
    env = os.environ if environ is None else environ
    row, errors = get_x_publication_control_store().load()
    if errors:
        return XPublicationControlSnapshot(False, "store_error", reason=errors[0])
    if row is None:
        return XPublicationControlSnapshot(
            _bool(env.get(ENV_X_PUBLICATION_ENABLED)),
            "environment",
        )
    return XPublicationControlSnapshot(
        bool(row.get("enabled")),
        "database",
        row.get("updated_at_utc"),
        row.get("updated_by"),
        row.get("reason"),
        int(row["row_version"]) if row.get("row_version") is not None else None,
    )


def save_x_publication_control(
    *,
    enabled: bool,
    actor: str,
    reason: str | None,
    expected_row_version: int | None,
    confirmation: str | None,
    environ: Mapping[str, str] | None = None,
) -> tuple[XPublicationControlSnapshot | None, list[dict[str, str]]]:
    if enabled and confirmation != "ENABLE_X_PUBLICATION":
        return None, [{"field": "confirmation", "code": "x_enable_confirmation_required", "message": "confirmation must equal ENABLE_X_PUBLICATION"}]
    if not isinstance(actor, str) or not actor.strip():
        actor = "operator"
    errors = get_x_publication_control_store().save(
        {
            "enabled": bool(enabled),
            "updated_at_utc": utc_now_iso(),
            "updated_by": actor.strip()[:200],
            "reason": reason.strip()[:500] if isinstance(reason, str) and reason.strip() else None,
        },
        expected_row_version=expected_row_version,
    )
    if errors:
        code = errors[0]
        if code == CONCURRENT_UPDATE:
            return None, [{"field": "row_version", "code": code, "message": "control changed concurrently; reload and retry"}]
        return None, [{"field": "_store", "code": code or STORE_UNAVAILABLE, "message": "control store write failed"}]
    return load_x_publication_control(environ=environ), []
