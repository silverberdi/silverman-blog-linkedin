"""US-117 X publication channel backed by Buffer.

Silverman owns draft, image, and schedule metadata. Buffer is only called when a
scheduled X post is due, or when an operator explicitly publishes now.
"""

from __future__ import annotations

import copy
import hashlib
import os
import re
import shutil
from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable, Mapping

import yaml

from silverman_blog_linkedin.buffer_client import (
    BufferHttpClientProtocol,
    BufferPostResult,
    create_buffer_x_post,
)
from silverman_blog_linkedin.campaign_lifecycle import (
    FLOW_A,
    CampaignLifecycleError,
    compute_source_content_sha256,
    normalize_scheduled_at_utc,
    read_campaign_metadata,
    validate_campaign_id,
    write_campaign_metadata,
)
from silverman_blog_linkedin.comfyui_client import (
    ComfyUIClientProtocol,
    ComfyUIHttpClient,
)
from silverman_blog_linkedin.comfyui_config import load_comfyui_settings
from silverman_blog_linkedin.derivative_generation_queue import (
    DerivativeFailureClass,
    DerivativeQueueItem,
    DerivativeQueueState,
    DerivativeQueueStore,
    classify_derivative_failure,
)
from silverman_blog_linkedin.github_pages_publish import (
    DEFAULT_SITE_URL,
    ENV_REPO_PATH,
    ENV_SITE_URL,
    PublishError,
    validate_repo_layout,
)
from silverman_blog_linkedin.run_metadata import utc_now_iso
from silverman_blog_linkedin.x_publication_config import (
    XPublicationSettingsLoadResult,
    load_x_publication_settings,
)
from silverman_blog_linkedin.x_publication_control import (
    DISABLED_ERROR,
    load_x_publication_control,
)
from silverman_blog_linkedin.x_prompt import (
    X_TEXT_GENERATION_FAILED,
    build_x_chat_messages,
    parse_x_generation,
    validate_x_text_quality,
)
from silverman_blog_linkedin.x_public_assets import (
    X_PUBLIC_ASSET_CONFIG_INVALID,
    XPublicAssetUploadResult,
    upload_x_public_image,
)

X_DISTRIBUTION_KEY = "x_distribution"
X_PROVIDER_BUFFER = "buffer"
X_STRATEGY = "flow_a_x_buffer_v1"
X_POST_COUNT = 4
X_MAX_CHARS = 280
X_IMAGE_SEED_MAX = 2_147_483_647

X_POSTS_RELATIVE = Path("x-posts/generated")
X_PUBLIC_IMAGES_RELATIVE = Path("assets/images/x")

STATUS_COMPLETED = "completed"
STATUS_FAILED = "failed"
STATUS_SKIPPED = "skipped"

PUBLISH_STATE_SCHEDULED = "scheduled"
PUBLISH_STATE_PUBLISHED = "published"
PUBLISH_STATE_FAILED = "failed"
PUBLISH_STATE_CANCELLED = "cancelled"

X_CAMPAIGN_NOT_FOUND = "x_campaign_not_found"
X_CAMPAIGN_NOT_FLOW_A = "x_campaign_not_flow_a"
X_MISSING_PUBLIC_URL = "x_missing_public_url"
X_SOURCE_MARKDOWN_MISSING = "x_source_markdown_missing"
X_METADATA_WRITE_FAILED = "x_metadata_write_failed"
X_ALREADY_GENERATED = "x_distribution_already_generated"
X_POST_NOT_FOUND = "x_post_not_found"
X_POST_NOT_PUBLISHABLE = "x_post_not_publishable"
X_POST_NOT_DUE = "x_post_not_due"
X_ALREADY_PUBLISHED = "x_post_already_published"
X_PUBLICATION_NOT_ENABLED = "x_publication_not_enabled"
X_PUBLICATION_CONFIG_INVALID = "x_publication_config_invalid"
X_IMAGE_GENERATION_FAILED = "x_image_generation_failed"
X_IMAGE_FALLBACK_BLOG_IMAGE = "x_image_fallback_blog_image"
X_PUBLIC_IMAGE_HANDOFF_FAILED = "x_public_image_handoff_failed"
X_PUBLIC_IMAGE_URL_MISSING = "x_public_image_url_missing"
X_DRAFT_INVALID = "x_draft_invalid"

ANGLES: tuple[tuple[str, str], ...] = (
    ("angle-01-principle", "principio"),
    ("angle-02-antipattern", "anti-patron"),
    ("angle-03-practical", "practica"),
    ("angle-04-provocative", "provocacion"),
)

X_NEGATIVE_PROMPT = (
    "low quality, blurry, text overlay, logo, watermark, UI screenshot, distorted "
    "hands, photographic stock cliche"
)


@dataclass(frozen=True)
class XPostSummary:
    x_post_id: str
    angle: str
    text: str
    scheduled_at_utc: str
    publish_state: str
    artifact_relative_path: str
    image_relative_path: str
    public_image_url: str | None
    buffer_post_id: str | None = None


@dataclass(frozen=True)
class XGenerateDistributionResult:
    status: str
    campaign_id: str | None
    dry_run: bool
    skipped: bool = False
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    posts: list[XPostSummary] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            **asdict(self),
            "posts": [asdict(post) for post in self.posts],
        }


@dataclass(frozen=True)
class XPublicationPostResult:
    status: str
    campaign_id: str
    x_post_id: str
    dry_run: bool
    skipped: bool = False
    publish_state: str | None = None
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    buffer_post_id: str | None = None
    http_status: int | None = None
    retryable: bool | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class XPublishDueResult:
    status: str
    dry_run: bool
    publish_now: bool
    results: list[XPublicationPostResult] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            **asdict(self),
            "results": [result.to_dict() for result in self.results],
        }


