from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

from silverman_blog_linkedin.campaign_lifecycle import (
    FLOW_A,
    build_initial_campaign_metadata,
    read_campaign_metadata,
    write_campaign_metadata,
)
from silverman_blog_linkedin.comfyui_client import (
    BLOG_IMAGE_GENERATION_TIMEOUT,
    FakeComfyUIClient,
)
from silverman_blog_linkedin.x_publication_flow import (
    X_DISTRIBUTION_KEY,
    X_IMAGE_FALLBACK_BLOG_IMAGE,
    X_IMAGE_SEED_MAX,
    cancel_x_post,
    generate_x_distribution,
    get_x_publication_health,
    publish_x_due_posts,
    reschedule_x_post,
    update_x_post_text,
)
from silverman_blog_linkedin.deepseek_client import DeepSeekGenerationResult
from silverman_blog_linkedin.derivative_generation_queue import (
    DerivativeQueueState,
    DerivativeQueueStore,
)
from silverman_blog_linkedin.flow_a_schedule_visibility import get_flow_a_schedule_visibility
from silverman_blog_linkedin.main import (
    GenerateXDistributionRequest,
    RescheduleXPostRequest,
)


CAMPAIGN_ID = "flow-a-2026-08-12-test-article"


class FakeBufferHttpClient:
    def __init__(self, status_code: int = 200, payload: dict[str, Any] | None = None) -> None:
        self.status_code = status_code
        self.payload = payload or {
            "data": {
                "createPost": {
                    "post": {
                        "id": "buf-1",
                        "dueAt": "2026-08-12T16:00:00.000Z",
                        "status": "sent",
                    }
                }
            }
        }
        self.calls: list[dict[str, Any]] = []

    def post(self, url: str, *, json: dict[str, Any], headers: dict[str, str]) -> httpx.Response:
        self.calls.append({"url": url, "json": json, "headers": headers})
        return httpx.Response(self.status_code, json=self.payload)


def _write_campaign(base: Path, *, public_url: str = "https://silverman.pro/test-article/") -> None:
    (base / "metadata/campaigns").mkdir(parents=True, exist_ok=True)
    source_relative = "blog-posts/processed/test-article.md"
    source = base / source_relative
    source.parent.mkdir(parents=True, exist_ok=True)
    source.write_text(
        """---
title: Test Article
description: A useful architecture article about teams and technical decisions.
date: 2026-08-12
---

This post explains how teams can make technical decisions with less noise.
""",
        encoding="utf-8",
    )
    campaign = build_initial_campaign_metadata(
        flow=FLOW_A,
        source_slug="test-article",
        public_slug="test-article",
        source_relative_path=source_relative,
        image_relative_path="blog-posts/processed/test-article.png",
        source_content=source.read_text(encoding="utf-8"),
        publication_date="2026-08-12",
        campaign_id=CAMPAIGN_ID,
    )
    campaign["state"] = "distribution_scheduled"
    campaign["source_public_url"] = public_url
    campaign["blog_publish"]["status"] = "published"
    campaign["blog_publish"]["public_url"] = public_url
    campaign["blog_publish"]["public_repo_image_path"] = "assets/images/test-article.png"
    assert write_campaign_metadata(base, CAMPAIGN_ID, campaign).written


def _repo(base: Path) -> Path:
    repo = base / "public-repo"
    (repo / "_posts").mkdir(parents=True)
    (repo / "assets/images").mkdir(parents=True)
    return repo


def test_us117_generate_x_distribution_persists_four_posts_and_unique_images(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    image = FakeComfyUIClient()

    result = generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-12T16:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
            "SILVERMAN_SITE_URL": "https://silverman.pro",
        },
        comfyui_client=image,
    )

    assert result.status == "completed"
    assert len(result.posts) == 4
    assert len(image.calls) == 4
    assert all(1 <= call["seed"] <= X_IMAGE_SEED_MAX for call in image.calls)
    assert len({post.image_relative_path for post in result.posts}) == 4
    assert all(post.public_image_url for post in result.posts)
    queue_items = DerivativeQueueStore(
        tmp_path / ".silverman" / "derivative_queue.json"
    ).list()
    assert len(queue_items) == 4
    assert {item.state for item in queue_items} == {DerivativeQueueState.COMPLETED}
    campaign = read_campaign_metadata(tmp_path, CAMPAIGN_ID)
    assert campaign is not None
    distribution = campaign[X_DISTRIBUTION_KEY]
    assert distribution["provider"] == "buffer"
    assert distribution["strategy"] == "flow_a_x_buffer_v1"
    assert len(distribution["posts"]) == 4
    assert (public_repo / "assets/images/x" / CAMPAIGN_ID / "angle-01-principle.png").is_file()


