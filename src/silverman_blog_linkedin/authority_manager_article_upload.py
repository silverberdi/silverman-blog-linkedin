"""US-113: Authority Manager multipart Markdown article upload.

Preview/dry-run validates without durable ready writes. Commit modes:
- ready_only: write validated Markdown into blog-posts/ready/
- process_now: write then orchestrate existing Flow A ready-path services
  (publish → package → schedule → complete_flow_a_ready_path).

Does NOT publish to LinkedIn API. Does NOT accept uploaded images.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import tempfile
from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from silverman_blog_linkedin.blog_publish_flow import publish_blog_post
from silverman_blog_linkedin.campaign_lifecycle import (
    CANONICAL_VARIANT_IDS,
    read_campaign_metadata,
)
from silverman_blog_linkedin.flow_a_ready_path_completion import complete_flow_a_ready_path
from silverman_blog_linkedin.github_pages_publish import (
    DEFAULT_SITE_URL,
    ENV_REPO_PATH,
    SLUG_PATTERN,
    PublishError,
    derive_public_slug,
    render_markdown,
    validate_slug,
    _split_frontmatter,
)
from silverman_blog_linkedin.linkedin_distribution_schedule import (
    DEFAULT_STAGGER_STRATEGY,
    VARIANT_DAY_OFFSETS,
    schedule_linkedin_distribution,
)
from silverman_blog_linkedin.local_day_density import ENV_OPERATOR_TIMEZONE
from silverman_blog_linkedin.linkedin_package_flow import generate_linkedin_package
from silverman_blog_linkedin.ready_post_validation import (
    PROCESSED_RELATIVE_PREFIX,
    QUEUED_RELATIVE_PREFIX,
    READY_RELATIVE_PREFIX,
    validate_ready_post_pre_generation,
)
from silverman_blog_linkedin.run_metadata import utc_now_iso

MODE_READY_ONLY = "ready_only"
MODE_PROCESS_NOW = "process_now"
ALLOWED_MODES = frozenset({MODE_READY_ONLY, MODE_PROCESS_NOW})

STATUS_PREVIEW_OK = "preview_ok"
STATUS_PREVIEW_FAILED = "preview_failed"
STATUS_COMMITTED = "committed"
STATUS_FAILED = "failed"
STATUS_IDEMPOTENT = "idempotent"
STATUS_PARTIAL = "partial"

ERROR_AUTH = "authentication_session_failure"
ERROR_MULTIPLE_FILES = "upload_multiple_files"
ERROR_EMPTY_FILE = "upload_empty_file"
ERROR_OVERSIZED = "upload_oversized"
ERROR_INVALID_ENCODING = "upload_invalid_encoding"
ERROR_NON_MARKDOWN = "upload_non_markdown"
ERROR_UNSAFE_FILENAME = "upload_unsafe_filename"
ERROR_PATH_TRAVERSAL = "upload_path_traversal"
ERROR_SLUG_NOT_NORMALIZABLE = "upload_slug_not_normalizable"
ERROR_CLIENT_PATH_FORBIDDEN = "upload_client_path_forbidden"
ERROR_INVALID_FRONTMATTER = "invalid_markdown_frontmatter"
ERROR_DUPLICATE_SLUG = "duplicate_slug"
ERROR_IMAGE_GEN_UNAVAILABLE = "image_generation_unavailable"
ERROR_BLOG_HANDOFF_UNAVAILABLE = "public_blog_handoff_unavailable"
ERROR_NO_FEASIBLE_SLOTS = "strategy_no_feasible_linkedin_slots"
ERROR_EXECUTION_IN_PROGRESS = "flow_a_execution_already_in_progress"
ERROR_UNEXPECTED = "unexpected_backend_failure"
ERROR_INVALID_MODE = "upload_invalid_mode"
ERROR_VALIDATION_FAILED = "upload_validation_failed"
ERROR_READY_WRITE_FAILED = "upload_ready_write_failed"
ERROR_PROCESS_NOW_FAILED = "upload_process_now_failed"

DEFAULT_MAX_UPLOAD_BYTES = 1_048_576  # 1 MiB
UPLOAD_LOCKS_RELATIVE = "metadata/locks"
UPLOAD_AUDIT_PREFIX = "article-upload"
DEFAULT_CONSOLE_UPLOAD_AUDIENCE = "Software architects and engineering leaders"
IMAGE_EXTENSIONS = frozenset(
    {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".bmp", ".ico"}
)
BINARY_EXTENSIONS = frozenset(
    {".zip", ".gz", ".tar", ".pdf", ".doc", ".docx", ".bin", ".exe", ".dll"}
)

_UNSAFE_FILENAME = re.compile(r"[^\w.\- ]+", re.UNICODE)
_MULTI_DASH = re.compile(r"-{2,}")

PublishFn = Callable[..., Any]
PackageFn = Callable[..., Any]
ScheduleFn = Callable[..., Any]
CompleteFn = Callable[..., Any]


@dataclass
class ArticleUploadResult:
    """Structured upload preview/commit outcome (secrets-safe)."""

    status: str
    dry_run: bool
    mode: str | None = None
    ok: bool = False
    original_filename: str | None = None
    normalized_filename: str | None = None
    title: str | None = None
    slug: str | None = None
    public_slug: str | None = None
    publication_date: str | None = None
    target_intake_location: str | None = None
    selected_strategy: str | None = None
    campaign_id: str | None = None
    content_hash: str | None = None
    planned_linkedin_schedule: dict[str, str] | None = None
    planned_steps: list[str] = field(default_factory=list)
    timeline: list[dict[str, Any]] = field(default_factory=list)
    audit: dict[str, Any] | None = None
    frontmatter_completion: dict[str, str] = field(default_factory=dict)
    error_code: str | None = None
    error: str | None = None
    errors: list[str] = field(default_factory=list)
    source_relative_path: str | None = None
    incomplete: bool = False
    next_safe_step: str | None = None
    ready_intake_status: str | None = None
    expected_next_scan_at_utc: str | None = None
    expected_next_scan_known: bool = False
    expected_next_scan_note: str | None = None

    def to_dict(self) -> dict[str, Any]:
        payload = asdict(self)
        # Drop None-only noise for smaller JSON; keep empty lists / booleans.
        keep_falsey = {"ok", "dry_run", "incomplete", "expected_next_scan_known"}
        return {
            k: v
            for k, v in payload.items()
            if v is not None or k in keep_falsey
        }


def _operator_message(code: str) -> str:
    messages = {
        ERROR_MULTIPLE_FILES: "Upload exactly one Markdown (.md) file.",
        ERROR_EMPTY_FILE: "The uploaded file is empty.",
        ERROR_OVERSIZED: "The uploaded file exceeds the allowed size limit.",
        ERROR_INVALID_ENCODING: "The file is not valid UTF-8 text.",
        ERROR_NON_MARKDOWN: "Only Markdown (.md) files are accepted. Images and other binaries are rejected.",
        ERROR_UNSAFE_FILENAME: "The filename is unsafe and cannot be used.",
        ERROR_PATH_TRAVERSAL: "The filename contains a path traversal attempt.",
        ERROR_SLUG_NOT_NORMALIZABLE: "The filename/slug cannot be normalized safely.",
        ERROR_CLIENT_PATH_FORBIDDEN: "Server destinations are controlled by the worker; client paths are not accepted.",
        ERROR_INVALID_FRONTMATTER: "The Markdown frontmatter is invalid or missing required fields.",
        ERROR_DUPLICATE_SLUG: "An article with this slug already exists (duplicate/collision).",
        ERROR_IMAGE_GEN_UNAVAILABLE: "Blog image generation is unavailable right now.",
        ERROR_BLOG_HANDOFF_UNAVAILABLE: "Public blog repository/handoff is unavailable.",
        ERROR_NO_FEASIBLE_SLOTS: "The strategy cannot find feasible LinkedIn schedule slots.",
        ERROR_EXECUTION_IN_PROGRESS: "Flow A execution is already in progress for this article.",
        ERROR_UNEXPECTED: "Unexpected backend failure. Try again or open Recovery Center if processing started.",
        ERROR_INVALID_MODE: "Choose Dejar en ready or Procesar ahora.",
        ERROR_VALIDATION_FAILED: "Article validation failed.",
        ERROR_READY_WRITE_FAILED: "Could not write the article to the ready intake.",
        ERROR_PROCESS_NOW_FAILED: "Process-now failed partway through Flow A. Check Recovery Center if needed.",
        ERROR_AUTH: "Authentication or session failure.",
    }
    return messages.get(code, "Upload failed.")


def _failed(
    *,
    dry_run: bool,
    mode: str | None,
    error_code: str,
    original_filename: str | None = None,
    extra_errors: list[str] | None = None,
    next_safe_step: str | None = None,
) -> ArticleUploadResult:
    errors = [error_code]
    if extra_errors:
        errors.extend(extra_errors)
    return ArticleUploadResult(
        status=STATUS_PREVIEW_FAILED if dry_run or mode is None else STATUS_FAILED,
        dry_run=dry_run,
        mode=mode,
        ok=False,
        original_filename=original_filename,
        error_code=error_code,
        error=_operator_message(error_code),
        errors=errors,
        next_safe_step=next_safe_step,
    )


def _find_existing_campaign_context(
    base_path: Path,
    *,
    campaign_id: str | None,
    public_slug: str | None,
    source_slug: str | None,
) -> dict[str, str | None]:
    campaigns_dir = base_path / "metadata" / "campaigns"
    if not campaigns_dir.is_dir():
        return {}
    try:
        paths = sorted(campaigns_dir.glob("*.json"))
    except OSError:
        return {}
    for path in paths:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError, UnicodeDecodeError):
            continue
        if not isinstance(data, dict):
            continue
        cid = data.get("campaign_id") if isinstance(data.get("campaign_id"), str) else path.stem
        source = data.get("source_slug")
        public = data.get("public_slug")
        source_path = data.get("source_relative_path")
        matches = [
            bool(campaign_id and cid == campaign_id),
            bool(public_slug and public == public_slug),
            bool(source_slug and source == source_slug),
            bool(
                source_slug
                and isinstance(source_path, str)
                and source_path.rstrip("/").endswith(f"{source_slug}.md")
            ),
        ]
        if not any(matches):
            continue
        blog_publish = data.get("blog_publish")
        return {
            "campaign_id": cid,
            "title": data.get("article_title") if isinstance(data.get("article_title"), str) else None,
            "public_slug": public if isinstance(public, str) else public_slug,
            "publication_date": data.get("publication_date")
            if isinstance(data.get("publication_date"), str)
            else None,
            "source_public_url": (
                data.get("source_public_url")
                if isinstance(data.get("source_public_url"), str)
                else (
                    blog_publish.get("source_public_url")
                    if isinstance(blog_publish, dict)
                    and isinstance(blog_publish.get("source_public_url"), str)
                    else None
                )
            ),
        }
    return {}


def _duplicate_upload_result(
    *,
    base_path: Path,
    dry_run: bool,
    mode: str | None,
    original_filename: str | None,
    normalized_filename: str | None,
    title: str | None,
    source_slug: str | None,
    publication_date: str | None,
    content_hash: str | None,
    target_intake_location: str | None,
    selected_strategy: str | None,
    frontmatter_completion: dict[str, str] | None = None,
    campaign_id: str | None = None,
) -> ArticleUploadResult:
    public_slug = derive_public_slug(source_slug) if source_slug else None
    context = _find_existing_campaign_context(
        base_path,
        campaign_id=campaign_id,
        public_slug=public_slug,
        source_slug=source_slug,
    )
    existing_campaign_id = context.get("campaign_id") or campaign_id
    existing_title = context.get("title") or title
    existing_date = context.get("publication_date") or publication_date
    return ArticleUploadResult(
        status=STATUS_PREVIEW_FAILED if dry_run or mode is None else STATUS_FAILED,
        dry_run=dry_run,
        mode=mode,
        ok=False,
        original_filename=original_filename,
        normalized_filename=normalized_filename,
        title=existing_title,
        slug=source_slug,
        public_slug=context.get("public_slug") or public_slug,
        publication_date=existing_date,
        target_intake_location=target_intake_location,
        selected_strategy=selected_strategy,
        campaign_id=existing_campaign_id,
        content_hash=content_hash,
        frontmatter_completion=frontmatter_completion or {},
        error_code=ERROR_DUPLICATE_SLUG,
        error=_operator_message(ERROR_DUPLICATE_SLUG),
        errors=[ERROR_DUPLICATE_SLUG],
        next_safe_step=(
            "El artículo ya existe. Abre el registro existente antes de reintentar "
            "o cambia el slug si realmente es una pieza nueva."
        ),
    )


def _frontmatter_date_string(value: Any) -> str | None:
    if isinstance(value, str):
        return value.strip() or None
    isoformat = getattr(value, "isoformat", None)
    if callable(isoformat):
        rendered = str(isoformat()).strip()
        return rendered or None
    return None


def _looks_like_traversal(name: str) -> bool:
    lowered = name.replace("\\", "/")
    if lowered.startswith("/") or lowered.startswith("~"):
        return True
    if ".." in lowered.split("/"):
        return True
    if ":" in name and len(name) > 2 and name[1] == ":":
        return True
    return False


def multiple_files_rejected_result(*, dry_run: bool = True) -> ArticleUploadResult:
    """HTTP helper when multipart contains zero or multiple file parts."""
    return ArticleUploadResult(
        status=STATUS_FAILED if not dry_run else STATUS_PREVIEW_FAILED,
        dry_run=dry_run,
        ok=False,
        error_code=ERROR_MULTIPLE_FILES,
        error=_operator_message(ERROR_MULTIPLE_FILES),
        errors=[ERROR_MULTIPLE_FILES],
    )


def normalize_upload_filename(original_filename: str | None) -> tuple[str | None, str | None]:
    """Return (normalized ``slug.md``, error_code)."""
    if original_filename is None or not str(original_filename).strip():
        return None, ERROR_UNSAFE_FILENAME
    raw = str(original_filename).strip()
    if _looks_like_traversal(raw):
        return None, ERROR_PATH_TRAVERSAL
    base = Path(raw.replace("\\", "/")).name
    if not base or base in {".", ".."}:
        return None, ERROR_UNSAFE_FILENAME
    suffix = Path(base).suffix.lower()
    if suffix in IMAGE_EXTENSIONS or suffix in BINARY_EXTENSIONS:
        return None, ERROR_NON_MARKDOWN
    if suffix != ".md":
        return None, ERROR_NON_MARKDOWN
    stem = Path(base).stem.strip().lower()
    stem = stem.replace(" ", "-")
    stem = _UNSAFE_FILENAME.sub("-", stem)
    stem = _MULTI_DASH.sub("-", stem).strip("-.")
    if not stem:
        return None, ERROR_SLUG_NOT_NORMALIZABLE
    try:
        validate_slug(stem, label="source slug")
    except PublishError:
        return None, ERROR_SLUG_NOT_NORMALIZABLE
    public = derive_public_slug(stem)
    if not SLUG_PATTERN.match(public):
        return None, ERROR_SLUG_NOT_NORMALIZABLE
    return f"{stem}.md", None


def decode_upload_bytes(raw: bytes, *, max_bytes: int = DEFAULT_MAX_UPLOAD_BYTES) -> tuple[str | None, str | None]:
    if raw is None or len(raw) == 0:
        return None, ERROR_EMPTY_FILE
    if len(raw) > max_bytes:
        return None, ERROR_OVERSIZED
    # Reject obvious binary / image magic before decode.
    if raw.startswith(b"\x89PNG") or raw.startswith(b"\xff\xd8\xff") or raw.startswith(b"GIF8"):
        return None, ERROR_NON_MARKDOWN
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        return None, ERROR_INVALID_ENCODING
    if "\x00" in text:
        return None, ERROR_NON_MARKDOWN
    if not text.strip():
        return None, ERROR_EMPTY_FILE
    return text, None


def _content_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _collision_locations(base_path: Path, source_slug: str) -> list[str]:
    hits: list[str] = []
    for prefix in (
        READY_RELATIVE_PREFIX,
        QUEUED_RELATIVE_PREFIX,
        PROCESSED_RELATIVE_PREFIX,
        "blog-posts/error/",
    ):
        candidate = base_path / f"{prefix}{source_slug}.md"
        if candidate.is_file():
            hits.append(f"{prefix}{source_slug}.md")
    return hits


def _public_blog_collision(
    *,
    public_slug: str | None,
    publication_date: str | None,
    environ: dict[str, str] | None,
) -> bool:
    """True when a public-blog post already exists for this public slug."""
    if not public_slug:
        return False
    env = os.environ if environ is None else environ
    raw_repo = env.get(ENV_REPO_PATH, "").strip()
    if not raw_repo:
        return False
    posts_dir = Path(raw_repo).expanduser().resolve() / "_posts"
    if not posts_dir.is_dir():
        return False
    if publication_date:
        exact = posts_dir / f"{publication_date}-{public_slug}.md"
        if exact.is_file():
            return True
    # Any dated Jekyll post ending with -<public_slug>.md
    try:
        for candidate in posts_dir.iterdir():
            if not candidate.is_file():
                continue
            name = candidate.name
            if name.endswith(f"-{public_slug}.md"):
                return True
    except OSError:
        return False
    return False


def _calendar_or_campaign_collision(
    base_path: Path,
    *,
    campaign_id: str | None,
    public_slug: str | None,
    source_slug: str | None,
) -> bool:
    """True when campaign records or calendar items already use this identity."""
    campaigns_dir = base_path / "metadata" / "campaigns"
    if campaigns_dir.is_dir():
        try:
            for path in campaigns_dir.glob("*.json"):
                try:
                    data = json.loads(path.read_text(encoding="utf-8"))
                except (OSError, json.JSONDecodeError, UnicodeDecodeError):
                    continue
                if not isinstance(data, dict):
                    continue
                cid = data.get("campaign_id") or path.stem
                if campaign_id and cid == campaign_id:
                    return True
                if public_slug and data.get("public_slug") == public_slug:
                    return True
                if source_slug and data.get("source_slug") == source_slug:
                    return True
                src = data.get("source_relative_path")
                if (
                    source_slug
                    and isinstance(src, str)
                    and src.rstrip("/").endswith(f"{source_slug}.md")
                ):
                    return True
        except OSError:
            pass

    def _items_collide(items: Any) -> bool:
        if not isinstance(items, list):
            return False
        for item in items:
            if not isinstance(item, dict):
                continue
            if campaign_id and item.get("campaign_id") == campaign_id:
                return True
            if public_slug and item.get("public_slug") == public_slug:
                return True
            src = item.get("source_relative_path")
            if (
                source_slug
                and isinstance(src, str)
                and src.rstrip("/").endswith(f"{source_slug}.md")
            ):
                return True
        return False

    legacy = base_path / "editorial-calendar" / "calendar.json"
    if legacy.is_file():
        try:
            payload = json.loads(legacy.read_text(encoding="utf-8"))
            if isinstance(payload, dict) and _items_collide(payload.get("items")):
                return True
        except (OSError, json.JSONDecodeError, UnicodeDecodeError):
            pass

    try:
        from silverman_blog_linkedin.editorial_calendar_plan import load_calendar

        calendar, errors = load_calendar(base_path)
        if calendar is not None and not errors and _items_collide(calendar.get("items")):
            return True
    except Exception:
        pass

    return False


# Documented Flow A n8n Schedule Trigger: cron `0 9 * * *` UTC (see flow-a-publish workflow).
FLOW_A_READY_SCAN_HOUR_UTC = 9


def compute_expected_next_scan_at_utc(
    now: datetime | None = None,
) -> tuple[str, str]:
    """Return (iso_utc, note) for the next documented daily ready-folder scan."""
    from datetime import timedelta

    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    else:
        current = current.astimezone(timezone.utc)
    candidate = current.replace(
        hour=FLOW_A_READY_SCAN_HOUR_UTC, minute=0, second=0, microsecond=0
    )
    if current >= candidate:
        candidate = candidate + timedelta(days=1)
    note = (
        "Documented Flow A n8n ready-folder schedule (daily 09:00 UTC). "
        "Confirm the workflow remains active."
    )
    return candidate.strftime("%Y-%m-%dT%H:%M:%SZ"), note


def _ready_only_scan_fields() -> dict[str, Any]:
    scan_at, note = compute_expected_next_scan_at_utc()
    return {
        "ready_intake_status": "ready_for_next_run",
        "expected_next_scan_at_utc": scan_at,
        "expected_next_scan_known": True,
        "expected_next_scan_note": note,
        "next_safe_step": (
            f"Ready intake: waiting for the next Flow A folder scan "
            f"(expected {scan_at}). The daily n8n check still owns execution."
        ),
    }


def _campaign_collision(base_path: Path, campaign_id: str, content_hash: str) -> str | None:
    existing = read_campaign_metadata(base_path, campaign_id)
    if existing is None:
        return None
    existing_hash = existing.get("source_content_sha256")
    if existing_hash == content_hash:
        return ERROR_DUPLICATE_SLUG  # same content → idempotent/duplicate framing
    return ERROR_DUPLICATE_SLUG


def _acquire_slug_lock(base_path: Path, source_slug: str) -> Path | None:
    lock_dir = base_path / UPLOAD_LOCKS_RELATIVE
    lock_dir.mkdir(parents=True, exist_ok=True)
    lock_path = lock_dir / f"upload-{source_slug}.lock"
    try:
        fd = os.open(str(lock_path), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError:
        return None
    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        handle.write(utc_now_iso())
    return lock_path


def _release_slug_lock(lock_path: Path | None) -> None:
    if lock_path is None:
        return
    try:
        lock_path.unlink(missing_ok=True)
    except OSError:
        pass


def _make_operator_readable(path: Path) -> None:
    """Keep ready-intake uploads readable outside the container bind mount."""
    try:
        path.chmod(0o644)
    except OSError:
        pass


def _write_audit(
    base_path: Path,
    *,
    operator: str,
    original_filename: str,
    normalized_filename: str,
    content_hash: str,
    mode: str,
    dry_run: bool,
    campaign_id: str | None,
) -> dict[str, Any]:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    run_id = f"{UPLOAD_AUDIT_PREFIX}-{stamp}-{Path(normalized_filename).stem}"
    audit = {
        "run_id": run_id,
        "operator": operator,
        "original_filename": original_filename,
        "normalized_filename": normalized_filename,
        "content_hash": content_hash,
        "mode": mode,
        "dry_run": dry_run,
        "timestamp": utc_now_iso(),
        "campaign_id": campaign_id,
    }
    if dry_run:
        return audit
    runs = base_path / "metadata" / "runs"
    runs.mkdir(parents=True, exist_ok=True)
    path = runs / f"{run_id}.json"
    path.write_text(json.dumps(audit, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return audit


def _operator_local_today(environ: dict[str, str] | None) -> str:
    env = os.environ if environ is None else environ
    raw_tz = env.get(ENV_OPERATOR_TIMEZONE, "").strip() or "America/Bogota"
    try:
        tz = ZoneInfo(raw_tz)
    except (ZoneInfoNotFoundError, ValueError, TypeError, KeyError):
        tz = ZoneInfo("America/Bogota")
    return datetime.now(timezone.utc).astimezone(tz).date().isoformat()


def _first_markdown_heading(body: str) -> str | None:
    for line in body.splitlines():
        stripped = line.strip()
        if stripped.startswith("# "):
            title = stripped[2:].strip()
            return title or None
    return None


def _first_content_paragraph(body: str) -> str | None:
    lines: list[str] = []
    for line in body.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or stripped.startswith(">"):
            if lines:
                break
            continue
        if stripped.startswith(("-", "*", "1.")):
            if lines:
                break
            continue
        lines.append(stripped)
        if len(" ".join(lines)) >= 180:
            break
    paragraph = " ".join(lines).strip()
    if not paragraph:
        return None
    if len(paragraph) <= 180:
        return paragraph
    return paragraph[:177].rstrip() + "..."


def _slug_title(source_slug: str) -> str:
    public_slug = derive_public_slug(source_slug)
    return " ".join(part.capitalize() for part in public_slug.split("-"))


_TAG_KEYWORDS = {
    "architecture": ("architecture", "architect", "system", "systems", "design"),
    "security": ("security", "authorization", "access", "control", "permission"),
    "search": ("search", "discover", "discoverability", "filter"),
    "ai": ("ai", "deepseek", "model", "llm", "prompt"),
    "operations": ("operation", "operational", "workflow", "process", "automation"),
    "strategy": ("strategy", "executive", "business", "leader"),
}


def _infer_tags(title: str, body: str) -> list[str]:
    haystack = f"{title}\n{body}".lower()
    tags = [
        tag
        for tag, needles in _TAG_KEYWORDS.items()
        if any(needle in haystack for needle in needles)
    ]
    if tags:
        return tags[:5]
    words = re.findall(r"[a-z][a-z0-9]{3,}", title.lower())
    stop = {"with", "without", "from", "that", "this", "into", "your"}
    derived = [word for word in words if word not in stop]
    return (derived or ["architecture"])[:5]


def _infer_categories(tags: list[str]) -> list[str]:
    if "security" in tags:
        return ["architecture", "security"]
    if "ai" in tags:
        return ["architecture", "ai"]
    return ["architecture"]


def _normalize_upload_markdown(
    text: str,
    *,
    source_slug: str,
    environ: dict[str, str] | None,
) -> tuple[str, dict[str, str], str | None]:
    try:
        frontmatter, body = _split_frontmatter(text)
    except PublishError:
        return text, {}, ERROR_INVALID_FRONTMATTER

    completion: dict[str, str] = {}
    frontmatter = dict(frontmatter)
    public_slug = derive_public_slug(source_slug)

    def set_missing(field: str, value: Any, source: str) -> None:
        current = frontmatter.get(field)
        is_empty_list = isinstance(current, list) and len(current) == 0
        if (
            current is None
            or (isinstance(current, str) and not current.strip())
            or is_empty_list
        ):
            frontmatter[field] = value
            completion[field] = source

    title = str(frontmatter.get("title", "")).strip()
    if not title:
        title = _first_markdown_heading(body) or _slug_title(source_slug)
        set_missing("title", title, "h1_or_slug")

    set_missing("type", "blog-post", "system_default")
    set_missing("language", "en", "system_default")
    set_missing("layout", "post", "system_default")
    set_missing("date", _operator_local_today(environ), "operator_calendar")
    set_missing("audience", DEFAULT_CONSOLE_UPLOAD_AUDIENCE, "system_default")

    description = str(frontmatter.get("description", "")).strip()
    if not description:
        subtitle = str(frontmatter.get("subtitle", "")).strip()
        description = subtitle or _first_content_paragraph(body) or title
        set_missing("description", description, "content_inference")

    tags = frontmatter.get("tags")
    normalized_tags = tags if isinstance(tags, list) and tags else None
    if normalized_tags is None:
        normalized_tags = _infer_tags(title, body)
        set_missing("tags", normalized_tags, "content_inference")

    categories = frontmatter.get("categories")
    if not isinstance(categories, list) or not categories:
        set_missing(
            "categories",
            _infer_categories([str(tag) for tag in normalized_tags]),
            "content_inference",
        )

    set_missing("image", f"/assets/images/{public_slug}.png", "flow_a_canonical_image")

    normalized = render_markdown(frontmatter, body)
    if not normalized.endswith("\n"):
        normalized += "\n"
    return normalized, completion, None


def _plan_linkedin_schedule(
    base_path: Path,
    *,
    campaign_id: str | None,
    publication_date: str | None,
) -> tuple[dict[str, str] | None, str | None]:
    if not campaign_id or not publication_date:
        return None, None
    try:
        from silverman_blog_linkedin.linkedin_schedule_feasibility import (
            compute_staggered_schedules_cadence_aware,
            LINKEDIN_SCHEDULE_NO_FEASIBLE_SLOT,
        )
    except ImportError:
        return None, None

    anchor = f"{publication_date}T14:00:00Z"
    variant_ids = list(CANONICAL_VARIANT_IDS)
    campaign = {"campaign_id": campaign_id, "variants": []}
    schedules, err = compute_staggered_schedules_cadence_aware(
        base_path,
        campaign,
        variant_ids=variant_ids,
        anchor_utc=anchor,
        variant_day_offsets=VARIANT_DAY_OFFSETS,
        ordered_variant_ids=sorted(
            variant_ids, key=lambda v: VARIANT_DAY_OFFSETS.get(v, 99)
        ),
        campaign_id=campaign_id,
    )
    if err == LINKEDIN_SCHEDULE_NO_FEASIBLE_SLOT:
        return None, ERROR_NO_FEASIBLE_SLOTS
    return schedules, None


def _validate_on_disk(
    base_path: Path,
    source_relative_path: str,
    *,
    environ: dict[str, str] | None,
) -> Any:
    return validate_ready_post_pre_generation(
        base_path,
        source_relative_path,
        site_url=DEFAULT_SITE_URL,
        environ=environ,
    )


def _stage_and_validate(
    base_path: Path,
    *,
    source_slug: str,
    content: str,
    keep: bool,
    environ: dict[str, str] | None,
) -> tuple[Any | None, str, str | None]:
    """Write Markdown under ready/, validate, optionally keep.

    Returns (validation_result, source_relative_path, error_code).
    """
    ready_dir = base_path / "blog-posts" / "ready"
    ready_dir.mkdir(parents=True, exist_ok=True)
    rel = f"{READY_RELATIVE_PREFIX}{source_slug}.md"
    dest = base_path / rel
    if dest.exists() and not keep:
        # Collision for a fresh stage — treat as duplicate.
        return None, rel, ERROR_DUPLICATE_SLUG
    if dest.exists() and keep:
        # Caller already decided overwrite/idempotency.
        pass
    else:
        # Atomic-ish write via temp in same directory.
        fd, tmp_name = tempfile.mkstemp(prefix=f".{source_slug}.", suffix=".md.tmp", dir=ready_dir)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                handle.write(content)
            Path(tmp_name).replace(dest)
            _make_operator_readable(dest)
        except OSError:
            try:
                Path(tmp_name).unlink(missing_ok=True)
            except OSError:
                pass
            return None, rel, ERROR_READY_WRITE_FAILED

    try:
        validation = _validate_on_disk(base_path, rel, environ=environ)
    except Exception:
        if not keep and dest.exists():
            dest.unlink(missing_ok=True)
        return None, rel, ERROR_UNEXPECTED

    if not keep:
        try:
            dest.unlink(missing_ok=True)
        except OSError:
            pass

    return validation, rel, None


def build_preview(
    base_path: Path,
    *,
    raw_bytes: bytes,
    original_filename: str,
    client_destination_path: str | None = None,
    max_bytes: int = DEFAULT_MAX_UPLOAD_BYTES,
    environ: dict[str, str] | None = None,
    strategy: str = DEFAULT_STAGGER_STRATEGY,
) -> ArticleUploadResult:
    """Non-mutating upload preview."""
    if client_destination_path:
        return _failed(
            dry_run=True,
            mode=None,
            error_code=ERROR_CLIENT_PATH_FORBIDDEN,
            original_filename=original_filename,
        )

    normalized, fname_err = normalize_upload_filename(original_filename)
    if fname_err or normalized is None:
        return _failed(
            dry_run=True,
            mode=None,
            error_code=fname_err or ERROR_UNSAFE_FILENAME,
            original_filename=original_filename,
        )

    text, decode_err = decode_upload_bytes(raw_bytes, max_bytes=max_bytes)
    if decode_err or text is None:
        return _failed(
            dry_run=True,
            mode=None,
            error_code=decode_err or ERROR_INVALID_ENCODING,
            original_filename=original_filename,
        )

    source_slug = Path(normalized).stem
    text, completion, normalize_err = _normalize_upload_markdown(
        text,
        source_slug=source_slug,
        environ=environ,
    )
    if normalize_err:
        return _failed(
            dry_run=True,
            mode=None,
            error_code=normalize_err,
            original_filename=original_filename,
        )
    content_hash = _content_hash(text)
    title = None
    try:
        fm, _body = _split_frontmatter(text)
        if fm and isinstance(fm.get("title"), str):
            title = str(fm["title"]).strip() or None
    except Exception:
        title = None

    public_slug = derive_public_slug(source_slug)
    publication_date = None
    try:
        fm, _body = _split_frontmatter(text)
        if fm:
            publication_date = _frontmatter_date_string(fm.get("date"))
    except Exception:
        publication_date = None
    campaign_id = (
        f"flow-a-{publication_date}-{public_slug}" if publication_date else None
    )

    if _collision_locations(base_path, source_slug):
        return _duplicate_upload_result(
            base_path=base_path,
            dry_run=True,
            mode=None,
            original_filename=original_filename,
            normalized_filename=normalized,
            title=title,
            source_slug=source_slug,
            publication_date=publication_date,
            content_hash=content_hash,
            target_intake_location=READY_RELATIVE_PREFIX,
            selected_strategy=strategy,
            frontmatter_completion=completion,
            campaign_id=campaign_id,
        )

    validation, rel, stage_err = _stage_and_validate(
        base_path,
        source_slug=source_slug,
        content=text,
        keep=False,
        environ=environ,
    )
    if stage_err:
        return _failed(
            dry_run=True,
            mode=None,
            error_code=stage_err,
            original_filename=original_filename,
        )
    assert validation is not None

    if not validation.ok:
        code = ERROR_INVALID_FRONTMATTER
        collision_codes = {
            "campaign_content_hash_changed",
            "duplicate_slug",
            "campaign_already_exists",
        }
        if any(err in collision_codes for err in validation.errors):
            code = ERROR_DUPLICATE_SLUG
        elif validation.errors:
            # Prefer first blocking code for diagnostics list.
            first = validation.errors[0]
            if first == "invalid_public_slug":
                code = ERROR_SLUG_NOT_NORMALIZABLE
        if code == ERROR_DUPLICATE_SLUG:
            return _duplicate_upload_result(
                base_path=base_path,
                dry_run=True,
                mode=None,
                original_filename=original_filename,
                normalized_filename=normalized,
                title=title,
                source_slug=source_slug,
                publication_date=publication_date,
                content_hash=content_hash,
                target_intake_location=READY_RELATIVE_PREFIX,
                selected_strategy=strategy,
                frontmatter_completion=completion,
                campaign_id=campaign_id,
            )
        return ArticleUploadResult(
            status=STATUS_PREVIEW_FAILED,
            dry_run=True,
            ok=False,
            original_filename=original_filename,
            normalized_filename=normalized,
            title=title,
            slug=source_slug,
            public_slug=derive_public_slug(source_slug),
            content_hash=content_hash,
            target_intake_location=READY_RELATIVE_PREFIX,
            selected_strategy=strategy,
            frontmatter_completion=completion,
            error_code=code,
            error=_operator_message(code),
            errors=list(validation.errors) or [code],
        )

    campaign_id = validation.campaign_id
    if campaign_id:
        coll = _campaign_collision(base_path, campaign_id, content_hash)
        if coll:
            return _duplicate_upload_result(
                base_path=base_path,
                dry_run=True,
                mode=None,
                original_filename=original_filename,
                normalized_filename=normalized,
                title=title,
                source_slug=source_slug,
                publication_date=validation.publication_date,
                content_hash=content_hash,
                target_intake_location=READY_RELATIVE_PREFIX,
                selected_strategy=strategy,
                frontmatter_completion=completion,
                campaign_id=campaign_id,
            )

    if _public_blog_collision(
        public_slug=validation.public_slug,
        publication_date=validation.publication_date,
        environ=environ,
    ):
        return _duplicate_upload_result(
            base_path=base_path,
            dry_run=True,
            mode=None,
            original_filename=original_filename,
            normalized_filename=normalized,
            title=title,
            source_slug=source_slug,
            publication_date=validation.publication_date,
            content_hash=content_hash,
            target_intake_location=READY_RELATIVE_PREFIX,
            selected_strategy=strategy,
            frontmatter_completion=completion,
            campaign_id=campaign_id,
        )

    if _calendar_or_campaign_collision(
        base_path,
        campaign_id=campaign_id,
        public_slug=validation.public_slug,
        source_slug=source_slug,
    ):
        return _duplicate_upload_result(
            base_path=base_path,
            dry_run=True,
            mode=None,
            original_filename=original_filename,
            normalized_filename=normalized,
            title=title,
            source_slug=source_slug,
            publication_date=validation.publication_date,
            content_hash=content_hash,
            target_intake_location=READY_RELATIVE_PREFIX,
            selected_strategy=strategy,
            frontmatter_completion=completion,
            campaign_id=campaign_id,
        )

    planned_schedule, schedule_err = _plan_linkedin_schedule(
        base_path,
        campaign_id=campaign_id,
        publication_date=validation.publication_date,
    )

    return ArticleUploadResult(
        status=STATUS_PREVIEW_OK,
        dry_run=True,
        ok=True,
        original_filename=original_filename,
        normalized_filename=normalized,
        title=title,
        slug=source_slug,
        public_slug=validation.public_slug,
        publication_date=validation.publication_date,
        target_intake_location=READY_RELATIVE_PREFIX.rstrip("/"),
        selected_strategy=strategy,
        campaign_id=campaign_id,
        content_hash=content_hash,
        planned_linkedin_schedule=planned_schedule,
        planned_steps=[
            "validate_ready",
            "publish_blog",
            "generate_linkedin_package",
            "schedule_linkedin_distribution",
            "complete_flow_a_ready_path",
        ],
        frontmatter_completion=completion,
        source_relative_path=rel,
        errors=[schedule_err] if schedule_err else [],
        error_code=schedule_err,
        error=_operator_message(schedule_err) if schedule_err else None,
        next_safe_step=(
            "Adjust calendar density or choose ready-only if LinkedIn slots are unavailable."
            if schedule_err
            else None
        ),
    )


def commit_upload(
    base_path: Path,
    *,
    raw_bytes: bytes,
    original_filename: str,
    mode: str,
    dry_run: bool = True,
    operator: str = "api_key",
    client_destination_path: str | None = None,
    max_bytes: int = DEFAULT_MAX_UPLOAD_BYTES,
    environ: dict[str, str] | None = None,
    strategy: str = DEFAULT_STAGGER_STRATEGY,
    publish_fn: PublishFn | None = None,
    package_fn: PackageFn | None = None,
    schedule_fn: ScheduleFn | None = None,
    complete_fn: CompleteFn | None = None,
) -> ArticleUploadResult:
    """Commit ready-only or process-now upload."""
    if mode not in ALLOWED_MODES:
        return _failed(
            dry_run=dry_run,
            mode=mode,
            error_code=ERROR_INVALID_MODE,
            original_filename=original_filename,
        )

    preview = build_preview(
        base_path,
        raw_bytes=raw_bytes,
        original_filename=original_filename,
        client_destination_path=client_destination_path,
        max_bytes=max_bytes,
        environ=environ,
        strategy=strategy,
    )
    text, decode_err = decode_upload_bytes(raw_bytes, max_bytes=max_bytes)
    if decode_err or text is None:
        return _failed(
            dry_run=dry_run,
            mode=mode,
            error_code=decode_err or ERROR_INVALID_ENCODING,
            original_filename=original_filename,
        )
    normalized, _fname_err = normalize_upload_filename(original_filename)
    source_slug = Path(normalized).stem if normalized else None
    completion: dict[str, str] = {}
    if source_slug is not None:
        text, completion, normalize_err = _normalize_upload_markdown(
            text,
            source_slug=source_slug,
            environ=environ,
        )
        if normalize_err:
            return _failed(
                dry_run=dry_run,
                mode=mode,
                error_code=normalize_err,
                original_filename=original_filename,
            )
    content_hash = _content_hash(text)

    if (
        not preview.ok
        and preview.error_code == ERROR_DUPLICATE_SLUG
        and source_slug is not None
        and normalized is not None
    ):
        dest = base_path / f"{READY_RELATIVE_PREFIX}{source_slug}.md"
        if dest.is_file() and _content_hash(dest.read_text(encoding="utf-8")) == content_hash:
            if dry_run:
                return ArticleUploadResult(
                    status=STATUS_PREVIEW_OK,
                    dry_run=True,
                    mode=mode,
                    ok=True,
                    original_filename=original_filename,
                    normalized_filename=normalized,
                    slug=source_slug,
                    content_hash=content_hash,
                    target_intake_location=READY_RELATIVE_PREFIX.rstrip("/"),
                    selected_strategy=strategy,
                    source_relative_path=f"{READY_RELATIVE_PREFIX}{source_slug}.md",
                    frontmatter_completion=completion,
                    next_safe_step="Same content already in ready (idempotent).",
                )
            if mode == MODE_READY_ONLY:
                audit = _write_audit(
                    base_path,
                    operator=operator,
                    original_filename=original_filename,
                    normalized_filename=normalized,
                    content_hash=content_hash,
                    mode=mode,
                    dry_run=False,
                    campaign_id=preview.campaign_id,
                )
                scan_fields = _ready_only_scan_fields()
                return ArticleUploadResult(
                    status=STATUS_IDEMPOTENT,
                    dry_run=False,
                    mode=mode,
                    ok=True,
                    original_filename=original_filename,
                    normalized_filename=normalized,
                    slug=source_slug,
                    content_hash=content_hash,
                    campaign_id=preview.campaign_id,
                    audit=audit,
                    source_relative_path=f"{READY_RELATIVE_PREFIX}{source_slug}.md",
                    frontmatter_completion=completion,
                    **scan_fields,
                )
            # process_now with identical ready content: continue orchestration without rewrite.
            preview = ArticleUploadResult(
                status=STATUS_PREVIEW_OK,
                dry_run=False,
                mode=mode,
                ok=True,
                original_filename=original_filename,
                normalized_filename=normalized,
                slug=source_slug,
                content_hash=content_hash,
                campaign_id=preview.campaign_id,
                title=preview.title,
                public_slug=preview.public_slug,
                publication_date=preview.publication_date,
                target_intake_location=READY_RELATIVE_PREFIX.rstrip("/"),
                selected_strategy=strategy,
                planned_steps=[
                    "validate_ready",
                    "publish_blog",
                    "generate_linkedin_package",
                    "schedule_linkedin_distribution",
                    "complete_flow_a_ready_path",
                ],
                frontmatter_completion=completion,
                source_relative_path=f"{READY_RELATIVE_PREFIX}{source_slug}.md",
            )
        else:
            preview.dry_run = dry_run
            preview.mode = mode
            if preview.status == STATUS_PREVIEW_FAILED and not dry_run:
                preview.status = STATUS_FAILED
            return preview

    if not preview.ok:
        preview.dry_run = dry_run
        preview.mode = mode
        if preview.status == STATUS_PREVIEW_FAILED and not dry_run:
            preview.status = STATUS_FAILED
        return preview

    assert preview.normalized_filename and preview.slug and preview.content_hash
    source_slug = preview.slug
    assert text is not None

    if dry_run:
        audit = _write_audit(
            base_path,
            operator=operator,
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            content_hash=preview.content_hash,
            mode=mode,
            dry_run=True,
            campaign_id=preview.campaign_id,
        )
        steps = (
            ["write_ready_intake"]
            if mode == MODE_READY_ONLY
            else list(preview.planned_steps)
        )
        return ArticleUploadResult(
            status=STATUS_PREVIEW_OK,
            dry_run=True,
            mode=mode,
            ok=True,
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            title=preview.title,
            slug=preview.slug,
            public_slug=preview.public_slug,
            publication_date=preview.publication_date,
            target_intake_location=preview.target_intake_location,
            selected_strategy=strategy,
            campaign_id=preview.campaign_id,
            content_hash=preview.content_hash,
            planned_linkedin_schedule=preview.planned_linkedin_schedule,
            planned_steps=steps,
            audit=audit,
            frontmatter_completion=completion,
            source_relative_path=f"{READY_RELATIVE_PREFIX}{source_slug}.md",
            next_safe_step=(
                "Confirm commit to leave the article in ready for the next Flow A scan."
                if mode == MODE_READY_ONLY
                else "Confirm commit to process now (image, package, schedule — not LinkedIn live)."
            ),
        )

    lock = _acquire_slug_lock(base_path, source_slug)
    if lock is None:
        return _failed(
            dry_run=False,
            mode=mode,
            error_code=ERROR_EXECUTION_IN_PROGRESS,
            original_filename=original_filename,
            next_safe_step="Wait for the in-flight upload to finish, then refresh Artículos.",
        )

    try:
        # Idempotent: same content already in ready.
        rel = f"{READY_RELATIVE_PREFIX}{source_slug}.md"
        dest = base_path / rel
        if dest.is_file():
            existing_hash = _content_hash(dest.read_text(encoding="utf-8"))
            if existing_hash == preview.content_hash and mode == MODE_READY_ONLY:
                audit = _write_audit(
                    base_path,
                    operator=operator,
                    original_filename=original_filename,
                    normalized_filename=preview.normalized_filename,
                    content_hash=preview.content_hash,
                    mode=mode,
                    dry_run=False,
                    campaign_id=preview.campaign_id,
                )
                scan_fields = _ready_only_scan_fields()
                return ArticleUploadResult(
                    status=STATUS_IDEMPOTENT,
                    dry_run=False,
                    mode=mode,
                    ok=True,
                    original_filename=original_filename,
                    normalized_filename=preview.normalized_filename,
                    title=preview.title,
                    slug=preview.slug,
                    public_slug=preview.public_slug,
                    publication_date=preview.publication_date,
                    target_intake_location=preview.target_intake_location,
                    selected_strategy=strategy,
                    campaign_id=preview.campaign_id,
                    content_hash=preview.content_hash,
                    audit=audit,
                    frontmatter_completion=completion,
                    source_relative_path=rel,
                    **scan_fields,
                )
            if existing_hash != preview.content_hash:
                return _failed(
                    dry_run=False,
                    mode=mode,
                    error_code=ERROR_DUPLICATE_SLUG,
                    original_filename=original_filename,
                )

        validation, rel, stage_err = _stage_and_validate(
            base_path,
            source_slug=source_slug,
            content=text,
            keep=True,
            environ=environ,
        )
        if stage_err or validation is None or not validation.ok:
            return _failed(
                dry_run=False,
                mode=mode,
                error_code=stage_err or ERROR_VALIDATION_FAILED,
                original_filename=original_filename,
                extra_errors=list(validation.errors) if validation else None,
            )

        campaign_id = validation.campaign_id or preview.campaign_id
        audit = _write_audit(
            base_path,
            operator=operator,
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            content_hash=preview.content_hash,
            mode=mode,
            dry_run=False,
            campaign_id=campaign_id,
        )

        if mode == MODE_READY_ONLY:
            scan_fields = _ready_only_scan_fields()
            return ArticleUploadResult(
                status=STATUS_COMMITTED,
                dry_run=False,
                mode=mode,
                ok=True,
                original_filename=original_filename,
                normalized_filename=preview.normalized_filename,
                title=preview.title,
                slug=preview.slug,
                public_slug=validation.public_slug,
                publication_date=validation.publication_date,
                target_intake_location=preview.target_intake_location,
                selected_strategy=strategy,
                campaign_id=campaign_id,
                content_hash=preview.content_hash,
                planned_linkedin_schedule=preview.planned_linkedin_schedule,
                planned_steps=["write_ready_intake"],
                timeline=[
                    {
                        "step": "write_ready_intake",
                        "status": "completed",
                        "detail": "Left in ready for the next Flow A folder scan.",
                    }
                ],
                audit=audit,
                frontmatter_completion=completion,
                source_relative_path=rel,
                **scan_fields,
            )

        return _run_process_now(
            base_path,
            source_relative_path=rel,
            campaign_id=campaign_id,
            preview=preview,
            audit=audit,
            strategy=strategy,
            environ=environ,
            publish_fn=publish_fn or publish_blog_post,
            package_fn=package_fn or generate_linkedin_package,
            schedule_fn=schedule_fn or schedule_linkedin_distribution,
            complete_fn=complete_fn or complete_flow_a_ready_path,
            original_filename=original_filename,
        )
    finally:
        _release_slug_lock(lock)


def _map_process_error(code: str | None, errors: list[str] | None) -> str:
    blob = " ".join([code or "", *(errors or [])]).lower()
    if "image" in blob or "comfy" in blob:
        return ERROR_IMAGE_GEN_UNAVAILABLE
    if "repo" in blob or "handoff" in blob or "github" in blob or "git" in blob:
        return ERROR_BLOG_HANDOFF_UNAVAILABLE
    if "feasible" in blob or "no_feasible" in blob or "slot" in blob:
        return ERROR_NO_FEASIBLE_SLOTS
    if "already_claimed" in blob or "in_progress" in blob:
        return ERROR_EXECUTION_IN_PROGRESS
    return ERROR_PROCESS_NOW_FAILED


def _run_process_now(
    base_path: Path,
    *,
    source_relative_path: str,
    campaign_id: str | None,
    preview: ArticleUploadResult,
    audit: dict[str, Any],
    strategy: str,
    environ: dict[str, str] | None,
    publish_fn: PublishFn,
    package_fn: PackageFn,
    schedule_fn: ScheduleFn,
    complete_fn: CompleteFn,
    original_filename: str,
) -> ArticleUploadResult:
    timeline: list[dict[str, Any]] = []
    env = environ if environ is not None else os.environ

    # 1) publish (includes image generation + blog handoff per flags)
    try:
        publish_result = publish_fn(
            base_path,
            source_relative_path,
            site_url=DEFAULT_SITE_URL,
            github_pages_repo_path=env.get(ENV_REPO_PATH, "").strip() or None,
            environ=env,
            git_publication=False,
            live_site_confirmation=False,
        )
    except Exception:
        return _failed(
            dry_run=False,
            mode=MODE_PROCESS_NOW,
            error_code=ERROR_UNEXPECTED,
            original_filename=original_filename,
            next_safe_step="Open Recovery Center if a partial campaign was created.",
        )

    publish_dict = (
        publish_result.to_dict() if hasattr(publish_result, "to_dict") else dict(publish_result)
    )
    if publish_dict.get("status") not in {"completed", "success", "ok"}:
        # publish_blog_post uses status values like "published" / "failed"
        status = str(publish_dict.get("status") or "")
        if status not in {"published", "completed", "success", "ok", "idempotent"}:
            err = _map_process_error(
                None, list(publish_dict.get("errors") or [])
            )
            timeline.append({"step": "publish_blog", "status": "failed", "detail": status})
            return ArticleUploadResult(
                status=STATUS_FAILED,
                dry_run=False,
                mode=MODE_PROCESS_NOW,
                ok=False,
                original_filename=original_filename,
                normalized_filename=preview.normalized_filename,
                title=preview.title,
                slug=preview.slug,
                public_slug=preview.public_slug,
                publication_date=preview.publication_date,
                campaign_id=publish_dict.get("campaign_id") or campaign_id,
                content_hash=preview.content_hash,
                timeline=timeline,
                audit=audit,
                frontmatter_completion=preview.frontmatter_completion,
                error_code=err,
                error=_operator_message(err),
                errors=list(publish_dict.get("errors") or [err]),
                incomplete=True,
                next_safe_step="Open Recovery Center or fix the reported publish/image issue.",
                source_relative_path=source_relative_path,
            )

    campaign_id = publish_dict.get("campaign_id") or campaign_id
    timeline.append({"step": "publish_blog", "status": "completed"})

    # 2) LinkedIn package
    try:
        package_result = package_fn(
            base_path,
            campaign_id=campaign_id,
            source_relative_path=source_relative_path,
            environ=env,
        )
    except Exception:
        return ArticleUploadResult(
            status=STATUS_PARTIAL,
            dry_run=False,
            mode=MODE_PROCESS_NOW,
            ok=False,
            campaign_id=campaign_id,
            timeline=timeline,
            audit=audit,
            frontmatter_completion=preview.frontmatter_completion,
            error_code=ERROR_PROCESS_NOW_FAILED,
            error=_operator_message(ERROR_PROCESS_NOW_FAILED),
            incomplete=True,
            next_safe_step="Open Recovery Center to resume packaging.",
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            slug=preview.slug,
            content_hash=preview.content_hash,
            source_relative_path=source_relative_path,
        )
    package_dict = (
        package_result.to_dict() if hasattr(package_result, "to_dict") else dict(package_result)
    )
    if str(package_dict.get("status") or "") not in {
        "completed",
        "success",
        "ok",
        "generated",
        "idempotent",
    }:
        err = _map_process_error(None, list(package_dict.get("errors") or []))
        timeline.append({"step": "generate_linkedin_package", "status": "failed"})
        return ArticleUploadResult(
            status=STATUS_PARTIAL,
            dry_run=False,
            mode=MODE_PROCESS_NOW,
            ok=False,
            campaign_id=campaign_id,
            timeline=timeline,
            audit=audit,
            frontmatter_completion=preview.frontmatter_completion,
            error_code=err,
            error=_operator_message(err),
            errors=list(package_dict.get("errors") or [err]),
            incomplete=True,
            next_safe_step="Open Recovery Center to resume LinkedIn packaging.",
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            slug=preview.slug,
            content_hash=preview.content_hash,
            source_relative_path=source_relative_path,
        )
    timeline.append({"step": "generate_linkedin_package", "status": "completed"})

    # 3) schedule (NOT LinkedIn API publish)
    try:
        schedule_result = schedule_fn(
            base_path,
            campaign_id=campaign_id,
            source_relative_path=source_relative_path,
            strategy=strategy,
        )
    except Exception:
        return ArticleUploadResult(
            status=STATUS_PARTIAL,
            dry_run=False,
            mode=MODE_PROCESS_NOW,
            ok=False,
            campaign_id=campaign_id,
            timeline=timeline,
            audit=audit,
            frontmatter_completion=preview.frontmatter_completion,
            error_code=ERROR_PROCESS_NOW_FAILED,
            error=_operator_message(ERROR_PROCESS_NOW_FAILED),
            incomplete=True,
            next_safe_step="Open Recovery Center to resume scheduling.",
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            slug=preview.slug,
            content_hash=preview.content_hash,
            source_relative_path=source_relative_path,
        )
    schedule_dict = (
        schedule_result.to_dict() if hasattr(schedule_result, "to_dict") else dict(schedule_result)
    )
    sched_status = str(schedule_dict.get("status") or "")
    if sched_status not in {"completed", "success", "ok", "scheduled", "idempotent"}:
        err = _map_process_error(None, list(schedule_dict.get("errors") or []))
        if any("feasible" in e or "slot" in e for e in (schedule_dict.get("errors") or [])):
            err = ERROR_NO_FEASIBLE_SLOTS
        timeline.append({"step": "schedule_linkedin_distribution", "status": "failed"})
        return ArticleUploadResult(
            status=STATUS_PARTIAL,
            dry_run=False,
            mode=MODE_PROCESS_NOW,
            ok=False,
            campaign_id=campaign_id,
            timeline=timeline,
            audit=audit,
            frontmatter_completion=preview.frontmatter_completion,
            error_code=err,
            error=_operator_message(err),
            errors=list(schedule_dict.get("errors") or [err]),
            incomplete=True,
            next_safe_step="Open Calendar or Recovery Center; LinkedIn is scheduled≠live.",
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            slug=preview.slug,
            content_hash=preview.content_hash,
            source_relative_path=source_relative_path,
        )
    timeline.append({"step": "schedule_linkedin_distribution", "status": "completed"})

    # 4) ready-path completion (lifecycle + calendar)
    try:
        complete_result = complete_fn(
            base_path,
            campaign_id=campaign_id,
            source_relative_path=source_relative_path,
            update_calendar=True,
        )
    except Exception:
        timeline.append({"step": "complete_flow_a_ready_path", "status": "failed"})
        return ArticleUploadResult(
            status=STATUS_PARTIAL,
            dry_run=False,
            mode=MODE_PROCESS_NOW,
            ok=False,
            campaign_id=campaign_id,
            timeline=timeline,
            audit=audit,
            frontmatter_completion=preview.frontmatter_completion,
            error_code=ERROR_PROCESS_NOW_FAILED,
            error=_operator_message(ERROR_PROCESS_NOW_FAILED),
            incomplete=True,
            next_safe_step="Open Recovery Center to complete source lifecycle.",
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            slug=preview.slug,
            content_hash=preview.content_hash,
            source_relative_path=source_relative_path,
        )
    complete_dict = (
        complete_result.to_dict() if hasattr(complete_result, "to_dict") else dict(complete_result)
    )
    complete_status = str(complete_dict.get("status") or "")
    if complete_status not in {"completed", "success", "ok", "skipped", "partial"}:
        timeline.append({"step": "complete_flow_a_ready_path", "status": "failed"})
        return ArticleUploadResult(
            status=STATUS_PARTIAL,
            dry_run=False,
            mode=MODE_PROCESS_NOW,
            ok=False,
            campaign_id=campaign_id,
            timeline=timeline,
            audit=audit,
            frontmatter_completion=preview.frontmatter_completion,
            error_code=ERROR_PROCESS_NOW_FAILED,
            error=_operator_message(ERROR_PROCESS_NOW_FAILED),
            errors=list(complete_dict.get("errors") or []),
            incomplete=True,
            next_safe_step="Open Recovery Center to finish lifecycle/calendar.",
            original_filename=original_filename,
            normalized_filename=preview.normalized_filename,
            slug=preview.slug,
            content_hash=preview.content_hash,
            source_relative_path=source_relative_path,
        )
    timeline.append(
        {
            "step": "complete_flow_a_ready_path",
            "status": "completed" if complete_status != "partial" else "partial",
        }
    )

    return ArticleUploadResult(
        status=STATUS_COMMITTED if complete_status != "partial" else STATUS_PARTIAL,
        dry_run=False,
        mode=MODE_PROCESS_NOW,
        ok=complete_status in {"completed", "success", "ok", "skipped"},
        original_filename=original_filename,
        normalized_filename=preview.normalized_filename,
        title=preview.title,
        slug=preview.slug,
        public_slug=preview.public_slug,
        publication_date=preview.publication_date,
        target_intake_location=preview.target_intake_location,
        selected_strategy=strategy,
        campaign_id=campaign_id,
        content_hash=preview.content_hash,
        planned_linkedin_schedule=preview.planned_linkedin_schedule,
        planned_steps=list(preview.planned_steps),
        timeline=timeline,
        audit=audit,
        frontmatter_completion=preview.frontmatter_completion,
        source_relative_path=source_relative_path,
        incomplete=complete_status == "partial",
        next_safe_step=(
            "Scheduled on LinkedIn is not live on LinkedIn. Due-publication still controls send."
            if complete_status != "partial"
            else "Open Recovery Center — completion was partial."
        ),
    )