@dataclass(frozen=True)
class XHealthResult:
    status: str
    provider: str
    publication_enabled: bool
    buffer_api_key_configured: bool
    buffer_x_channel_configured: bool
    last_successful_publish_at: str | None
    blockers: list[str] = field(default_factory=list)
    affected_posts: list[dict[str, Any]] = field(default_factory=list)
    control_enabled: bool = False
    control_source: str = "environment"
    control_updated_at_utc: str | None = None
    control_updated_by: str | None = None
    control_reason: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def _parse_frontmatter(markdown: str) -> tuple[dict[str, Any], str]:
    if not markdown.startswith("---"):
        return {}, markdown
    parts = markdown.split("---", 2)
    if len(parts) < 3:
        return {}, markdown
    try:
        data = yaml.safe_load(parts[1]) or {}
    except yaml.YAMLError:
        return {}, parts[2]
    return (data if isinstance(data, dict) else {}), parts[2]


def _campaign_public_url(campaign: dict[str, Any]) -> str | None:
    direct = campaign.get("source_public_url")
    if isinstance(direct, str) and direct.strip():
        return direct.strip()
    blog_publish = campaign.get("blog_publish")
    if isinstance(blog_publish, dict):
        url = blog_publish.get("public_url")
        if isinstance(url, str) and url.strip():
            return url.strip()
    return None


def _source_relative(campaign: dict[str, Any]) -> str | None:
    value = campaign.get("source_relative_path")
    return value.strip().lstrip("/") if isinstance(value, str) and value.strip() else None


def _read_article(base_path: Path, campaign: dict[str, Any]) -> tuple[dict[str, Any], str] | None:
    relative = _source_relative(campaign)
    if not relative:
        return None
    source = (base_path / relative).resolve()
    try:
        source.relative_to(base_path.resolve())
    except ValueError:
        return None
    if not source.is_file():
        return None
    try:
        return _parse_frontmatter(source.read_text(encoding="utf-8"))
    except OSError:
        return None


def _slug(campaign: dict[str, Any]) -> str:
    value = campaign.get("public_slug") or campaign.get("source_slug") or "article"
    return re.sub(r"[^a-z0-9-]+", "-", str(value).lower()).strip("-") or "article"


def _title(campaign: dict[str, Any], frontmatter: dict[str, Any]) -> str:
    for value in (frontmatter.get("title"), campaign.get("title"), campaign.get("public_slug")):
        if isinstance(value, str) and value.strip():
            return value.strip()
    return _slug(campaign).replace("-", " ").title()


def _description(frontmatter: dict[str, Any], body: str) -> str:
    description = frontmatter.get("description")
    if isinstance(description, str) and description.strip():
        return description.strip()
    compact = " ".join(line.strip() for line in body.splitlines() if line.strip())
    return compact[:240]


def _schedule_start(now: datetime, start_at_utc: str | None) -> datetime:
    if start_at_utc:
        try:
            text = normalize_scheduled_at_utc(start_at_utc)
            return datetime.strptime(text, "%Y-%m-%dT%H:%M:%SZ").replace(
                tzinfo=timezone.utc
            )
        except CampaignLifecycleError:
            pass
    anchor = now.replace(hour=16, minute=0, second=0, microsecond=0)
    if anchor <= now:
        anchor = anchor + timedelta(days=1)
    return anchor


def _planned_schedule(now: datetime, start_at_utc: str | None) -> list[str]:
    start = _schedule_start(now, start_at_utc)
    return [
        (start + timedelta(days=offset)).strftime("%Y-%m-%dT%H:%M:%SZ")
        for offset in (0, 1, 2, 3)
    ]


def _default_x_texts(title: str, description: str, public_url: str) -> list[str]:
    seeds = [
        f"The useful question behind {title}: what decision becomes cheaper when the boundary is explicit? {public_url}",
        f"A common architecture shortcut solves today's symptom and creates tomorrow's ownership problem. That trade-off deserves a name. {public_url}",
        f"A practical test for {title}: can the team explain the failure mode before choosing the tool? If not, the design is premature. {public_url}",
        f"The strongest architecture move in {title} is not adding complexity. It is making one constraint and one owner visible. {public_url}",
    ]
    if description:
        seeds[1] = f"{description[:150].rstrip('.')} — the trade-off is where the architecture becomes real. {public_url}"
    return [_fit_x_text(text, public_url) for text in seeds]


def _fit_x_text(text: str, public_url: str) -> str:
    compact = re.sub(r"\s+", " ", text).strip()
    if public_url not in compact:
        compact = f"{compact} {public_url}".strip()
    if len(compact) <= X_MAX_CHARS:
        return compact
    spare = X_MAX_CHARS - len(public_url) - 4
    return f"{compact[:max(spare, 20)].rstrip()}... {public_url}"


def _validate_x_text(text: str, public_url: str) -> bool:
    compact = text.strip()
    return bool(compact) and len(compact) <= X_MAX_CHARS and compact.count(public_url) == 1


def _artifact_relative(campaign_id: str, x_post_id: str) -> str:
    return str(X_POSTS_RELATIVE / campaign_id / f"{x_post_id}.md")


def _image_relative(campaign_id: str, x_post_id: str) -> str:
    return str(X_POSTS_RELATIVE / campaign_id / f"{x_post_id}.png")


def _public_image_relative(campaign_id: str, x_post_id: str) -> str:
    return str(X_PUBLIC_IMAGES_RELATIVE / campaign_id / f"{x_post_id}.png")


def _site_url(environ: Mapping[str, str] | None) -> str:
    return (environ or {}).get(ENV_SITE_URL, DEFAULT_SITE_URL).rstrip("/")


def _public_image_url(environ: Mapping[str, str] | None, campaign_id: str, x_post_id: str) -> str:
    return f"{_site_url(environ)}/{_public_image_relative(campaign_id, x_post_id)}"


