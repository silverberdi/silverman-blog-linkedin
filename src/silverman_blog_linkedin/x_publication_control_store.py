"""Persisted operator control for X publication."""

from __future__ import annotations

import os
import threading
from copy import deepcopy
from typing import Any, Protocol

from silverman_blog_linkedin.editorial_calendar_store import (
    CANONICAL_DATABASE_NAME,
    ENV_CALENDAR_DATABASE_URL,
    MEMORY_URL_PREFIX,
)
from silverman_blog_linkedin.run_metadata import utc_now_iso

CONTROL_ID = "x_publication_control"
STORE_UNAVAILABLE = "x_publication_control_store_unavailable"
CONCURRENT_UPDATE = "x_publication_control_concurrent_update"

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS x_publication_control (
    control_id TEXT PRIMARY KEY,
    enabled BOOLEAN NOT NULL,
    updated_at_utc TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    reason TEXT,
    row_version BIGINT NOT NULL DEFAULT 0
);
"""


class XPublicationControlStore(Protocol):
    def ensure_schema(self) -> None: ...
    def load(self) -> tuple[dict[str, Any] | None, list[str]]: ...
    def save(self, document: dict[str, Any], *, expected_row_version: int | None) -> list[str]: ...


class MemoryXPublicationControlStore:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._row: dict[str, Any] | None = None

    def ensure_schema(self) -> None:
        return None

    def load(self) -> tuple[dict[str, Any] | None, list[str]]:
        with self._lock:
            return (deepcopy(self._row), []) if self._row is not None else (None, [])

    def save(self, document: dict[str, Any], *, expected_row_version: int | None) -> list[str]:
        with self._lock:
            current = int(self._row["row_version"]) if self._row else None
            if expected_row_version is not None and (
                (current is None and expected_row_version != 0)
                or (current is not None and expected_row_version != current)
            ):
                return [CONCURRENT_UPDATE]
            next_version = 1 if current is None else current + 1
            self._row = {
                "control_id": CONTROL_ID,
                "enabled": bool(document["enabled"]),
                "updated_at_utc": document.get("updated_at_utc") or utc_now_iso(),
                "updated_by": str(document.get("updated_by") or "operator"),
                "reason": document.get("reason"),
                "row_version": next_version,
            }
        return []

    def clear(self) -> None:
        with self._lock:
            self._row = None


class PostgresXPublicationControlStore:
    def __init__(self, database_url: str) -> None:
        path = database_url.rsplit("/", 1)[-1].split("?", 1)[0]
        if path != CANONICAL_DATABASE_NAME:
            raise ValueError(f"{ENV_CALENDAR_DATABASE_URL} must target {CANONICAL_DATABASE_NAME!r}")
        self._database_url = database_url

    def _connect(self):
        import psycopg
        return psycopg.connect(self._database_url)

    def ensure_schema(self) -> None:
        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute(SCHEMA_SQL)
            conn.commit()

    def load(self) -> tuple[dict[str, Any] | None, list[str]]:
        try:
            self.ensure_schema()
            with self._connect() as conn, conn.cursor() as cur:
                cur.execute(
                    "SELECT enabled, updated_at_utc, updated_by, reason, row_version "
                    "FROM x_publication_control WHERE control_id = %s",
                    (CONTROL_ID,),
                )
                row = cur.fetchone()
                if row is None:
                    return None, []
                return {
                    "control_id": CONTROL_ID,
                    "enabled": bool(row[0]),
                    "updated_at_utc": row[1],
                    "updated_by": row[2],
                    "reason": row[3],
                    "row_version": int(row[4]),
                }, []
        except Exception:
            return None, [STORE_UNAVAILABLE]

    def save(self, document: dict[str, Any], *, expected_row_version: int | None) -> list[str]:
        try:
            self.ensure_schema()
            with self._connect() as conn, conn.cursor() as cur:
                cur.execute(
                    "SELECT row_version FROM x_publication_control "
                    "WHERE control_id = %s FOR UPDATE", (CONTROL_ID,)
                )
                row = cur.fetchone()
                current = int(row[0]) if row else None
                if expected_row_version is not None and (
                    (current is None and expected_row_version != 0)
                    or (current is not None and expected_row_version != current)
                ):
                    return [CONCURRENT_UPDATE]
                next_version = 1 if current is None else current + 1
                cur.execute(
                    """INSERT INTO x_publication_control
                       (control_id, enabled, updated_at_utc, updated_by, reason, row_version)
                       VALUES (%s, %s, %s, %s, %s, %s)
                       ON CONFLICT (control_id) DO UPDATE SET
                         enabled = EXCLUDED.enabled,
                         updated_at_utc = EXCLUDED.updated_at_utc,
                         updated_by = EXCLUDED.updated_by,
                         reason = EXCLUDED.reason,
                         row_version = EXCLUDED.row_version""",
                    (CONTROL_ID, bool(document["enabled"]), document.get("updated_at_utc") or utc_now_iso(),
                     str(document.get("updated_by") or "operator"), document.get("reason"), next_version),
                )
            conn.commit()
            return []
        except Exception:
            return [STORE_UNAVAILABLE]


_store: XPublicationControlStore | None = None
_store_lock = threading.RLock()


def reset_x_publication_control_store_for_tests(store: XPublicationControlStore | None = None) -> None:
    global _store
    with _store_lock:
        _store = store


def get_x_publication_control_store() -> XPublicationControlStore:
    global _store
    with _store_lock:
        if _store is not None:
            return _store
        raw = os.environ.get(ENV_CALENDAR_DATABASE_URL, "").strip()
        _store = MemoryXPublicationControlStore() if not raw or raw.startswith(MEMORY_URL_PREFIX) else PostgresXPublicationControlStore(raw)
        return _store