def test_us117_real_generation_uses_english_article_grounded_text_callback(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    seen: list[list[dict[str, str]]] = []

    def generate(_settings, messages):
        seen.append(messages)
        return DeepSeekGenerationResult(
            content=json.dumps([
                "Architecture gets easier to govern when ownership is explicit. " + "https://silverman.pro/test-article/",
                "The shortcut is choosing a tool before naming the failure mode. That is how accidental complexity starts. " + "https://silverman.pro/test-article/",
                "A useful design review asks which decision becomes cheaper after this boundary is introduced. " + "https://silverman.pro/test-article/",
                "Good architecture makes one constraint visible and gives it one accountable owner. " + "https://silverman.pro/test-article/",
            ]),
            error_code=None,
        )

    result = generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        environ={"SILVERMAN_COMFYUI_IMAGE_ENABLED": "true", "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo)},
        comfyui_client=FakeComfyUIClient(),
        generate_content=generate,
        deepseek_settings=object(),
    )

    assert result.status == "completed"
    assert len(seen) == 1
    assert "English only" in seen[0][0]["content"]


def test_us117_generate_x_distribution_uses_minio_public_asset_gateway(
    tmp_path: Path,
    monkeypatch,
):
    _write_campaign(tmp_path)
    image = FakeComfyUIClient()

    def fake_minio_request(method, url, *, headers, content=b"", timeout):
        return httpx.Response(200)

    monkeypatch.setattr(
        "silverman_blog_linkedin.x_public_assets.httpx.request",
        fake_minio_request,
    )

    result = generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-12T16:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_X_PUBLIC_ASSET_BASE_URL": "https://x-assets.silverman.pro",
            "SILVERMAN_X_PUBLIC_ASSET_BUCKET": "silverman-x-public",
            "SILVERMAN_X_PUBLIC_ASSET_PREFIX": "x",
            "SILVERMAN_MINIO_BASE_URL": "http://minio:9000",
            "SILVERMAN_MINIO_ACCESS_KEY": "minio-access",
            "SILVERMAN_MINIO_SECRET_KEY": "minio-secret",
        },
        comfyui_client=image,
    )

    assert result.status == "completed"
    assert len(result.posts) == 4
    assert all(
        post.public_image_url
        and post.public_image_url.startswith(
            f"https://x-assets.silverman.pro/x/{CAMPAIGN_ID}/angle-"
        )
        for post in result.posts
    )
    campaign = read_campaign_metadata(tmp_path, CAMPAIGN_ID)
    assert campaign is not None
    assert all(
        post["public_image_url"].startswith("https://x-assets.silverman.pro/x/")
        for post in campaign[X_DISTRIBUTION_KEY]["posts"]
    )


def test_us117_generate_x_distribution_uses_blog_image_fallback_on_image_timeout(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)

    result = generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-12T16:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
            "SILVERMAN_SITE_URL": "https://silverman.pro",
        },
        comfyui_client=FakeComfyUIClient(error_code=BLOG_IMAGE_GENERATION_TIMEOUT),
    )

    assert result.status == "completed"
    assert result.warnings == [X_IMAGE_FALLBACK_BLOG_IMAGE]
    assert len(result.posts) == 4
    assert all(
        post.public_image_url == "https://silverman.pro/assets/images/test-article.png"
        for post in result.posts
    )
    campaign = read_campaign_metadata(tmp_path, CAMPAIGN_ID)
    assert campaign is not None
    distribution = campaign[X_DISTRIBUTION_KEY]
    assert distribution["warnings"] == [X_IMAGE_FALLBACK_BLOG_IMAGE]
    assert {post["image_status"] for post in distribution["posts"]} == {
        "fallback_blog_image"
    }
    assert {post["image_error_code"] for post in distribution["posts"]} == {
        BLOG_IMAGE_GENERATION_TIMEOUT
    }