def _queue_x_post(
    base_path: Path,
    *,
    campaign_id: str,
    x_post_id: str,
    state: DerivativeQueueState,
    diagnostics: str | None = None,
    failure_class: DerivativeFailureClass | None = None,
    attempts: int = 0,
) -> None:
    DerivativeQueueStore(
        base_path / ".silverman" / "derivative_queue.json"
    ).upsert(
        DerivativeQueueItem(
            queue_id=f"x:{campaign_id}:{x_post_id}",
            article_id=campaign_id,
            campaign_id=campaign_id,
            derivative_kind=f"x:{x_post_id}",
            artifact_id=_artifact_relative(campaign_id, x_post_id),
            state=state,
            failure_class=failure_class,
            attempts=attempts,
            diagnostics=diagnostics,
        )
    )


def _blog_public_image_url(
    campaign: Mapping[str, Any],
    environ: Mapping[str, str] | None,
) -> tuple[str, str] | None:
    blog_publish = campaign.get("blog_publish")
    if not isinstance(blog_publish, Mapping):
        return None
    public_repo_image_path = blog_publish.get("public_repo_image_path")
    if not isinstance(public_repo_image_path, str) or not public_repo_image_path.strip():
        return None
    relative = public_repo_image_path.strip().lstrip("/")
    return relative, f"{_site_url(environ)}/{relative}"


def _write_text_artifact(base_path: Path, relative: str, text: str, *, dry_run: bool) -> None:
    if dry_run:
        return
    target = (base_path / relative).resolve()
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding="utf-8")


def _write_image_artifacts(
    base_path: Path,
    *,
    campaign_id: str,
    x_post_id: str,
    png_bytes: bytes,
    environ: Mapping[str, str] | None,
    dry_run: bool,
) -> tuple[str, str | None, str | None]:
    relative = _image_relative(campaign_id, x_post_id)
    if dry_run:
        return relative, _public_image_url(environ, campaign_id, x_post_id), None
    target = (base_path / relative).resolve()
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(png_bytes)

    public_asset = upload_x_public_image(
        campaign_id=campaign_id,
        x_post_id=x_post_id,
        png_bytes=png_bytes,
        environ=environ,
    )
    if public_asset.public_url:
        return relative, public_asset.public_url, None
    if public_asset.error_code and public_asset.error_code != X_PUBLIC_ASSET_CONFIG_INVALID:
        return relative, None, public_asset.error_code

    repo_raw = (environ or os.environ).get(ENV_REPO_PATH, "").strip()
    if not repo_raw:
        return relative, None, X_PUBLIC_IMAGE_HANDOFF_FAILED
    repo_path = Path(repo_raw).expanduser().resolve()
    try:
        validate_repo_layout(repo_path)
    except PublishError:
        return relative, None, X_PUBLIC_IMAGE_HANDOFF_FAILED
    public_relative = _public_image_relative(campaign_id, x_post_id)
    public_target = (repo_path / public_relative).resolve()
    try:
        public_target.relative_to(repo_path)
    except ValueError:
        return relative, None, X_PUBLIC_IMAGE_HANDOFF_FAILED
    try:
        public_target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(target, public_target)
    except OSError:
        return relative, None, X_PUBLIC_IMAGE_HANDOFF_FAILED
    return relative, _public_image_url(environ, campaign_id, x_post_id), None


def _publish_existing_image_asset(
    base_path: Path,
    *,
    campaign_id: str,
    entry: Mapping[str, Any],
    environ: Mapping[str, str] | None,
) -> XPublicAssetUploadResult | None:
    x_post_id = entry.get("x_post_id")
    image_relative = entry.get("image_relative_path")
    if not isinstance(x_post_id, str) or not isinstance(image_relative, str):
        return None
    source = (base_path / image_relative).resolve()
    try:
        source.relative_to(base_path.resolve())
    except ValueError:
        return None
    if not source.is_file():
        return None
    try:
        png_bytes = source.read_bytes()
    except OSError:
        return None
    return upload_x_public_image(
        campaign_id=campaign_id,
        x_post_id=x_post_id,
        png_bytes=png_bytes,
        environ=environ,
    )


def _generate_image(
    *,
    title: str,
    angle_label: str,
    description: str,
    client: ComfyUIClientProtocol | None,
    environ: Mapping[str, str] | None,
    seed: int,
) -> tuple[bytes | None, str, str | None]:
    prompt = (
        "Editorial illustration for a software architecture article. "
        f"Topic: {title}. Angle: {angle_label}. Context: {description[:220]}. "
        "Modern abstract technical metaphor, polished, no text, no logos, high contrast."
    )
    config = load_comfyui_settings(environ)
    settings = config.settings
    if not settings.enabled:
        return None, prompt, X_IMAGE_GENERATION_FAILED
    owns_client = False
    image_client = client
    if image_client is None:
        image_client = ComfyUIHttpClient(settings)
        owns_client = True
    try:
        result = image_client.generate_image(
            positive_prompt=prompt,
            negative_prompt=X_NEGATIVE_PROMPT,
            width=settings.image_width,
            height=settings.image_height,
            seed=seed,
        )
    finally:
        if owns_client and hasattr(image_client, "close"):
            image_client.close()
    if result.error_code or not result.png_bytes:
        return None, prompt, result.error_code or X_IMAGE_GENERATION_FAILED
    return result.png_bytes, prompt, None


def _stable_comfyui_seed(seed_basis: str, *, offset: int = 0) -> int:
    """Return a deterministic ComfyUI-safe positive seed."""
    raw = int(hashlib.sha256(seed_basis.encode("utf-8")).hexdigest()[:8], 16)
    return ((raw + offset) % X_IMAGE_SEED_MAX) + 1


def _post_summary(entry: dict[str, Any]) -> XPostSummary:
    return XPostSummary(
        x_post_id=str(entry.get("x_post_id") or ""),
        angle=str(entry.get("angle") or ""),
        text=str(entry.get("text") or ""),
        scheduled_at_utc=str(entry.get("scheduled_at_utc") or ""),
        publish_state=str(entry.get("publish_state") or ""),
        artifact_relative_path=str(entry.get("artifact_relative_path") or ""),
        image_relative_path=str(entry.get("image_relative_path") or ""),
        public_image_url=entry.get("public_image_url")
        if isinstance(entry.get("public_image_url"), str)
        else None,
        buffer_post_id=entry.get("buffer_post_id")
        if isinstance(entry.get("buffer_post_id"), str)
        else None,
    )


