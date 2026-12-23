"""Recover and persist LinkedIn article preview metadata before scheduling."""

from __future__ import annotations

from copy import deepcopy
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Mapping

from silverman_blog_linkedin.blog_image_generation import ensure_blog_image
from silverman_blog_linkedin.campaign_lifecycle import (
    resolve_campaign_source_paths,
    read_campaign_metadata,
    write_campaign_metadata,
)
from silverman_blog_linkedin.linkedin_article_preview import (
    ARTICLE_PREVIEW_AVAILABLE,
    LinkedInArticlePreviewMetadata,
    resolve_linkedin_article_preview,
)

PENDING_PREVIEW_STATES = frozenset({"pending", "queued"})
PREVIEW_REPAIR_IMAGE_FAILED = "linkedin_preview_repair_image_generation_failed"
PREVIEW_REPAIR_SOURCE_MISSING = "linkedin_preview_repair_source_missing"
PREVIEW_REPAIR_CAMPAIGN_NOT_FOUND = "linkedin_preview_repair_campaign_not_found"


@dataclass
class LinkedInPreviewRepairResult:
    status: str
    campaign_id: str
    dry_run: bool = False
    metadata_written: bool = False
    article_preview: dict[str, Any] | None = None
    repaired_variants: list[str] = field(default_factory=list)
    skipped_variants: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def _read_preview(
    base_path: Path,
    campaign: dict[str, Any],
    *,
    environ: Mapping[str, str] | None,
) -> tuple[str, str, LinkedInArticlePreviewMetadata] | None:
    source_relative, _image_relative = resolve_campaign_source_paths(campaign)
    source_public_url = campaign.get("source_public_url")
    if not source_relative or not isinstance(source_public_url, str) or not source_public_url:
        return None
    source_path = base_path / source_relative
    if not source_path.is_file():
        # Published Flow A sources may already have moved out of the editorial
        # mount. The public blog checkout remains the canonical read-only source
        # for preview metadata and its image asset.
        repo_raw = (environ or {}).get("SILVERMAN_GITHUB_PAGES_REPO_PATH", "").strip()
        public_slug = campaign.get("public_slug")
        if not repo_raw or not isinstance(public_slug, str) or not public_slug:
            return None
        posts_dir = Path(repo_raw).expanduser() / "_posts"
        candidates = sorted(posts_dir.glob(f"*-{public_slug}.md"))
        if not candidates:
            return None
        source_path = candidates[-1]
    markdown = source_path.read_text(encoding="utf-8")
    preview = resolve_linkedin_article_preview(
        markdown_content=markdown,
        campaign=campaign,
        source_public_url=source_public_url,
        environ=dict(environ or {}),
    )
    return source_relative, markdown, preview


def ensure_campaign_preview_available(
    base_path: Path,
    campaign: dict[str, Any],
    *,
    environ: Mapping[str, str] | None,
) -> tuple[dict[str, Any], LinkedInArticlePreviewMetadata, str | None]:
    """Resolve preview metadata, generating/reusing the canonical image when needed."""
    resolved = _read_preview(base_path, campaign, environ=environ)
    if resolved is None:
        return campaign, LinkedInArticlePreviewMetadata(
            status="missing", error_code=PREVIEW_REPAIR_SOURCE_MISSING
        ), PREVIEW_REPAIR_SOURCE_MISSING
    source_relative, _markdown, preview = resolved
    if preview.status == ARTICLE_PREVIEW_AVAILABLE:
        return campaign, preview, None

    image_result = ensure_blog_image(
        base_path,
        source_relative,
        environ=dict(environ or {}),
        campaign_id=campaign.get("campaign_id"),
        github_pages_repo_path=(environ or {}).get("SILVERMAN_GITHUB_PAGES_REPO_PATH"),
        handoff=True,
    )
    refreshed = _read_preview(base_path, campaign, environ=environ)
    if refreshed is None:
        return campaign, preview, image_result.error_code or PREVIEW_REPAIR_IMAGE_FAILED
    _source_relative, _refreshed_markdown, refreshed_preview = refreshed
    if refreshed_preview.status != ARTICLE_PREVIEW_AVAILABLE:
        return campaign, refreshed_preview, image_result.error_code or refreshed_preview.error_code or PREVIEW_REPAIR_IMAGE_FAILED
    return campaign, refreshed_preview, None


def repair_linkedin_preview(
    base_path: Path,
    *,
    campaign_id: str,
    environ: Mapping[str, str] | None = None,
    dry_run: bool = False,
) -> LinkedInPreviewRepairResult:
    campaign = read_campaign_metadata(base_path, campaign_id)
    if campaign is None:
        return LinkedInPreviewRepairResult(
            status="failed", campaign_id=campaign_id, dry_run=dry_run,
            errors=[PREVIEW_REPAIR_CAMPAIGN_NOT_FOUND]
        )

    working = deepcopy(campaign)
    if dry_run:
        resolved = _read_preview(base_path, working, environ=environ)
        preview = resolved[2] if resolved else LinkedInArticlePreviewMetadata(
            status="missing", error_code=PREVIEW_REPAIR_SOURCE_MISSING
        )
        error = None
    else:
        _campaign, preview, error = ensure_campaign_preview_available(
            base_path, working, environ=environ
        )
    if error and preview.status != ARTICLE_PREVIEW_AVAILABLE:
        return LinkedInPreviewRepairResult(
            status="failed", campaign_id=campaign_id, dry_run=dry_run,
            article_preview=preview.to_dict(), errors=[error]
        )

    package = working.get("linkedin_package")
    if not isinstance(package, dict):
        return LinkedInPreviewRepairResult(
            status="failed", campaign_id=campaign_id, dry_run=dry_run,
            article_preview=preview.to_dict(), errors=[PREVIEW_REPAIR_SOURCE_MISSING]
        )
    package["article_preview"] = preview.to_dict()
    variants = []
    repaired: list[str] = []
    skipped: list[str] = []
    for entry in working.get("variants") or []:
        if not isinstance(entry, dict):
            continue
        state = entry.get("publish_state")
        if state in PENDING_PREVIEW_STATES:
            entry["article_preview_status"] = preview.status
            for key in ("public_image_url", "public_image_path", "public_url", "article_title", "article_description"):
                value = getattr(preview, key, None)
                if value:
                    entry[key] = value
            repaired.append(str(entry.get("variant")))
        else:
            skipped.append(str(entry.get("variant")))
        variants.append(entry)
    working["linkedin_package"] = package
    working["variants"] = variants
    if dry_run:
        return LinkedInPreviewRepairResult(
            status="preview", campaign_id=campaign_id, dry_run=True,
            article_preview=preview.to_dict(), repaired_variants=repaired, skipped_variants=skipped
        )
    write_result = write_campaign_metadata(base_path, campaign_id, working)
    if not write_result.written:
        return LinkedInPreviewRepairResult(
            status="failed", campaign_id=campaign_id, article_preview=preview.to_dict(),
            repaired_variants=repaired, skipped_variants=skipped,
            errors=[write_result.error_code or "linkedin_preview_repair_metadata_write_failed"]
        )
    return LinkedInPreviewRepairResult(
        status="completed", campaign_id=campaign_id, metadata_written=True,
        article_preview=preview.to_dict(), repaired_variants=repaired, skipped_variants=skipped
    )
