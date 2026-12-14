"""Streak rules. Keep in sync with app/src/lib/streaks.ts."""

from datetime import date, timedelta


def parse_weekdays(value: str) -> list[int]:
    if not value:
        return []
    return [int(part) for part in value.split(",") if part != ""]


def dump_weekdays(days: list[int]) -> str:
    return ",".join(str(day) for day in sorted(set(days)))


def is_scheduled(schedule: str, weekdays: list[int], day: date) -> bool:
    if schedule == "daily":
        return True
    return day.weekday() in weekdays


def current_streak(
    schedule: str,
    weekdays: list[int],
    completed: set[date],
    today: date,
    created_on: date,
) -> int:
    if today < created_on:
        return 0
    cursor = today
    if not is_scheduled(schedule, weekdays, today) or today not in completed:
        cursor -= timedelta(days=1)
    streak = 0
    for _ in range(500):
        if cursor < created_on:
            break
        if not is_scheduled(schedule, weekdays, cursor):
            cursor -= timedelta(days=1)
            continue
        if cursor in completed:
            streak += 1
            cursor -= timedelta(days=1)
            continue
        break
    return streak


def longest_streak(
    schedule: str,
    weekdays: list[int],
    completed: set[date],
    today: date,
    created_on: date,
) -> int:
    if today < created_on:
        return 0
    longest = 0
    current = 0
    cursor = created_on
    while cursor <= today:
        if is_scheduled(schedule, weekdays, cursor):
            if cursor in completed:
                current += 1
                longest = max(longest, current)
            else:
                current = 0
        cursor += timedelta(days=1)
    return longest


def completion_rate(
    schedule: str,
    weekdays: list[int],
    completed: set[date],
    today: date,
    created_on: date,
    window: int = 30,
) -> float:
    start = max(created_on, today - timedelta(days=window - 1))
    scheduled = 0
    done = 0
    cursor = start
    while cursor <= today:
        if is_scheduled(schedule, weekdays, cursor):
            scheduled += 1
            if cursor in completed:
                done += 1
        cursor += timedelta(days=1)
    if scheduled == 0:
        return 0.0
    return done / scheduled


def recent_scheduled_days(schedule: str, weekdays: list[int], today: date, count: int) -> list[date]:
    found: list[date] = []
    cursor = today - timedelta(days=1)
    while len(found) < count and cursor > today - timedelta(days=500):
        if is_scheduled(schedule, weekdays, cursor):
            found.append(cursor)
        cursor -= timedelta(days=1)
    return found