def generate_x_distribution(
    base_path: Path,
    *,
    campaign_id: str,
    dry_run: bool = True,
    start_at_utc: str | None = None,
    environ: Mapping[str, str] | None = None,
    comfyui_client: ComfyUIClientProtocol | None = None,
    generate_content: Callable[[Any, list[dict[str, str]]], Any] | None = None,
    deepseek_settings: Any | None = None,
) -> XGenerateDistributionResult:
    """Generate and schedule four X posts for a Flow A article."""
    try:
        validate_campaign_id(campaign_id)
    except CampaignLifecycleError:
        return XGenerateDistributionResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            dry_run=dry_run,
            errors=[X_CAMPAIGN_NOT_FOUND],
        )
    campaign = read_campaign_metadata(base_path, campaign_id)
    if not isinstance(campaign, dict):
        return XGenerateDistributionResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            dry_run=dry_run,
            errors=[X_CAMPAIGN_NOT_FOUND],
        )
    if campaign.get("flow") != FLOW_A:
        return XGenerateDistributionResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            dry_run=dry_run,
            errors=[X_CAMPAIGN_NOT_FLOW_A],
        )
    existing = campaign.get(X_DISTRIBUTION_KEY)
    if isinstance(existing, dict) and existing.get("posts"):
        posts = [
            _post_summary(entry)
            for entry in existing.get("posts", [])
            if isinstance(entry, dict)
        ]
        return XGenerateDistributionResult(
            status=STATUS_SKIPPED,
            campaign_id=campaign_id,
            dry_run=dry_run,
            skipped=True,
            warnings=[X_ALREADY_GENERATED],
            posts=posts,
        )
    public_url = _campaign_public_url(campaign)
    if not public_url:
        return XGenerateDistributionResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            dry_run=dry_run,
            errors=[X_MISSING_PUBLIC_URL],
        )
    article = _read_article(base_path, campaign)
    if article is None:
        return XGenerateDistributionResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            dry_run=dry_run,
            errors=[X_SOURCE_MARKDOWN_MISSING],
        )
    frontmatter, body = article
    title = _title(campaign, frontmatter)
    description = _description(frontmatter, body)
    texts = _default_x_texts(title, description, public_url)
    if not dry_run and generate_content is not None and deepseek_settings is not None:
        generation = generate_content(
            deepseek_settings,
            build_x_chat_messages(title=title, description=description, body=body, url=public_url),
        )
        generated = parse_x_generation(getattr(generation, "content", None))
        if generated is None:
            return XGenerateDistributionResult(
                status=STATUS_FAILED,
                campaign_id=campaign_id,
                dry_run=dry_run,
                errors=[X_TEXT_GENERATION_FAILED],
            )
        quality_error = validate_x_text_quality(generated, public_url, X_MAX_CHARS)
        if quality_error:
            return XGenerateDistributionResult(
                status=STATUS_FAILED,
                campaign_id=campaign_id,
                dry_run=dry_run,
                errors=[quality_error],
            )
        texts = [_fit_x_text(text, public_url) for text in generated]
    quality_error = validate_x_text_quality(texts, public_url, X_MAX_CHARS)
    if quality_error:
        return XGenerateDistributionResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            dry_run=dry_run,
            errors=[quality_error],
        )
    schedule = _planned_schedule(datetime.now(timezone.utc), start_at_utc)
    posts: list[dict[str, Any]] = []
    errors: list[str] = []
    warnings: list[str] = []
    now_iso = utc_now_iso()
    source_sha = str(campaign.get("source_content_sha256") or "")
    if not source_sha:
        source_sha = compute_source_content_sha256(body)
    fallback_blog_image = _blog_public_image_url(campaign, environ)

    for index, ((x_post_id, angle_label), text, scheduled_at) in enumerate(
        zip(ANGLES, texts, schedule, strict=True)
    ):
        if not _validate_x_text(text, public_url):
            errors.append(X_DRAFT_INVALID)
            if not dry_run:
                failure_class = classify_derivative_failure(X_DRAFT_INVALID, X_DRAFT_INVALID)
                _queue_x_post(
                    base_path,
                    campaign_id=campaign_id,
                    x_post_id=x_post_id,
                    state=DerivativeQueueState.FAILED,
                    failure_class=failure_class,
                    attempts=1,
                    diagnostics=X_DRAFT_INVALID,
                )
            break
        if not dry_run:
            _queue_x_post(
                base_path,
                campaign_id=campaign_id,
                x_post_id=x_post_id,
                state=DerivativeQueueState.RUNNING,
            )
        seed_basis = f"{campaign_id}:{x_post_id}:{source_sha}"
        seed = _stable_comfyui_seed(seed_basis, offset=index)
        png_bytes, image_prompt, image_error = _generate_image(
            title=title,
            angle_label=angle_label,
            description=description,
            client=comfyui_client,
            environ=environ,
            seed=seed,
        )
        if image_error or png_bytes is None:
            if fallback_blog_image is None:
                error_code = image_error or X_IMAGE_GENERATION_FAILED
                errors.append(error_code)
                if not dry_run:
                    _queue_x_post(
                        base_path,
                        campaign_id=campaign_id,
                        x_post_id=x_post_id,
                        state=DerivativeQueueState.RETRYABLE_FAILED,
                        failure_class=classify_derivative_failure(error_code, error_code),
                        attempts=1,
                        diagnostics=error_code,
                    )
                break
            image_relative, public_image_url = fallback_blog_image
            image_status = "fallback_blog_image"
            image_error_code = image_error or X_IMAGE_GENERATION_FAILED
            warnings.append(X_IMAGE_FALLBACK_BLOG_IMAGE)
        else:
            image_relative, public_image_url, handoff_error = _write_image_artifacts(
                base_path,
                campaign_id=campaign_id,
                x_post_id=x_post_id,
                png_bytes=png_bytes,
                environ=environ,
                dry_run=dry_run,
            )
            if handoff_error:
                errors.append(handoff_error)
                if not dry_run:
                    _queue_x_post(
                        base_path,
                        campaign_id=campaign_id,
                        x_post_id=x_post_id,
                        state=DerivativeQueueState.FAILED,
                        failure_class=DerivativeFailureClass.UNKNOWN,
                        attempts=1,
                        diagnostics=handoff_error,
                    )
                break
            image_status = "generated"
            image_error_code = None
        artifact_relative = _artifact_relative(campaign_id, x_post_id)
        _write_text_artifact(base_path, artifact_relative, text, dry_run=dry_run)
        posts.append(
            {
                "x_post_id": x_post_id,
                "angle": angle_label,
                "text": text,
                "content_sha256": compute_source_content_sha256(text),
                "artifact_relative_path": artifact_relative,
                "image_relative_path": image_relative,
                "image_prompt": image_prompt,
                "image_status": image_status,
                "image_error_code": image_error_code,
                "public_image_url": public_image_url,
                "source_public_url": public_url,
                "scheduled_at_utc": scheduled_at,
                "publish_state": PUBLISH_STATE_SCHEDULED,
                "provider": X_PROVIDER_BUFFER,
                "publication_attempts": [],
                "created_at_utc": now_iso,
                "updated_at_utc": now_iso,
            }
        )
        if not dry_run:
            _queue_x_post(
                base_path,
                campaign_id=campaign_id,
                x_post_id=x_post_id,
                state=DerivativeQueueState.COMPLETED,
            )
    if errors:
        return XGenerateDistributionResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            dry_run=dry_run,
            errors=sorted(set(errors)),
            posts=[_post_summary(post) for post in posts],
        )

    if not dry_run:
        working = copy.deepcopy(campaign)
        working[X_DISTRIBUTION_KEY] = {
            "provider": X_PROVIDER_BUFFER,
            "strategy": X_STRATEGY,
            "quantity": X_POST_COUNT,
            "scheduled_by": "silverman",
            "source_public_url": public_url,
            "generated_at_utc": now_iso,
            "updated_at_utc": now_iso,
            "warnings": sorted(set(warnings)),
            "posts": posts,
        }
        write_result = write_campaign_metadata(base_path, campaign_id, working)
        if not write_result.written:
            return XGenerateDistributionResult(
                status=STATUS_FAILED,
                campaign_id=campaign_id,
                dry_run=dry_run,
                errors=[write_result.error_code or X_METADATA_WRITE_FAILED],
            )

    return XGenerateDistributionResult(
        status=STATUS_COMPLETED,
        campaign_id=campaign_id,
        dry_run=dry_run,
        warnings=sorted(set(warnings)),
        posts=[_post_summary(post) for post in posts],
    )


