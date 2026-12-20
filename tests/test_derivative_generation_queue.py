from silverman_blog_linkedin.derivative_generation_queue import (
    DerivativeFailureClass,
    DerivativeQueueItem,
    DerivativeQueueState,
    DerivativeQueueStore,
    bounded_retry_delay_seconds,
    classify_derivative_failure,
)


def item(**overrides):
    values = dict(
        queue_id="dq-1",
        article_id="article-1",
        campaign_id="campaign-1",
        derivative_kind="linkedin_text",
        artifact_id="artifact-1",
    )
    values.update(overrides)
    return DerivativeQueueItem(**values)


def test_queue_item_has_stable_state_and_preserves_artifact_identity():
    running = item().transition(DerivativeQueueState.RUNNING, attempts=1)
    completed = running.transition(DerivativeQueueState.COMPLETED)
    assert completed.artifact_id == "artifact-1"
    assert completed.state is DerivativeQueueState.COMPLETED


def test_recoverable_failure_can_retry_until_bounded_budget():
    failed = item(
        attempts=1,
        failure_class=DerivativeFailureClass.EMPTY_RESPONSE,
        state=DerivativeQueueState.RETRYABLE_FAILED,
    )
    assert failed.can_retry
    exhausted = item(
        attempts=3,
        failure_class=DerivativeFailureClass.EMPTY_RESPONSE,
        state=DerivativeQueueState.RETRYABLE_FAILED,
    )
    assert not exhausted.can_retry


def test_nonrecoverable_failure_cannot_transition_to_retryable():
    failed = item(failure_class=DerivativeFailureClass.AUTH_CONFIG)
    assert not failed.can_retry
    try:
        failed.transition(DerivativeQueueState.RETRYABLE_FAILED)
    except ValueError as exc:
        assert "retry budget" in str(exc)
    else:
        raise AssertionError("non-recoverable failures must not retry")


def test_classifies_provider_failures_without_exposing_secrets():
    assert classify_derivative_failure("deepseek_empty_response") is DerivativeFailureClass.EMPTY_RESPONSE
    assert classify_derivative_failure("429 rate limit") is DerivativeFailureClass.RATE_LIMIT
    assert classify_derivative_failure("invalid api key") is DerivativeFailureClass.AUTH_CONFIG
    assert classify_derivative_failure("unexpected") is DerivativeFailureClass.UNKNOWN


def test_backoff_is_bounded_exponential():
    assert [bounded_retry_delay_seconds(i) for i in range(1, 5)] == [30, 60, 120, 240]
    assert bounded_retry_delay_seconds(10) == 300


def test_store_upsert_is_idempotent_and_round_trips_enums(tmp_path):
    store = DerivativeQueueStore(tmp_path / "derivative-queue.json")
    queued = item(state=DerivativeQueueState.RUNNING, attempts=1)
    store.upsert(queued)
    store.upsert(queued)
    assert [entry.queue_id for entry in store.list()] == ["dq-1"]
    loaded = store.get("dq-1")
    assert loaded is not None
    assert loaded.state is DerivativeQueueState.RUNNING