def test_us117_generate_is_idempotent_and_does_not_create_duplicates(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    image = FakeComfyUIClient()
    env = {
        "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
        "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
        "SILVERMAN_SITE_URL": "https://silverman.pro",
    }

    first = generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        environ=env,
        comfyui_client=image,
    )
    second = generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        environ=env,
        comfyui_client=image,
    )

    assert first.status == "completed"
    assert second.status == "skipped"
    campaign = read_campaign_metadata(tmp_path, CAMPAIGN_ID)
    assert campaign is not None
    assert len(campaign[X_DISTRIBUTION_KEY]["posts"]) == 4
    queue_items = DerivativeQueueStore(
        tmp_path / ".silverman" / "derivative_queue.json"
    ).list()
    assert len(queue_items) == 4
    assert all(item.state is DerivativeQueueState.COMPLETED for item in queue_items)


def test_us117_publish_due_blocks_when_buffer_disabled_without_mutating(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-12T10:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
        },
        comfyui_client=FakeComfyUIClient(),
    )
    before = json.dumps(read_campaign_metadata(tmp_path, CAMPAIGN_ID), sort_keys=True)

    result = publish_x_due_posts(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        x_post_id="angle-01-principle",
        dry_run=False,
        publish_now=True,
        environ={},
    )

    assert result.status == "failed"
    assert result.results[0].errors == ["x_publication_not_enabled"]
    after = json.dumps(read_campaign_metadata(tmp_path, CAMPAIGN_ID), sort_keys=True)
    assert after == before


def test_us117_publish_now_calls_buffer_share_now_and_records_evidence(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-13T16:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
        },
        comfyui_client=FakeComfyUIClient(),
    )
    client = FakeBufferHttpClient()

    result = publish_x_due_posts(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        x_post_id="angle-01-principle",
        dry_run=False,
        publish_now=True,
        environ={
            "SILVERMAN_X_PUBLICATION_ENABLED": "true",
            "SILVERMAN_BUFFER_API_KEY": "secret-buffer-key",
            "SILVERMAN_BUFFER_X_CHANNEL_ID": "x-channel",
        },
        buffer_http_client=client,
        now=datetime(2026, 8, 12, 15, 0, tzinfo=timezone.utc),
    )

    assert result.status == "completed"
    assert result.results[0].buffer_post_id == "buf-1"
    assert "mode: shareNow" in client.calls[0]["json"]["query"]
    assert "secret-buffer-key" not in result.to_dict().__repr__()
    campaign = read_campaign_metadata(tmp_path, CAMPAIGN_ID)
    assert campaign is not None
    post = campaign[X_DISTRIBUTION_KEY]["posts"][0]
    assert post["publish_state"] == "published"
    assert post["buffer_post_id"] == "buf-1"


def test_us117_due_post_uses_share_now_when_schedule_is_already_due(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-13T16:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
        },
        comfyui_client=FakeComfyUIClient(),
    )
    client = FakeBufferHttpClient()

    result = publish_x_due_posts(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        x_post_id="angle-01-principle",
        dry_run=False,
        publish_now=False,
        environ={
            "SILVERMAN_X_PUBLICATION_ENABLED": "true",
            "SILVERMAN_BUFFER_API_KEY": "secret-buffer-key",
            "SILVERMAN_BUFFER_X_CHANNEL_ID": "x-channel",
        },
        buffer_http_client=client,
        now=datetime(2026, 8, 13, 16, 1, tzinfo=timezone.utc),
    )

    assert result.status == "completed"
    query = client.calls[0]["json"]["query"]
    assert "mode: shareNow" in query
    assert "dueAt:" not in query
    campaign = read_campaign_metadata(tmp_path, CAMPAIGN_ID)
    assert campaign is not None
    post = campaign[X_DISTRIBUTION_KEY]["posts"][0]
    assert post["publication_attempts"][-1]["mode"] == "shareNow"


def test_us117_health_is_secret_safe_and_lists_affected_posts(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
        },
        comfyui_client=FakeComfyUIClient(),
    )

    health = get_x_publication_health(
        tmp_path,
        environ={
            "SILVERMAN_X_PUBLICATION_ENABLED": "true",
            "SILVERMAN_BUFFER_API_KEY": "secret-buffer-key",
            "SILVERMAN_BUFFER_X_CHANNEL_ID": "x-channel",
        },
    )

    assert health.status == "ready"
    assert health.buffer_api_key_configured is True
    assert len(health.affected_posts) == 4
    assert "secret-buffer-key" not in health.to_dict().__repr__()