def _parse_utc(value: str | None) -> datetime | None:
    if not isinstance(value, str) or not value.strip():
        return None
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _find_post(campaign: dict[str, Any], x_post_id: str) -> tuple[dict[str, Any] | None, list[dict[str, Any]]]:
    distribution = campaign.get(X_DISTRIBUTION_KEY)
    posts = distribution.get("posts") if isinstance(distribution, dict) else None
    if not isinstance(posts, list):
        return None, []
    for entry in posts:
        if isinstance(entry, dict) and entry.get("x_post_id") == x_post_id:
            return entry, posts
    return None, posts


def _settings_blockers(settings_load: XPublicationSettingsLoadResult) -> list[str]:
    blockers: list[str] = []
    if not settings_load.settings.publication_enabled:
        blockers.append(X_PUBLICATION_NOT_ENABLED)
    blockers.extend(settings_load.errors)
    return blockers


def _append_attempt(entry: dict[str, Any], attempt: dict[str, Any]) -> None:
    attempts = entry.get("publication_attempts")
    if not isinstance(attempts, list):
        attempts = []
    attempts.append(attempt)
    entry["publication_attempts"] = attempts


def _publish_one(
    base_path: Path,
    *,
    campaign_id: str,
    x_post_id: str,
    dry_run: bool,
    publish_now: bool,
    now: datetime,
    settings_load: XPublicationSettingsLoadResult,
    environ: Mapping[str, str] | None,
    buffer_http_client: BufferHttpClientProtocol | None,
) -> XPublicationPostResult:
    campaign = read_campaign_metadata(base_path, campaign_id)
    if not isinstance(campaign, dict):
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_CAMPAIGN_NOT_FOUND],
        )
    entry, _posts = _find_post(campaign, x_post_id)
    if entry is None:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_POST_NOT_FOUND],
        )
    state = entry.get("publish_state")
    if state == PUBLISH_STATE_PUBLISHED:
        return XPublicationPostResult(
            status=STATUS_SKIPPED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            skipped=True,
            publish_state=PUBLISH_STATE_PUBLISHED,
            warnings=[X_ALREADY_PUBLISHED],
            buffer_post_id=entry.get("buffer_post_id")
            if isinstance(entry.get("buffer_post_id"), str)
            else None,
        )
    if state not in {PUBLISH_STATE_SCHEDULED, PUBLISH_STATE_FAILED}:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state) if state else None,
            errors=[X_POST_NOT_PUBLISHABLE],
        )
    due = _parse_utc(entry.get("scheduled_at_utc") if isinstance(entry.get("scheduled_at_utc"), str) else None)
    if not publish_now and (due is None or due > now):
        return XPublicationPostResult(
            status=STATUS_SKIPPED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            skipped=True,
            publish_state=str(state),
            warnings=[X_POST_NOT_DUE],
        )
    control = load_x_publication_control(environ=environ)
    if not dry_run and settings_load.settings.publication_enabled and not control.enabled:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            errors=[DISABLED_ERROR],
            retryable=False,
        )
    text = entry.get("text")
    public_url = entry.get("source_public_url") or _campaign_public_url(campaign)
    if not isinstance(text, str) or not isinstance(public_url, str) or not _validate_x_text(text, public_url):
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            errors=[X_DRAFT_INVALID],
        )
    image_url = entry.get("public_image_url")
    repaired_public_asset: XPublicAssetUploadResult | None = None
    if not dry_run:
        repaired_public_asset = _publish_existing_image_asset(
            base_path,
            campaign_id=campaign_id,
            entry=entry,
            environ=environ,
        )
        if repaired_public_asset and repaired_public_asset.public_url:
            image_url = repaired_public_asset.public_url
        elif (
            repaired_public_asset
            and repaired_public_asset.error_code
            and repaired_public_asset.error_code != X_PUBLIC_ASSET_CONFIG_INVALID
        ):
            return XPublicationPostResult(
                status=STATUS_FAILED,
                campaign_id=campaign_id,
                x_post_id=x_post_id,
                dry_run=dry_run,
                publish_state=str(state),
                errors=[repaired_public_asset.error_code],
                http_status=repaired_public_asset.http_status,
                retryable=True,
            )
    if not isinstance(image_url, str) or not image_url.strip():
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            errors=[X_PUBLIC_IMAGE_URL_MISSING],
        )
    blockers = _settings_blockers(settings_load)
    if blockers:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            errors=blockers or [X_PUBLICATION_CONFIG_INVALID],
        )
    if dry_run:
        return XPublicationPostResult(
            status=STATUS_COMPLETED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            warnings=["x_publish_dry_run"],
        )

    # Re-read immediately before the external provider request to close the
    # race where an operator disables X after target selection.
    control = load_x_publication_control(environ=environ)
    if settings_load.settings.publication_enabled and not control.enabled:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            errors=[DISABLED_ERROR],
            retryable=False,
        )

    # Buffer rejects customScheduled posts whose dueAt is already in the past.
    # Due-post execution means "send it now" once the scheduled window has arrived.
    send_now = publish_now or (due is not None and due <= now)
    result: BufferPostResult = create_buffer_x_post(
        api_key=settings_load.settings.buffer_api_key,
        channel_id=settings_load.settings.buffer_x_channel_id,
        text=text,
        image_url=image_url,
        mode="shareNow" if send_now else "customScheduled",
        due_at=None if send_now else entry.get("scheduled_at_utc"),
        api_url=settings_load.settings.buffer_api_url,
        client=buffer_http_client,
    )
    now_iso = utc_now_iso()
    working = copy.deepcopy(campaign)
    mutable_entry, _ = _find_post(working, x_post_id)
    if mutable_entry is None:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_POST_NOT_FOUND],
        )
    if repaired_public_asset and repaired_public_asset.public_url:
        mutable_entry["public_image_url"] = repaired_public_asset.public_url
        mutable_entry["public_image_object_path"] = repaired_public_asset.object_path
        mutable_entry["public_image_provider"] = "minio_gateway"
    attempt = {
        "attempted_at_utc": now_iso,
        "provider": result.provider,
        "http_status": result.http_status,
        "error_code": result.error_code,
        "retryable": result.retryable,
        "buffer_post_id": result.post_id,
        "mode": "shareNow" if send_now else "customScheduled",
    }
    _append_attempt(mutable_entry, attempt)
    mutable_entry["updated_at_utc"] = now_iso
    if result.error_code:
        mutable_entry["publish_state"] = PUBLISH_STATE_FAILED
        mutable_entry["x_publication"] = {
            "provider": result.provider,
            "last_error_code": result.error_code,
            "http_status": result.http_status,
            "retryable": result.retryable,
            "last_failed_at": now_iso,
            "provider_message": result.provider_message,
        }
    else:
        mutable_entry["publish_state"] = PUBLISH_STATE_PUBLISHED
        mutable_entry["buffer_post_id"] = result.post_id
        mutable_entry["x_publication"] = {
            "provider": result.provider,
            "buffer_post_id": result.post_id,
            "buffer_due_at": result.due_at,
            "buffer_status": result.status,
            "published_at_utc": now_iso,
        }
    distribution = working.get(X_DISTRIBUTION_KEY)
    if isinstance(distribution, dict):
        distribution["updated_at_utc"] = now_iso
        if result.error_code is None:
            distribution["last_successful_publish_at_utc"] = now_iso
    write_result = write_campaign_metadata(base_path, campaign_id, working)
    if not write_result.written:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            errors=[write_result.error_code or X_METADATA_WRITE_FAILED],
        )
    if result.error_code:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=PUBLISH_STATE_FAILED,
            errors=[result.error_code],
            http_status=result.http_status,
            retryable=result.retryable,
        )
    return XPublicationPostResult(
        status=STATUS_COMPLETED,
        campaign_id=campaign_id,
        x_post_id=x_post_id,
        dry_run=dry_run,
        publish_state=PUBLISH_STATE_PUBLISHED,
        buffer_post_id=result.post_id,
        http_status=result.http_status,
        retryable=result.retryable,
    )


