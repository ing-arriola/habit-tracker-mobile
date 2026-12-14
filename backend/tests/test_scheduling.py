from datetime import date

from app.scheduling import completion_rate, current_streak, longest_streak


def test_daily_streak_waits_for_today() -> None:
    created = date(2026, 6, 1)
    completed = {date(2026, 6, 1), date(2026, 6, 2), date(2026, 6, 3)}
    today = date(2026, 6, 4)
    assert current_streak("daily", [], completed, today, created) == 3
    assert longest_streak("daily", [], completed, today, created) == 3
    assert current_streak("daily", [], completed | {today}, today, created) == 4


def test_gap_resets_current_streak() -> None:
    created = date(2026, 6, 1)
    completed = {date(2026, 6, 1), date(2026, 6, 2), date(2026, 6, 4)}
    today = date(2026, 6, 4)
    assert current_streak("daily", [], completed, today, created) == 1
    assert longest_streak("daily", [], completed, today, created) == 2


def test_weekend_does_not_break_weekday_habit() -> None:
    created = date(2026, 6, 1)
    completed = {date(2026, 6, day) for day in range(1, 6)}
    sunday = date(2026, 6, 7)
    weekdays = [0, 1, 2, 3, 4]
    assert current_streak("custom", weekdays, completed, sunday, created) == 5
    assert longest_streak("custom", weekdays, completed, sunday, created) == 5


def test_completion_rate_ignores_days_before_creation() -> None:
    created = date(2026, 6, 3)
    today = date(2026, 6, 4)
    completed = {created}
    rate = completion_rate("daily", [], completed, today, created, window=30)
    assert rate == 0.5
