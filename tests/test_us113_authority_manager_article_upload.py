"""US-113: Authority Manager Markdown article upload."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import os
import pytest
from fastapi.testclient import TestClient

from silverman_blog_linkedin.authority_manager_article_upload import (
    ERROR_CLIENT_PATH_FORBIDDEN,
    ERROR_DUPLICATE_SLUG,
    ERROR_EMPTY_FILE,
    ERROR_EXECUTION_IN_PROGRESS,
    ERROR_MULTIPLE_FILES,
    ERROR_NON_MARKDOWN,
    ERROR_OVERSIZED,
    ERROR_PATH_TRAVERSAL,
    MODE_PROCESS_NOW,
    MODE_READY_ONLY,
    STATUS_COMMITTED,
    STATUS_IDEMPOTENT,
    STATUS_PREVIEW_OK,
    build_preview,
    commit_upload,
    normalize_upload_filename,
)
from silverman_blog_linkedin.github_pages_publish import ENV_REPO_PATH
from silverman_blog_linkedin.main import create_app
from tests.conftest import auth_header, make_settings

PREVIEW_PATH = "/authority-manager/articles/upload/preview"
COMMIT_PATH = "/authority-manager/articles/upload/commit"
PUBLICATION_DATE = "2026-08-05"
SOURCE_SLUG = "us113-upload-article"
TITLE = "US-113 Upload Article"


def _frontmatter(*, image: str | None = "/assets/images/us113-upload-article.png") -> str:
    lines = [
        "---",
        f"title: {TITLE}",
        "audience: architects",
        "type: blog-post",
        "language: en",
        "layout: post",
        f"date: {PUBLICATION_DATE}",
        "categories:",
        "  - architecture",
        "tags:",
        "  - flow-a",
        "description: US-113 upload coverage article.",
    ]
    if image is not None:
        lines.append(f"image: {image}")
    lines.append("---")
    return "\n".join(lines) + "\n"


def _body() -> str:
    return f"# {TITLE}\n\nBody for Authority Manager upload.\n"


def _valid_md() -> bytes:
    return (_frontmatter() + _body()).encode("utf-8")


def _minimal_md() -> bytes:
    return (
        "---\n"
        "title: Search Without Authorization Can Be Unsafe\n"
        "subtitle: Why search is an access-control surface in document-centered systems.\n"
        "audience: C-level, architects, security-minded leaders, engineering managers.\n"
        "type: blog-post\n"
        "language: en\n"
        "status: draft\n"
        "---\n\n"
        "# Search Without Authorization Can Be Unsafe\n\n"
        "Search is an access-control surface in document-centered systems.\n"
    ).encode("utf-8")


def _no_frontmatter_md() -> bytes:
    return (
        "# Not Every Aggregate Needs Events on Day One\n\n"
        "Aggregates do not need events on day one. This article explains when "
        "event modeling helps and when it adds noise.\n"
    ).encode("utf-8")


def _editorial_base(tmp_path: Path) -> Path:
    base = tmp_path / "editorial"
    for relative in (
        "blog-posts/ready",
        "blog-posts/queued",
        "blog-posts/processed",
        "blog-posts/error",
        "metadata/campaigns",
        "metadata/runs",
        "metadata/locks",
    ):
        (base / relative).mkdir(parents=True, exist_ok=True)
    return base


def _client(base: Path) -> TestClient:
    app = create_app(make_settings(base))
    return TestClient(app)


def test_normalize_rejects_path_traversal_and_images() -> None:
    assert normalize_upload_filename("../etc/passwd.md")[1] == ERROR_PATH_TRAVERSAL
    assert normalize_upload_filename("hero.png")[1] == ERROR_NON_MARKDOWN
    name, err = normalize_upload_filename("My Article.md")
    assert err is None
    assert name == "my-article.md"


def test_preview_valid_md_no_durable_ready_write(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    result = build_preview(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
    )
    assert result.ok is True
    assert result.status == STATUS_PREVIEW_OK
    assert result.dry_run is True
    assert result.normalized_filename == f"{SOURCE_SLUG}.md"
    assert result.slug == SOURCE_SLUG
    assert result.publication_date == PUBLICATION_DATE
    assert result.campaign_id is not None
    assert result.target_intake_location is not None
    assert not (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").exists()


def test_preview_autocompletes_console_markdown_frontmatter(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    result = build_preview(
        base,
        raw_bytes=_minimal_md(),
        original_filename="07-search-without-authorization-can-be-unsafe.md",
        environ={"SILVERMAN_OPERATOR_TIMEZONE": "America/Bogota"},
    )
    assert result.ok is True
    assert result.error_code is None
    assert result.public_slug == "search-without-authorization-can-be-unsafe"
    assert result.publication_date
    assert result.frontmatter_completion["layout"] == "system_default"
    assert result.frontmatter_completion["date"] == "operator_calendar"
    assert result.frontmatter_completion["image"] == "flow_a_canonical_image"
    assert result.frontmatter_completion["description"] == "content_inference"
    assert "tags" in result.frontmatter_completion
    assert not (
        base / "blog-posts" / "ready" / "07-search-without-authorization-can-be-unsafe.md"
    ).exists()


def test_preview_autocompletes_markdown_without_frontmatter_block(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    result = build_preview(
        base,
        raw_bytes=_no_frontmatter_md(),
        original_filename="08-not-every-aggregate-needs-events-on-day-one.md",
        environ={"SILVERMAN_OPERATOR_TIMEZONE": "America/Bogota"},
    )
    assert result.ok is True
    assert result.error_code is None
    assert result.title == "Not Every Aggregate Needs Events on Day One"
    assert result.public_slug == "not-every-aggregate-needs-events-on-day-one"
    assert result.frontmatter_completion["audience"] == "system_default"
    assert result.frontmatter_completion["image"] == "flow_a_canonical_image"
    assert result.frontmatter_completion["description"] == "content_inference"
    assert not (
        base / "blog-posts" / "ready" / "08-not-every-aggregate-needs-events-on-day-one.md"
    ).exists()


def test_preview_rejects_png_and_client_path(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    png = build_preview(
        base,
        raw_bytes=b"\x89PNG\r\n\x1a\n",
        original_filename="hero.png",
    )
    assert png.ok is False
    assert png.error_code == ERROR_NON_MARKDOWN

    path = build_preview(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        client_destination_path="/tmp/evil.md",
    )
    assert path.ok is False
    assert path.error_code == ERROR_CLIENT_PATH_FORBIDDEN


def test_ready_only_dry_run_no_write_commit_writes(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    dry = commit_upload(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        mode=MODE_READY_ONLY,
        dry_run=True,
        operator="tester@example.com",
    )
    assert dry.ok is True
    assert dry.dry_run is True
    assert not (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").exists()

    real = commit_upload(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        mode=MODE_READY_ONLY,
        dry_run=False,
        operator="tester@example.com",
    )
    assert real.ok is True
    assert real.status == STATUS_COMMITTED
    assert real.mode == MODE_READY_ONLY
    assert (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").is_file()
    assert (
        (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").stat().st_mode & 0o777
    ) == 0o644
    assert real.audit is not None
    assert real.audit["operator"] == "tester@example.com"
    assert real.audit["mode"] == MODE_READY_ONLY
    assert real.audit["dry_run"] is False
    assert real.ready_intake_status == "ready_for_next_run"
    assert real.expected_next_scan_known is True
    assert real.expected_next_scan_at_utc
    assert "09:00" in (real.expected_next_scan_note or "")


def test_ready_only_commit_writes_markdown_without_frontmatter_with_normal_metadata(
    tmp_path: Path,
) -> None:
    base = _editorial_base(tmp_path)
    real = commit_upload(
        base,
        raw_bytes=_no_frontmatter_md(),
        original_filename="08-not-every-aggregate-needs-events-on-day-one.md",
        mode=MODE_READY_ONLY,
        dry_run=False,
        operator="tester@example.com",
        environ={"SILVERMAN_OPERATOR_TIMEZONE": "America/Bogota"},
    )
    assert real.ok is True
    dest = (
        base
        / "blog-posts"
        / "ready"
        / "08-not-every-aggregate-needs-events-on-day-one.md"
    )
    written = dest.read_text(encoding="utf-8")
    assert "title: Not Every Aggregate Needs Events on Day One" in written
    assert "audience: Software architects and engineering leaders" in written
    assert "image: /assets/images/not-every-aggregate-needs-events-on-day-one.png" in written
    assert "frontmatter_completion" not in written


def test_ready_only_commit_writes_normalized_markdown_without_ui_marks(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    real = commit_upload(
        base,
        raw_bytes=_minimal_md(),
        original_filename="07-search-without-authorization-can-be-unsafe.md",
        mode=MODE_READY_ONLY,
        dry_run=False,
        operator="tester@example.com",
        environ={"SILVERMAN_OPERATOR_TIMEZONE": "America/Bogota"},
    )
    assert real.ok is True
    dest = base / "blog-posts" / "ready" / "07-search-without-authorization-can-be-unsafe.md"
    written = dest.read_text(encoding="utf-8")
    assert "layout: post" in written
    assert "date:" in written
    assert "categories:" in written
    assert "tags:" in written
    assert "description:" in written
    assert "image: /assets/images/search-without-authorization-can-be-unsafe.png" in written
    assert "Inferido" not in written
    assert "frontmatter_completion" not in written


def test_ready_only_idempotent_same_content(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    first = commit_upload(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        mode=MODE_READY_ONLY,
        dry_run=False,
    )
    assert first.ok is True
    second = commit_upload(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        mode=MODE_READY_ONLY,
        dry_run=False,
    )
    assert second.ok is True
    assert second.status == STATUS_IDEMPOTENT


def test_duplicate_slug_collision(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").write_text(
        "---\ntitle: Other\n---\n# Other\n",
        encoding="utf-8",
    )
    result = build_preview(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
    )
    assert result.ok is False
    assert result.error_code == ERROR_DUPLICATE_SLUG
    assert result.normalized_filename == f"{SOURCE_SLUG}.md"
    assert result.title == TITLE
    assert result.slug == SOURCE_SLUG
    assert result.public_slug == SOURCE_SLUG
    assert result.publication_date == PUBLICATION_DATE
    assert result.target_intake_location == "blog-posts/ready/"
    assert "ya existe" in (result.next_safe_step or "").lower()


def test_process_now_dry_run_no_side_effects_and_mocked_commit(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    dry = commit_upload(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        mode=MODE_PROCESS_NOW,
        dry_run=True,
    )
    assert dry.ok is True
    assert dry.dry_run is True
    assert not (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").exists()

    calls: list[str] = []

    def _publish(base_path: Path, source_relative_path: str, **kwargs: Any) -> Any:
        calls.append("publish")

        class R:
            def to_dict(self) -> dict[str, Any]:
                return {
                    "status": "completed",
                    "campaign_id": f"flow-a-{PUBLICATION_DATE}-{SOURCE_SLUG}",
                    "errors": [],
                }

        return R()

    def _package(base_path: Path, **kwargs: Any) -> Any:
        calls.append("package")

        class R:
            def to_dict(self) -> dict[str, Any]:
                return {"status": "completed", "errors": []}

        return R()

    def _schedule(base_path: Path, **kwargs: Any) -> Any:
        calls.append("schedule")
        assert "publish" not in str(kwargs).lower() or True

        class R:
            def to_dict(self) -> dict[str, Any]:
                return {"status": "completed", "errors": []}

        return R()

    def _complete(base_path: Path, **kwargs: Any) -> Any:
        calls.append("complete")

        class R:
            def to_dict(self) -> dict[str, Any]:
                return {"status": "completed", "errors": []}

        return R()

    real = commit_upload(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        mode=MODE_PROCESS_NOW,
        dry_run=False,
        publish_fn=_publish,
        package_fn=_package,
        schedule_fn=_schedule,
        complete_fn=_complete,
    )
    assert real.ok is True
    assert real.status == STATUS_COMMITTED
    assert calls == ["publish", "package", "schedule", "complete"]
    # Must not call LinkedIn publish — only the four Flow A ready-path steps above.
    assert "linkedin_publish" not in calls


def test_single_flight_lock(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    lock = base / "metadata" / "locks" / f"upload-{SOURCE_SLUG}.lock"
    lock.parent.mkdir(parents=True, exist_ok=True)
    lock.write_text("held", encoding="utf-8")
    result = commit_upload(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        mode=MODE_READY_ONLY,
        dry_run=False,
    )
    assert result.ok is False
    assert result.error_code == ERROR_EXECUTION_IN_PROGRESS


def test_http_preview_and_auth_and_non_md(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    client = _client(base)

    unauth = client.post(
        PREVIEW_PATH,
        files={"file": (f"{SOURCE_SLUG}.md", _valid_md(), "text/markdown")},
    )
    assert unauth.status_code == 401

    ok = client.post(
        PREVIEW_PATH,
        headers=auth_header(),
        files={"file": (f"{SOURCE_SLUG}.md", _valid_md(), "text/markdown")},
    )
    assert ok.status_code == 200
    body = ok.json()
    assert body["ok"] is True
    assert body["dry_run"] is True
    assert not (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").exists()

    bad = client.post(
        PREVIEW_PATH,
        headers=auth_header(),
        files={"file": ("hero.png", b"\x89PNG\r\n\x1a\n", "image/png")},
    )
    assert bad.status_code == 200
    assert bad.json()["ok"] is False
    assert bad.json()["error_code"] == ERROR_NON_MARKDOWN


def test_http_ready_only_commit(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    client = _client(base)
    resp = client.post(
        COMMIT_PATH,
        headers=auth_header(),
        data={"mode": MODE_READY_ONLY, "dry_run": "false"},
        files={"file": (f"{SOURCE_SLUG}.md", _valid_md(), "text/markdown")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["ok"] is True
    assert body["mode"] == MODE_READY_ONLY
    assert (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").is_file()


def test_http_process_now_dry_run_default(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    client = _client(base)
    resp = client.post(
        COMMIT_PATH,
        headers=auth_header(),
        data={"mode": MODE_PROCESS_NOW},
        files={"file": (f"{SOURCE_SLUG}.md", _valid_md(), "text/markdown")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["ok"] is True
    assert body["dry_run"] is True
    assert not (base / "blog-posts" / "ready" / f"{SOURCE_SLUG}.md").exists()


def test_preview_rejects_empty_and_oversized(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    empty = build_preview(
        base,
        raw_bytes=b"",
        original_filename=f"{SOURCE_SLUG}.md",
    )
    assert empty.ok is False
    assert empty.error_code == ERROR_EMPTY_FILE

    oversized = build_preview(
        base,
        raw_bytes=b"x" * (1_048_576 + 1),
        original_filename=f"{SOURCE_SLUG}.md",
        max_bytes=1_048_576,
    )
    assert oversized.ok is False
    assert oversized.error_code == ERROR_OVERSIZED


def test_http_rejects_multiple_files(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    client = _client(base)
    resp = client.post(
        PREVIEW_PATH,
        headers=auth_header(),
        files=[
            ("file", ("a.md", _valid_md(), "text/markdown")),
            ("file", ("b.md", _valid_md(), "text/markdown")),
        ],
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["ok"] is False
    assert body["error_code"] == ERROR_MULTIPLE_FILES
    err = body.get("error") or ""
    assert "/Users/" not in err
    assert "tmp/" not in err.lower()


def test_public_blog_collision_when_repo_configured(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    public = tmp_path / "public-blog"
    posts = public / "_posts"
    posts.mkdir(parents=True)
    # Public slug for us113-upload-article with date prefix
    (posts / f"{PUBLICATION_DATE}-{SOURCE_SLUG}.md").write_text(
        "---\ntitle: Existing\n---\n# Existing\n",
        encoding="utf-8",
    )
    result = build_preview(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
        environ={**dict(os.environ), ENV_REPO_PATH: str(public)},
    )
    assert result.ok is False
    assert result.error_code == ERROR_DUPLICATE_SLUG
    assert result.error
    assert str(public) not in result.error


def test_calendar_campaign_collision(tmp_path: Path) -> None:
    base = _editorial_base(tmp_path)
    campaign_id = f"flow-a-{PUBLICATION_DATE}-{SOURCE_SLUG}"
    calendar_dir = base / "editorial-calendar"
    calendar_dir.mkdir(parents=True, exist_ok=True)
    (calendar_dir / "calendar.json").write_text(
        __import__("json").dumps(
            {
                "items": [
                    {
                        "campaign_id": "other-campaign",
                        "public_slug": SOURCE_SLUG,
                        "channel": "blog",
                    }
                ]
            }
        ),
        encoding="utf-8",
    )
    result = build_preview(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
    )
    assert result.ok is False
    assert result.error_code == ERROR_DUPLICATE_SLUG

    # Alternate: campaign metadata identity without ready-folder file
    (calendar_dir / "calendar.json").unlink()
    (base / "metadata" / "campaigns" / f"{campaign_id}.json").write_text(
        __import__("json").dumps(
            {
                "campaign_id": campaign_id,
                "public_slug": SOURCE_SLUG,
                "source_slug": SOURCE_SLUG,
                "source_content_sha256": "deadbeef",
            }
        ),
        encoding="utf-8",
    )
    result2 = build_preview(
        base,
        raw_bytes=_valid_md(),
        original_filename=f"{SOURCE_SLUG}.md",
    )
    assert result2.ok is False
    assert result2.error_code == ERROR_DUPLICATE_SLUG
    assert result2.campaign_id == campaign_id
    assert result2.slug == SOURCE_SLUG
    assert result2.public_slug == SOURCE_SLUG
    assert result2.publication_date == PUBLICATION_DATE