def publish_x_due_posts(
    base_path: Path,
    *,
    campaign_id: str | None = None,
    x_post_id: str | None = None,
    dry_run: bool = True,
    publish_now: bool = False,
    environ: Mapping[str, str] | None = None,
    buffer_http_client: BufferHttpClientProtocol | None = None,
    now: datetime | None = None,
) -> XPublishDueResult:
    settings_load = load_x_publication_settings(environ)
    resolved_now = now or datetime.now(timezone.utc)
    targets: list[tuple[str, str]] = []
    base = base_path.resolve()
    if campaign_id and x_post_id:
        targets.append((campaign_id, x_post_id))
    else:
        campaigns_dir = base / "metadata/campaigns"
        for path in sorted(campaigns_dir.glob("*.json")) if campaigns_dir.is_dir() else []:
            cid = path.stem
            if campaign_id and cid != campaign_id:
                continue
            campaign = read_campaign_metadata(base, cid)
            if not isinstance(campaign, dict):
                continue
            distribution = campaign.get(X_DISTRIBUTION_KEY)
            posts = distribution.get("posts") if isinstance(distribution, dict) else None
            if not isinstance(posts, list):
                continue
            for entry in posts:
                if not isinstance(entry, dict):
                    continue
                pid = entry.get("x_post_id")
                if isinstance(pid, str):
                    targets.append((cid, pid))
    results = [
        _publish_one(
            base,
            campaign_id=cid,
            x_post_id=pid,
            dry_run=dry_run,
            publish_now=publish_now,
            now=resolved_now,
            settings_load=settings_load,
            environ=environ,
            buffer_http_client=buffer_http_client,
        )
        for cid, pid in targets
    ]
    status = STATUS_COMPLETED
    if any(result.status == STATUS_FAILED for result in results):
        status = STATUS_FAILED
    elif not results:
        status = STATUS_SKIPPED
    return XPublishDueResult(
        status=status,
        dry_run=dry_run,
        publish_now=publish_now,
        results=results,
        warnings=[] if results else ["x_publish_no_targets"],
    )


