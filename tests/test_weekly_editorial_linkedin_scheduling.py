from datetime import datetime

from silverman_blog_linkedin.linkedin_distribution_schedule import (
    EDITORIAL_SEQUENCE,
    _compute_editorial_schedules,
)
def test_editorial_schedule_is_consecutive_and_deterministic():
    first, local_first, error = _compute_editorial_schedules(
        campaign_id="campaign-1",
        anchor_utc="2026-12-28T14:17:00Z",
        timezone_name="America/Bogota",
    )
    second, local_second, error_second = _compute_editorial_schedules(
        campaign_id="campaign-1",
        anchor_utc="2026-12-28T14:17:00Z",
        timezone_name="America/Bogota",
    )
    assert error is None and error_second is None
    assert first == second
    assert local_first == local_second
    dates = [datetime.strptime(first[variant], "%Y-%m-%dT%H:%M:%SZ").date() for variant in EDITORIAL_SEQUENCE]
    assert dates[1].toordinal() - dates[0].toordinal() == 1
    assert dates[2].toordinal() - dates[1].toordinal() == 1
    assert all(datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").minute not in {0, 30, 45} for value in first.values())

