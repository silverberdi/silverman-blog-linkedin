"""Authenticated article administration operations for Authority Manager."""

from __future__ import annotations

import hashlib
import json
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from silverman_blog_linkedin.editorial_calendar_plan import (
    calendar_fingerprint,
    load_calendar,
    save_calendar_atomic,
    validate_canonical_utc_timestamp,
)
from silverman_blog_linkedin.editorial_calendar_schedule_update import update_editorial_calendar_item_schedule
from silverman_blog_linkedin.linkedin_distribution_schedule import schedule_linkedin_distribution
from silverman_blog_linkedin.file_reader import normalize_relative_path, read_blog_post_file
from silverman_blog_linkedin.run_metadata import utc_now_iso


def _campaign_path(base_path: Path, campaign_id: str) -> Path:
    safe = campaign_id.strip()
    if not safe or "/" in safe or "\\" in safe or safe in {".", ".."}:
        raise ValueError("invalid_campaign_id")
    candidate = (base_path / "metadata" / "campaigns" / f"{safe}.json").resolve()
    parent = (base_path / "metadata" / "campaigns").resolve()
    candidate.relative_to(parent)
    return candidate


def _load_campaign(base_path: Path, campaign_id: str) -> tuple[Path, dict[str, Any]]:
    path = _campaign_path(base_path, campaign_id)
    if not path.exists():
        raise FileNotFoundError("article_not_found")
    document = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(document, dict):
        raise ValueError("campaign_invalid")
    return path, document


def _source_path(base_path: Path, campaign: dict[str, Any]) -> str | None:
    for key in ("source_relative_path", "processed_source_relative_path", "original_source_relative_path"):
        value = campaign.get(key)
        if isinstance(value, str) and value.strip().endswith(".md"):
            return normalize_relative_path(value)
    return None


def _title(markdown: str | None, campaign: dict[str, Any]) -> str:
    if markdown:
        for line in markdown.splitlines():
            if line.startswith("# "):
                return line[2:].strip()
    return str(campaign.get("title") or campaign.get("source_slug") or campaign.get("campaign_id") or "Artículo")


def get_article_detail(base_path: Path, campaign_id: str) -> dict[str, Any]:
    _, campaign = _load_campaign(base_path, campaign_id)
    relative = _source_path(base_path, campaign)
    result = read_blog_post_file(base_path, relative) if relative else None
    if result is not None and result.errors:
        # Processed sources are outside the upload reader's allowed prefixes; read
        # them only after the campaign has supplied the relative path and confines it.
        candidate = (base_path / relative).resolve()
        candidate.relative_to(base_path.resolve())
        if not candidate.exists():
            raise FileNotFoundError("article_content_not_found")
        content = candidate.read_text(encoding="utf-8")
        digest = hashlib.sha256(content.encode("utf-8")).hexdigest()
    elif result is not None:
        content = result.markdown_content or ""
        digest = result.content_sha256 or hashlib.sha256(content.encode("utf-8")).hexdigest()
    else:
        content = ""
        digest = str(campaign.get("source_content_sha256") or "")
    return {
        "status": "ok",
        "campaign_id": campaign_id,
        "title": _title(content, campaign),
        "markdown_content": content,
        "source_relative_path": relative,
        "content_sha256": digest,
        "version": digest,
        "created_at": campaign.get("created_at") or campaign.get("updated_at"),
        "flow_type": "flow_b" if str(campaign.get("flow", "")).lower() == "flow_b" else "flow_a",
        "capabilities": _campaign_capabilities(campaign),
    }