def reschedule_x_post(
    base_path: Path,
    *,
    campaign_id: str,
    x_post_id: str,
    new_scheduled_at_utc: str,
    dry_run: bool = True,
    reason: str | None = None,
) -> XPublicationPostResult:
    try:
        normalized_at = normalize_scheduled_at_utc(new_scheduled_at_utc)
    except CampaignLifecycleError:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=["x_schedule_time_invalid"],
        )
    campaign = read_campaign_metadata(base_path, campaign_id)
    if not isinstance(campaign, dict):
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_CAMPAIGN_NOT_FOUND],
        )
    entry, _posts = _find_post(campaign, x_post_id)
    if entry is None:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_POST_NOT_FOUND],
        )
    state = entry.get("publish_state")
    if state not in {PUBLISH_STATE_SCHEDULED, PUBLISH_STATE_FAILED}:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state) if state else None,
            errors=[X_POST_NOT_PUBLISHABLE],
        )
    if dry_run:
        return XPublicationPostResult(
            status=STATUS_COMPLETED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            warnings=["x_reschedule_dry_run"],
        )
    working = copy.deepcopy(campaign)
    mutable_entry, _ = _find_post(working, x_post_id)
    if mutable_entry is None:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_POST_NOT_FOUND],
        )
    now_iso = utc_now_iso()
    previous = mutable_entry.get("scheduled_at_utc")
    mutable_entry["scheduled_at_utc"] = normalized_at
    mutable_entry["publish_state"] = PUBLISH_STATE_SCHEDULED
    mutable_entry["updated_at_utc"] = now_iso
    actions = mutable_entry.get("operator_actions")
    if not isinstance(actions, list):
        actions = []
    actions.append(
        {
            "action": "reschedule",
            "at_utc": now_iso,
            "previous_scheduled_at_utc": previous,
            "new_scheduled_at_utc": normalized_at,
            "reason": reason,
        }
    )
    mutable_entry["operator_actions"] = actions
    distribution = working.get(X_DISTRIBUTION_KEY)
    if isinstance(distribution, dict):
        distribution["updated_at_utc"] = now_iso
    write_result = write_campaign_metadata(base_path, campaign_id, working)
    if not write_result.written:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            errors=[write_result.error_code or X_METADATA_WRITE_FAILED],
        )
    return XPublicationPostResult(
        status=STATUS_COMPLETED,
        campaign_id=campaign_id,
        x_post_id=x_post_id,
        dry_run=dry_run,
        publish_state=PUBLISH_STATE_SCHEDULED,
    )


def update_x_post_text(
    base_path: Path,
    *,
    campaign_id: str,
    x_post_id: str,
    text: str,
    dry_run: bool = True,
    reason: str | None = None,
) -> XPublicationPostResult:
    campaign = read_campaign_metadata(base_path, campaign_id)
    if not isinstance(campaign, dict):
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_CAMPAIGN_NOT_FOUND],
        )
    entry, _posts = _find_post(campaign, x_post_id)
    if entry is None:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_POST_NOT_FOUND],
        )
    state = entry.get("publish_state")
    if state not in {PUBLISH_STATE_SCHEDULED, PUBLISH_STATE_FAILED}:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state) if state else None,
            errors=[X_POST_NOT_PUBLISHABLE],
        )
    public_url = entry.get("source_public_url") or _campaign_public_url(campaign)
    if not isinstance(public_url, str) or not _validate_x_text(text, public_url):
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state) if state else None,
            errors=[X_DRAFT_INVALID],
        )
    if dry_run:
        return XPublicationPostResult(
            status=STATUS_COMPLETED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            warnings=["x_edit_dry_run"],
        )
    working = copy.deepcopy(campaign)
    mutable_entry, _ = _find_post(working, x_post_id)
    if mutable_entry is None:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_POST_NOT_FOUND],
        )
    now_iso = utc_now_iso()
    previous_sha = mutable_entry.get("content_sha256")
    compact = re.sub(r"\s+", " ", text).strip()
    mutable_entry["text"] = compact
    mutable_entry["content_sha256"] = compute_source_content_sha256(compact)
    mutable_entry["updated_at_utc"] = now_iso
    actions = mutable_entry.get("operator_actions")
    if not isinstance(actions, list):
        actions = []
    actions.append(
        {
            "action": "edit_text",
            "at_utc": now_iso,
            "previous_content_sha256": previous_sha,
            "new_content_sha256": mutable_entry["content_sha256"],
            "reason": reason,
        }
    )
    mutable_entry["operator_actions"] = actions
    artifact = mutable_entry.get("artifact_relative_path")
    if isinstance(artifact, str) and artifact.strip():
        try:
            _write_text_artifact(base_path, artifact, compact, dry_run=False)
        except OSError:
            return XPublicationPostResult(
                status=STATUS_FAILED,
                campaign_id=campaign_id,
                x_post_id=x_post_id,
                dry_run=dry_run,
                publish_state=str(state),
                errors=[X_METADATA_WRITE_FAILED],
            )
    distribution = working.get(X_DISTRIBUTION_KEY)
    if isinstance(distribution, dict):
        distribution["updated_at_utc"] = now_iso
    write_result = write_campaign_metadata(base_path, campaign_id, working)
    if not write_result.written:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state),
            errors=[write_result.error_code or X_METADATA_WRITE_FAILED],
        )
    return XPublicationPostResult(
        status=STATUS_COMPLETED,
        campaign_id=campaign_id,
        x_post_id=x_post_id,
        dry_run=dry_run,
        publish_state=str(state),
    )


