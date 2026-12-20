"""Durable vocabulary and policy primitives for AI derivative generation work.

This module is intentionally side-effect free. Persistence and HTTP adapters can
use these primitives without coupling queue state to a provider or publication.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from enum import StrEnum
import json
from pathlib import Path
from typing import Final


class DerivativeQueueState(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    RETRYABLE_FAILED = "retryable_failed"
    FAILED = "failed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    ACKNOWLEDGED = "acknowledged"


class DerivativeFailureClass(StrEnum):
    EMPTY_RESPONSE = "empty_response"
    TIMEOUT = "timeout"
    UNAVAILABLE = "unavailable"
    RATE_LIMIT = "rate_limit"
    AUTH_CONFIG = "auth_config"
    INSUFFICIENT_BALANCE = "insufficient_balance"
    INVALID_REQUEST = "invalid_request"
    UNKNOWN = "unknown"


RECOVERABLE_FAILURES: Final[frozenset[DerivativeFailureClass]] = frozenset(
    {
        DerivativeFailureClass.EMPTY_RESPONSE,
        DerivativeFailureClass.TIMEOUT,
        DerivativeFailureClass.UNAVAILABLE,
        DerivativeFailureClass.RATE_LIMIT,
    }
)


@dataclass(frozen=True, slots=True)
class DerivativeQueueItem:
    """One independently retryable derivative unit.

    ``artifact_id`` is the stable identity proof used to preserve successful
    partial work. It is never a publication identifier and retrying this item
    must not republish the blog or social channels.
    """

    queue_id: str
    article_id: str
    campaign_id: str
    derivative_kind: str
    artifact_id: str
    state: DerivativeQueueState = DerivativeQueueState.PENDING
    failure_class: DerivativeFailureClass | None = None
    attempts: int = 0
    max_attempts: int = 3
    next_retry_at_utc: str | None = None
    diagnostics: str | None = None

    def transition(self, state: DerivativeQueueState, **changes: object) -> "DerivativeQueueItem":
        if state is DerivativeQueueState.RETRYABLE_FAILED and not self.can_retry:
            raise ValueError("retry budget exhausted")
        if state is DerivativeQueueState.COMPLETED and not self.artifact_id:
            raise ValueError("completed derivative requires artifact identity")
        return replace(self, state=state, **changes)

    @property
    def can_retry(self) -> bool:
        return self.attempts < self.max_attempts and self.failure_class in RECOVERABLE_FAILURES


def classify_derivative_failure(error_code: str | None, message: str | None = None) -> DerivativeFailureClass:
    """Map provider/runtime signals to a stable operator-facing class."""

    haystack = f"{error_code or ''} {message or ''}".lower()
    if "empty" in haystack:
        return DerivativeFailureClass.EMPTY_RESPONSE
    if "timeout" in haystack or "timed out" in haystack:
        return DerivativeFailureClass.TIMEOUT
    if "rate" in haystack or "429" in haystack:
        return DerivativeFailureClass.RATE_LIMIT
    if "unavailable" in haystack or "503" in haystack:
        return DerivativeFailureClass.UNAVAILABLE
    if "balance" in haystack or "quota" in haystack:
        return DerivativeFailureClass.INSUFFICIENT_BALANCE
    if "auth" in haystack or "api key" in haystack or "config" in haystack:
        return DerivativeFailureClass.AUTH_CONFIG
    if "invalid" in haystack or "400" in haystack:
        return DerivativeFailureClass.INVALID_REQUEST
    return DerivativeFailureClass.UNKNOWN


def bounded_retry_delay_seconds(attempt: int) -> int:
    """Return capped exponential backoff (30s, 60s, 120s, then 5m max)."""

    if attempt < 1:
        raise ValueError("attempt must be positive")
    return min(300, 30 * (2 ** (attempt - 1)))


class DerivativeQueueStore:
    """Small atomic JSON store for queue state owned by the worker."""

    def __init__(self, path: Path):
        self.path = path

    def list(self) -> list[DerivativeQueueItem]:
        if not self.path.exists():
            return []
        raw = json.loads(self.path.read_text(encoding="utf-8"))
        return [
            DerivativeQueueItem(
                **{
                    **entry,
                    "state": DerivativeQueueState(entry["state"]),
                    "failure_class": (
                        DerivativeFailureClass(entry["failure_class"])
                        if entry.get("failure_class")
                        else None
                    ),
                }
            )
            for entry in raw.get("items", [])
        ]

    def get(self, queue_id: str) -> DerivativeQueueItem | None:
        return next((item for item in self.list() if item.queue_id == queue_id), None)

    def upsert(self, item: DerivativeQueueItem) -> DerivativeQueueItem:
        items = {entry.queue_id: entry for entry in self.list()}
        items[item.queue_id] = item
        self.path.parent.mkdir(parents=True, exist_ok=True)
        temp = self.path.with_suffix(self.path.suffix + ".tmp")
        temp.write_text(
            json.dumps(
                {"items": [entry.__dict__ if hasattr(entry, "__dict__") else {
                    "queue_id": entry.queue_id,
                    "article_id": entry.article_id,
                    "campaign_id": entry.campaign_id,
                    "derivative_kind": entry.derivative_kind,
                    "artifact_id": entry.artifact_id,
                    "state": entry.state.value,
                    "failure_class": entry.failure_class.value if entry.failure_class else None,
                    "attempts": entry.attempts,
                    "max_attempts": entry.max_attempts,
                    "next_retry_at_utc": entry.next_retry_at_utc,
                    "diagnostics": entry.diagnostics,
                } for entry in items.values()]},
                indent=2,
                sort_keys=True,
            )
            + "\n",
            encoding="utf-8",
        )
        temp.replace(self.path)
        return item