def update_article_content(
    base_path: Path,
    *,
    campaign_id: str,
    markdown_content: str,
    expected_version: str,
    actor: str = "operator",
) -> dict[str, Any]:
    if not markdown_content.strip():
        return {"status": "failed", "errors": ["article_content_empty"]}
    detail = get_article_detail(base_path, campaign_id)
    actual = str(detail.get("version") or "")
    if expected_version and expected_version != actual:
        return {"status": "failed", "errors": ["article_concurrent_update"], "version": actual}
    relative = detail.get("source_relative_path")
    if not isinstance(relative, str):
        return {"status": "failed", "errors": ["article_source_not_editable"]}
    candidate = (base_path / relative).resolve()
    candidate.relative_to(base_path.resolve())
    candidate.write_text(markdown_content, encoding="utf-8")
    path, campaign = _load_campaign(base_path, campaign_id)
    now = utc_now_iso()
    campaign["updated_at"] = now
    campaign["source_content_sha256"] = hashlib.sha256(markdown_content.encode("utf-8")).hexdigest()
    campaign.setdefault("editorial_audit", []).append({"action": "content_updated", "at_utc": now, "actor": actor})
    path.write_text(json.dumps(campaign, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return get_article_detail(base_path, campaign_id) | {"status": "updated"}


def delete_article(base_path: Path, *, campaign_id: str, confirmation: bool, idempotency_key: str | None = None) -> dict[str, Any]:
    if not confirmation:
        return {"status": "failed", "errors": ["article_delete_confirmation_required"]}
    path, campaign = _load_campaign(base_path, campaign_id)
    if campaign.get("state") == "deleted":
        return {"status": "idempotent", "campaign_id": campaign_id}
    now = utc_now_iso()
    campaign["state"] = "deleted"
    campaign["updated_at"] = now
    campaign["deleted_at"] = now
    campaign["deleted_by"] = "operator"
    source_status = campaign.get("source_file_status")
    if isinstance(source_status, dict) and source_status.get("location") in {"ready", "queued"}:
        source_status["location"] = "deleted"
        source_status["execution_state"] = "idle"
    campaign["editorial_audit"] = [*campaign.get("editorial_audit", []), {"action": "article_deleted", "at_utc": now, "idempotency_key": idempotency_key}]
    path.write_text(json.dumps(campaign, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return {"status": "deleted", "campaign_id": campaign_id}


def _status(state: str, *, failed: bool = False, completed: bool = False) -> str:
    if failed or state in {"error", "validation_failed"}:
        return "failed"
    if completed or state in {"flow_a_complete", "blog_published", "distribution_complete"}:
        return "completed"
    return "pending"


def _capability(allowed: bool, reason: str) -> dict[str, Any]:
    return {"allowed": allowed, "reason": reason}


def _campaign_capabilities(campaign: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """Derive operator actions from durable campaign state without mutation."""
    state = str(campaign.get("state") or "unknown")
    variants = campaign.get("variants") if isinstance(campaign.get("variants"), list) else []
    package = campaign.get("linkedin_package") if isinstance(campaign.get("linkedin_package"), dict) else {}
    package_ids = package.get("variant_ids") if isinstance(package.get("variant_ids"), list) else []
    package_ready = bool(package_ids)
    eligible = [v for v in variants if isinstance(v, dict) and v.get("publish_state") in {"pending", "queued", "scheduled"}]
    published = [v for v in variants if isinstance(v, dict) and v.get("publish_state") in {"published", "completed"}]
    fully_published = bool(package_ids) and len(published) >= len(package_ids)
    terminal = state in {"deleted", "error", "validation_failed"}
    schedule_states = {"derivatives_generated", "distribution_scheduled", "flow_a_complete"}

    def reason(default: str) -> str:
        if terminal:
            return "article_deleted_or_failed"
        if not package_ready:
            return "package_required"
        if fully_published:
            return "campaign_fully_published"
        if not eligible:
            return "no_schedulable_variants"
        return default

    return {
        "generate_package": _capability(not terminal and not package_ready, "article_deleted_or_failed" if terminal else "package_already_generated" if package_ready else "ready"),
        "schedule": _capability(not terminal and package_ready and bool(eligible) and not fully_published and state in schedule_states, reason("campaign_not_schedulable")),
        "reschedule": _capability(not terminal and package_ready and bool(eligible) and not fully_published and state in {"distribution_scheduled", "flow_a_complete"}, reason("campaign_not_reschedulable")),
        "edit": _capability(not terminal, "article_deleted_or_failed" if terminal else "ready"),
        "publish": _capability(not terminal and package_ready and bool(eligible) and not fully_published, reason("ready")),
    }


def get_campaign_action_capabilities(base_path: Path, campaign_id: str) -> dict[str, dict[str, Any]]:
    _, campaign = _load_campaign(base_path, campaign_id)
    return _campaign_capabilities(campaign)


def get_article_projection(base_path: Path) -> dict[str, Any]:
    index = []
    directory = base_path / "metadata" / "campaigns"
    for path in sorted(directory.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True) if directory.is_dir() else []:
        try:
            campaign = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(campaign, dict) or campaign.get("state") == "deleted":
                continue
            cid = str(campaign.get("campaign_id") or path.stem)
            state = str(campaign.get("state") or "unknown")
            flow = "flow_b" if campaign.get("flow") == "flow_b" else "flow_a"
            blog_publish = campaign.get("blog_publish") if isinstance(campaign.get("blog_publish"), dict) else {}
            blog_publish_status = str(blog_publish.get("status") or "").lower()
            variants = campaign.get("variants") if isinstance(campaign.get("variants"), list) else []
            linkedin_package = campaign.get("linkedin_package") if isinstance(campaign.get("linkedin_package"), dict) else {}
            package_variant_ids = linkedin_package.get("variant_ids") if isinstance(linkedin_package.get("variant_ids"), list) else []
            linkedin_package_ready = len(package_variant_ids) > 0
            linkedin_failed = any(isinstance(v, dict) and v.get("publish_state") in {"failed", "blocked"} for v in variants)
            linkedin_published_count = sum(
                1 for v in variants
                if isinstance(v, dict) and v.get("publish_state") in {"published", "completed"}
            )
            linkedin_total_count = len(package_variant_ids) or len(variants)
            linkedin_done = linkedin_total_count > 0 and linkedin_published_count >= linkedin_total_count
            linkedin_in_progress = 0 < linkedin_published_count < linkedin_total_count
            linkedin_channel_status = (
                "completed" if linkedin_done
                else "in_progress" if linkedin_in_progress
                else "failed" if linkedin_failed
                else "pending"
            )
            blog_done = blog_publish_status in {"published", "completed", "already_published", "reconciled"}
            index.append({
                "campaign_id": cid,
                "title": campaign.get("title") or campaign.get("source_slug") or cid,
                "created_at": campaign.get("created_at") or campaign.get("updated_at"),
                "flow_type": flow,
                "state": state,
                "channel_status": {"blog": _status(state, failed=state in {"error", "validation_failed"}, completed=blog_done or state in {"blog_published", "flow_a_complete", "distribution_complete"}), "linkedin": linkedin_channel_status, "x": "not_operational"},
                "linkedin_package_ready": linkedin_package_ready,
                "linkedin_variant_count": len(package_variant_ids),
                "linkedin_published_count": linkedin_published_count,
                "linkedin_total_count": linkedin_total_count,
                "source_relative_path": _source_path(base_path, campaign),
                "capabilities": _campaign_capabilities(campaign),
            })
        except (OSError, ValueError, json.JSONDecodeError):
            continue
    return {"status": "ok", "articles": index, "campaigns": index}


def schedule_article(
    base_path: Path,
    *,
    campaign_id: str,
    blog_at_utc: str | None,
    linkedin_at_utc: str | None = None,
    dry_run: bool = False,
    expected_version: str | None = None,
    strategy: str | None = None,
) -> dict[str, Any]:
    try:
        path, campaign = _load_campaign(base_path, campaign_id)
    except (FileNotFoundError, ValueError) as exc:
        return {"status": "failed", "errors": [str(exc)]}
    fallback_blog = False
    if blog_at_utc:
        blog = validate_canonical_utc_timestamp(blog_at_utc)
    else:
        published = campaign.get("blog_publish") if isinstance(campaign.get("blog_publish"), dict) else {}
        blog = validate_canonical_utc_timestamp(str(published.get("published_at_utc") or campaign.get("created_at") or ""))
        fallback_blog = True
    linkedin = validate_canonical_utc_timestamp(linkedin_at_utc) if linkedin_at_utc else None
    if linkedin and not fallback_blog and linkedin < blog:
        return {"status": "failed", "errors": ["linkedin_before_blog"]}
    now = datetime.now(timezone.utc)
    if (not fallback_blog and datetime.fromisoformat(blog.replace("Z", "+00:00")) <= now) or (linkedin and datetime.fromisoformat(linkedin.replace("Z", "+00:00")) <= now):
        return {"status": "failed", "errors": ["article_schedule_time_invalid"]}
    current_version = str(campaign.get("updated_at") or campaign.get("created_at") or "")
    if expected_version and expected_version != current_version:
        return {"status": "failed", "errors": ["article_schedule_concurrent_update"], "version": current_version}
    variants = campaign.get("variants") if isinstance(campaign.get("variants"), list) else []
    if linkedin:
        schedulable_variants = [
            variant
            for variant in variants
            if isinstance(variant, dict)
            and variant.get("publish_state") in {"pending", "queued", "scheduled"}
        ]
        if not schedulable_variants:
            return {"status": "failed", "errors": ["linkedin_package_required"]}
    if dry_run and linkedin:
        preview = schedule_linkedin_distribution(
            base_path,
            campaign_id=campaign_id,
            start_at_utc=linkedin,
            timezone="UTC",
            strategy=strategy,
            dry_run=True,
        )
        if preview.status == "failed":
            return {"status": "failed", "errors": list(preview.errors)}
        return {
            "status": "preview",
            "campaign_id": campaign_id,
            "blog_at_utc": blog,
            "linkedin_at_utc": linkedin,
            "variant_schedules": preview.variant_schedules,
            "distribution": preview.distribution,
            "capabilities": _campaign_capabilities(campaign),
        }
    if not dry_run:
        campaign.setdefault("blog_publish", {})["scheduled_at_utc"] = blog
        if linkedin:
            distribution_scheduled = False
            if campaign.get("state") in {"derivatives_generated", "distribution_scheduled", "flow_a_complete"}:
                linkedin_result = schedule_linkedin_distribution(
                    base_path,
                    campaign_id=campaign_id,
                    start_at_utc=linkedin,
                    timezone="UTC",
                    strategy=strategy,
                    allow_flow_a_complete_reschedule=(campaign.get("state") == "flow_a_complete"),
                )
                if getattr(linkedin_result, "status", None) == "failed":
                    return {"status": "failed", "errors": list(getattr(linkedin_result, "errors", []) or ["linkedin_schedule_failed"])}
                _, campaign = _load_campaign(base_path, campaign_id)
                distribution_scheduled = True
            if not distribution_scheduled:
                for variant in variants:
                    if isinstance(variant, dict) and variant.get("publish_state") in {"pending", "queued", "scheduled"}:
                        variant["scheduled_at_utc"] = linkedin
            campaign.setdefault("linkedin_distribution", {})["operator_scheduled_at_utc"] = linkedin
        campaign["updated_at"] = utc_now_iso()
        path.write_text(json.dumps(campaign, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        # Never report success from an in-memory object alone.  A concurrent
        # writer, a stale mount, or a partial filesystem write must surface as
        # a failed mutation before the operator can trust the calendar.
        try:
            persisted_path, persisted_campaign = _load_campaign(base_path, campaign_id)
        except (FileNotFoundError, ValueError):
            return {"status": "failed", "errors": ["article_schedule_persistence_mismatch"]}
        persisted_distribution = persisted_campaign.get("linkedin_distribution") if isinstance(persisted_campaign.get("linkedin_distribution"), dict) else {}
        persisted_variants = persisted_campaign.get("variants") if isinstance(persisted_campaign.get("variants"), list) else []
        persisted_times = {
            item.get("scheduled_at_utc")
            for item in persisted_variants
            if isinstance(item, dict) and item.get("scheduled_at_utc")
        }
        expected_times = {
            item.get("scheduled_at_utc")
            for item in campaign.get("variants", [])
            if isinstance(item, dict) and item.get("scheduled_at_utc")
        }
        if (
            persisted_path != path
            or persisted_distribution.get("operator_scheduled_at_utc") != linkedin
            or expected_times != persisted_times
            or (linkedin and len(persisted_times) == 0)
        ):
            return {"status": "failed", "errors": ["article_schedule_persistence_mismatch"]}
    distribution = campaign.get("linkedin_distribution") if isinstance(campaign.get("linkedin_distribution"), dict) else {}
    schedules = [
        {
            "variant": item.get("variant"),
            "scheduled_at_utc": item.get("scheduled_at_utc"),
            "local_scheduled_at": item.get("local_scheduled_at"),
        }
        for item in (campaign.get("variants") if isinstance(campaign.get("variants"), list) else [])
        if isinstance(item, dict) and item.get("scheduled_at_utc")
    ]
    return {"status": "preview" if dry_run else "scheduled", "campaign_id": campaign_id, "blog_at_utc": blog, "linkedin_at_utc": linkedin, "variant_schedules": schedules, "distribution": distribution, "capabilities": _campaign_capabilities(campaign)}