def cancel_x_post(
    base_path: Path,
    *,
    campaign_id: str,
    x_post_id: str,
    dry_run: bool = True,
    reason: str | None = None,
) -> XPublicationPostResult:
    campaign = read_campaign_metadata(base_path, campaign_id)
    if not isinstance(campaign, dict):
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_CAMPAIGN_NOT_FOUND],
        )
    entry, _posts = _find_post(campaign, x_post_id)
    if entry is None:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_POST_NOT_FOUND],
        )
    state = entry.get("publish_state")
    if state == PUBLISH_STATE_PUBLISHED:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=PUBLISH_STATE_PUBLISHED,
            errors=[X_POST_NOT_PUBLISHABLE],
        )
    if state == PUBLISH_STATE_CANCELLED:
        return XPublicationPostResult(
            status=STATUS_SKIPPED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            skipped=True,
            publish_state=PUBLISH_STATE_CANCELLED,
            warnings=["x_post_already_cancelled"],
        )
    if dry_run:
        return XPublicationPostResult(
            status=STATUS_COMPLETED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state) if state else None,
            warnings=["x_cancel_dry_run"],
        )
    working = copy.deepcopy(campaign)
    mutable_entry, _ = _find_post(working, x_post_id)
    if mutable_entry is None:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            errors=[X_POST_NOT_FOUND],
        )
    now_iso = utc_now_iso()
    mutable_entry["publish_state"] = PUBLISH_STATE_CANCELLED
    mutable_entry["cancelled_at_utc"] = now_iso
    mutable_entry["cancellation_reason"] = reason
    mutable_entry["updated_at_utc"] = now_iso
    distribution = working.get(X_DISTRIBUTION_KEY)
    if isinstance(distribution, dict):
        distribution["updated_at_utc"] = now_iso
    write_result = write_campaign_metadata(base_path, campaign_id, working)
    if not write_result.written:
        return XPublicationPostResult(
            status=STATUS_FAILED,
            campaign_id=campaign_id,
            x_post_id=x_post_id,
            dry_run=dry_run,
            publish_state=str(state) if state else None,
            errors=[write_result.error_code or X_METADATA_WRITE_FAILED],
        )
    return XPublicationPostResult(
        status=STATUS_COMPLETED,
        campaign_id=campaign_id,
        x_post_id=x_post_id,
        dry_run=dry_run,
        publish_state=PUBLISH_STATE_CANCELLED,
    )


def get_x_publication_health(
    base_path: Path,
    *,
    environ: Mapping[str, str] | None = None,
) -> XHealthResult:
    settings_load = load_x_publication_settings(environ)
    control = load_x_publication_control(environ=environ)
    blockers = _settings_blockers(settings_load)
    if not control.enabled:
        blockers.append(DISABLED_ERROR)
    affected: list[dict[str, Any]] = []
    last_success: str | None = None
    campaigns_dir = base_path / "metadata/campaigns"
    for path in sorted(campaigns_dir.glob("*.json")) if campaigns_dir.is_dir() else []:
        campaign = read_campaign_metadata(base_path, path.stem)
        if not isinstance(campaign, dict):
            continue
        distribution = campaign.get(X_DISTRIBUTION_KEY)
        posts = distribution.get("posts") if isinstance(distribution, dict) else None
        if not isinstance(posts, list):
            continue
        latest = distribution.get("last_successful_publish_at_utc")
        if isinstance(latest, str) and (last_success is None or latest > last_success):
            last_success = latest
        for entry in posts:
            if not isinstance(entry, dict):
                continue
            if entry.get("publish_state") in {PUBLISH_STATE_SCHEDULED, PUBLISH_STATE_FAILED}:
                affected.append(
                    {
                        "campaign_id": campaign.get("campaign_id"),
                        "x_post_id": entry.get("x_post_id"),
                        "scheduled_at_utc": entry.get("scheduled_at_utc"),
                        "publish_state": entry.get("publish_state"),
                    }
                )
    return XHealthResult(
        status="ready" if not blockers else "blocked",
        provider=settings_load.settings.provider,
        publication_enabled=settings_load.settings.publication_enabled and control.enabled,
        buffer_api_key_configured=bool(settings_load.settings.buffer_api_key),
        buffer_x_channel_configured=bool(settings_load.settings.buffer_x_channel_id),
        last_successful_publish_at=last_success,
        blockers=blockers,
        affected_posts=affected,
        control_enabled=control.enabled,
        control_source=control.source,
        control_updated_at_utc=control.updated_at_utc,
        control_updated_by=control.updated_by,
        control_reason=control.reason,
    )


__all__ = [
    "X_DISTRIBUTION_KEY",
    "XGenerateDistributionResult",
    "XHealthResult",
    "XPublishDueResult",
    "cancel_x_post",
    "generate_x_distribution",
    "get_x_publication_health",
    "publish_x_due_posts",
    "reschedule_x_post",
]
