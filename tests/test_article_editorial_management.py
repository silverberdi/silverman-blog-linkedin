import json

from silverman_blog_linkedin.article_editorial_management import (
    delete_article,
    get_article_detail,
    get_article_projection,
    schedule_article,
    update_article_content,
)


def _fixture(tmp_path):
    (tmp_path / "blog-posts" / "ready").mkdir(parents=True)
    (tmp_path / "metadata" / "campaigns").mkdir(parents=True)
    content = "# First article\n\nBody.\n"
    (tmp_path / "blog-posts" / "ready" / "first.md").write_text(content)
    (tmp_path / "metadata" / "campaigns" / "camp.json").write_text(json.dumps({
        "campaign_id": "camp", "flow": "flow_a", "state": "ready",
        "created_at": "2026-12-21T10:00:00Z", "source_relative_path": "blog-posts/ready/first.md",
        "variants": [{"variant": "v1", "publish_state": "pending"}],
    }))
    return content


def test_detail_and_versioned_update(tmp_path):
    original = _fixture(tmp_path)
    detail = get_article_detail(tmp_path, "camp")
    assert detail["title"] == "First article"
    updated = update_article_content(tmp_path, campaign_id="camp", markdown_content="# Changed\n", expected_version=detail["version"])
    assert updated["status"] == "updated"
    assert get_article_detail(tmp_path, "camp")["title"] == "Changed"
    assert update_article_content(tmp_path, campaign_id="camp", markdown_content=original, expected_version=detail["version"])["errors"] == ["article_concurrent_update"]


def test_projection_and_schedule_order(tmp_path):
    _fixture(tmp_path)
    projection = get_article_projection(tmp_path)
    assert projection["campaigns"][0]["channel_status"]["x"] == "not_operational"
    assert projection["campaigns"][0]["capabilities"]["edit"]["allowed"] is True
    assert projection["campaigns"][0]["capabilities"]["generate_package"]["allowed"] is True
    result = schedule_article(tmp_path, campaign_id="camp", blog_at_utc="2026-12-22T10:00:00Z", linkedin_at_utc="2026-12-22T09:00:00Z")
    assert result["errors"] == ["linkedin_before_blog"]
    assert schedule_article(tmp_path, campaign_id="camp", blog_at_utc="2020-12-22T10:00:00Z")["errors"] == ["article_schedule_time_invalid"]
    assert schedule_article(tmp_path, campaign_id="camp", blog_at_utc="2026-12-22T10:00:00Z", expected_version="stale")["errors"] == ["article_schedule_concurrent_update"]


def test_projection_uses_blog_publication_evidence_without_promoting_linkedin_only(tmp_path):
    (tmp_path / "metadata" / "campaigns").mkdir(parents=True)
    (tmp_path / "metadata" / "campaigns" / "published-blog.json").write_text(json.dumps({
        "campaign_id": "published-blog",
        "state": "derivatives_pending",
        "blog_publish": {"status": "published", "source_public_url": "https://silverman.pro/post/"},
        "variants": [{"variant": "engineering", "publish_state": "pending"}],
    }))
    (tmp_path / "metadata" / "campaigns" / "linkedin-only.json").write_text(json.dumps({
        "campaign_id": "linkedin-only",
        "state": "derivatives_pending",
        "variants": [{"variant": "engineering", "publish_state": "published"}],
    }))

    by_id = {row["campaign_id"]: row for row in get_article_projection(tmp_path)["articles"]}
    assert by_id["published-blog"]["channel_status"]["blog"] == "completed"
    assert by_id["linkedin-only"]["channel_status"]["blog"] == "pending"
    assert by_id["linkedin-only"]["channel_status"]["linkedin"] == "completed"


def test_projection_exposes_persisted_linkedin_package_readiness(tmp_path):
    (tmp_path / "metadata" / "campaigns").mkdir(parents=True)
    (tmp_path / "metadata" / "campaigns" / "packaged.json").write_text(json.dumps({
        "campaign_id": "packaged",
        "state": "derivatives_generated",
        "linkedin_package": {"variant_ids": ["technical-architect", "short-provocative"]},
        "variants": [{"variant": "technical-architect", "publish_state": "pending"}, {"variant": "short-provocative", "publish_state": "pending"}],
    }))

    row = get_article_projection(tmp_path)["articles"][0]
    assert row["linkedin_package_ready"] is True
    assert row["linkedin_variant_count"] == 2
    assert row["capabilities"]["generate_package"]["allowed"] is False
    assert row["capabilities"]["schedule"]["allowed"] is True


def test_projection_marks_partial_linkedin_publication_in_progress(tmp_path):
    (tmp_path / "metadata" / "campaigns").mkdir(parents=True)
    (tmp_path / "metadata" / "campaigns" / "partial.json").write_text(json.dumps({
        "campaign_id": "partial",
        "state": "distribution_scheduled",
        "linkedin_package": {"variant_ids": ["one", "two", "three"]},
        "variants": [
            {"variant": "one", "publish_state": "published"},
            {"variant": "two", "publish_state": "pending"},
            {"variant": "three", "publish_state": "pending"},
        ],
    }))

    row = get_article_projection(tmp_path)["articles"][0]
    assert row["channel_status"]["linkedin"] == "in_progress"
    assert row["linkedin_published_count"] == 1
    assert row["linkedin_total_count"] == 3


def test_schedule_linkedin_requires_package_and_preserves_metadata(tmp_path):
    _fixture(tmp_path)
    campaign_path = tmp_path / "metadata" / "campaigns" / "camp.json"
    before = campaign_path.read_text()
    result = schedule_article(
        tmp_path,
        campaign_id="camp",
        blog_at_utc="2026-12-22T10:00:00Z",
        linkedin_at_utc="2026-12-22T11:00:00Z",
    )
    assert result["status"] == "scheduled"

    payload = json.loads(campaign_path.read_text())
    assert payload["blog_publish"]["scheduled_at_utc"] == "2026-12-22T10:00:00Z"
    assert payload["variants"][0]["scheduled_at_utc"] == "2026-12-22T11:00:00Z"

    payload["variants"] = []
    campaign_path.write_text(json.dumps(payload))
    before_missing_package = campaign_path.read_text()
    result = schedule_article(
        tmp_path,
        campaign_id="camp",
        blog_at_utc="2026-12-23T10:00:00Z",
        linkedin_at_utc="2026-12-23T11:00:00Z",
    )
    assert result["errors"] == ["linkedin_package_required"]
    assert campaign_path.read_text() == before_missing_package


def test_delete_is_confirmed_and_idempotent(tmp_path):
    _fixture(tmp_path)
    assert delete_article(tmp_path, campaign_id="camp", confirmation=False)["errors"] == ["article_delete_confirmation_required"]
    assert delete_article(tmp_path, campaign_id="camp", confirmation=True)["status"] == "deleted"
    assert delete_article(tmp_path, campaign_id="camp", confirmation=True)["status"] == "idempotent"
