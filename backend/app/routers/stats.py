from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select

from app.database import get_session
from app.deps import get_current_user, get_today
from app.models import CheckIn, Habit, User
from app.schemas import DayStat, HabitStats, StatsOut
from app.scheduling import completion_rate, current_streak, is_scheduled, longest_streak, parse_weekdays

router = APIRouter()


@router.get("", response_model=StatsOut)
def stats(
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
    today: Annotated[date, Depends(get_today)],
    from_day: Annotated[date | None, Query(alias="from")] = None,
    to: date | None = None,
) -> StatsOut:
    range_to = to or today
    range_from = from_day or (range_to - timedelta(days=120))
    if range_from > range_to:
        raise HTTPException(status_code=400, detail="from must be on or before to")
    if (range_to - range_from).days > 420:
        raise HTTPException(status_code=400, detail="Date range is too long")

    habits = session.exec(
        select(Habit)
        .where(Habit.user_id == user.id, Habit.archived == False)  # noqa: E712
        .order_by(Habit.sort_order, Habit.created_at)
    ).all()
    history_from = today - timedelta(days=400)
    rows = session.exec(
        select(CheckIn).where(
            CheckIn.user_id == user.id,
            CheckIn.day >= history_from,
            CheckIn.day <= max(today, range_to),
        )
    ).all()
    by_habit: dict[str, set[date]] = {}
    for row in rows:
        by_habit.setdefault(row.habit_id, set()).add(row.day)

    habit_stats: list[HabitStats] = []
    parsed: list[tuple[Habit, list[int], set[date]]] = []
    for habit in habits:
        weekdays = parse_weekdays(habit.weekdays)
        completed = by_habit.get(habit.id, set())
        parsed.append((habit, weekdays, completed))
        habit_stats.append(
            HabitStats(
                habit_id=habit.id,
                current_streak=current_streak(habit.schedule, weekdays, completed, today, habit.created_on),
                longest_streak=longest_streak(habit.schedule, weekdays, completed, today, habit.created_on),
                scheduled_today=is_scheduled(habit.schedule, weekdays, today) and habit.created_on <= today,
                completed_today=today in completed,
                completion_rate_30d=round(
                    completion_rate(habit.schedule, weekdays, completed, today, habit.created_on),
                    4,
                ),
            )
        )

    days: list[DayStat] = []
    cursor = range_from
    while cursor <= range_to:
        scheduled = 0
        completed_count = 0
        for habit, weekdays, completed in parsed:
            if cursor < habit.created_on:
                continue
            if not is_scheduled(habit.schedule, weekdays, cursor):
                continue
            scheduled += 1
            if cursor in completed:
                completed_count += 1
        days.append(DayStat(day=cursor, scheduled=scheduled, completed=completed_count))
        cursor += timedelta(days=1)

    return StatsOut(
        today=today,
        range_from=range_from,
        range_to=range_to,
        habits=habit_stats,
        days=days,
    )