def test_us117_reschedule_x_post_updates_only_x_metadata(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-12T16:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
        },
        comfyui_client=FakeComfyUIClient(),
    )

    result = reschedule_x_post(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        x_post_id="angle-01-principle",
        new_scheduled_at_utc="2026-08-15T16:00:00Z",
        dry_run=False,
        reason="operator choice",
    )

    assert result.status == "completed"
    campaign = read_campaign_metadata(tmp_path, CAMPAIGN_ID)
    assert campaign is not None
    first = campaign[X_DISTRIBUTION_KEY]["posts"][0]
    assert first["scheduled_at_utc"] == "2026-08-15T16:00:00Z"
    assert first["publish_state"] == "scheduled"
    assert first["operator_actions"][0]["reason"] == "operator choice"
    assert len(campaign.get("variants") or []) == 0


def test_us117_schedule_visibility_includes_x_items_with_secret_safe_fields(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-12T16:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
            "SILVERMAN_SITE_URL": "https://silverman.pro",
        },
        comfyui_client=FakeComfyUIClient(),
    )

    snapshot = get_flow_a_schedule_visibility(
        tmp_path,
        year=2026,
        month=8,
        environ={
            "SILVERMAN_X_PUBLICATION_ENABLED": "true",
            "SILVERMAN_BUFFER_API_KEY": "secret-buffer-key",
            "SILVERMAN_BUFFER_X_CHANNEL_ID": "x-channel",
        },
    )

    x_items = [item for item in snapshot.items if item.channel == "x"]
    assert len(x_items) == 4
    assert x_items[0].x_provider == "buffer"
    assert x_items[0].x_text
    assert x_items[0].x_source_public_url == "https://silverman.pro/test-article/"
    assert x_items[0].x_public_image_url
    assert "secret-buffer-key" not in snapshot.to_dict().__repr__()


def test_us117_cancelled_x_post_is_not_published_by_due_run(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-12T10:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
        },
        comfyui_client=FakeComfyUIClient(),
    )
    cancel = cancel_x_post(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        x_post_id="angle-01-principle",
        dry_run=False,
        reason="operator_stop",
    )
    client = FakeBufferHttpClient()

    result = publish_x_due_posts(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        x_post_id="angle-01-principle",
        dry_run=False,
        publish_now=True,
        environ={
            "SILVERMAN_X_PUBLICATION_ENABLED": "true",
            "SILVERMAN_BUFFER_API_KEY": "secret-buffer-key",
            "SILVERMAN_BUFFER_X_CHANNEL_ID": "x-channel",
        },
        buffer_http_client=client,
    )

    assert cancel.status == "completed"
    assert result.status == "failed"
    assert result.results[0].errors == ["x_post_not_publishable"]
    assert client.calls == []


def test_us117_operator_can_edit_x_text_before_publish(tmp_path: Path):
    _write_campaign(tmp_path)
    public_repo = _repo(tmp_path)
    generate_x_distribution(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        dry_run=False,
        start_at_utc="2026-08-12T16:00:00Z",
        environ={
            "SILVERMAN_COMFYUI_IMAGE_ENABLED": "true",
            "SILVERMAN_GITHUB_PAGES_REPO_PATH": str(public_repo),
            "SILVERMAN_SITE_URL": "https://silverman.pro",
        },
        comfyui_client=FakeComfyUIClient(),
    )

    new_text = "Texto X ajustado para probar claridad. https://silverman.pro/test-article/"
    result = update_x_post_text(
        tmp_path,
        campaign_id=CAMPAIGN_ID,
        x_post_id="angle-01-principle",
        text=new_text,
        dry_run=False,
        reason="operator clarity",
    )

    assert result.status == "completed"
    campaign = read_campaign_metadata(tmp_path, CAMPAIGN_ID)
    assert campaign is not None
    first = campaign[X_DISTRIBUTION_KEY]["posts"][0]
    assert first["text"] == new_text
    assert first["operator_actions"][0]["action"] == "edit_text"
    assert (tmp_path / first["artifact_relative_path"]).read_text(encoding="utf-8") == new_text
    assert len(campaign.get("variants") or []) == 0


def test_us117_x_request_models_accept_canonical_utc_timestamps():
    generate = GenerateXDistributionRequest(
        campaign_id=CAMPAIGN_ID,
        dry_run=True,
        start_at_utc="2026-08-13T15:30:00Z",
    )
    reschedule = RescheduleXPostRequest(
        campaign_id=CAMPAIGN_ID,
        x_post_id="angle-01-principle",
        new_scheduled_at_utc="2026-08-13T16:30:00Z",
        dry_run=True,
    )

    assert generate.start_at_utc == "2026-08-13T15:30:00Z"
    assert reschedule.new_scheduled_at_utc == "2026-08-13T16:30:00Z"
