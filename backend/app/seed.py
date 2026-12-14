import random
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone

from sqlmodel import Session, col, select

from app.models import CheckIn, Habit, User
from app.scheduling import is_scheduled, recent_scheduled_days


@dataclass(frozen=True)
class DemoHabit:
    name: str
    icon: str
    color: str
    schedule: str
    weekdays: tuple[int, ...]
    reminder_time: str | None
    bias: float
    force: int


DEMO_HABITS: tuple[DemoHabit, ...] = (
    DemoHabit("Morning pages", "✏️", "#F0A36B", "daily", (), "07:00", 1.05, 8),
    DemoHabit("Move", "🏃", "#8EB6FF", "custom", (0, 1, 2, 3, 4), "12:30", 0.95, 4),
    DemoHabit("Read", "📚", "#C4B5FD", "daily", (), "21:30", 1.1, 14),
    DemoHabit("Meditate", "🧘", "#7DDBA0", "daily", (), None, 0.85, 3),
    DemoHabit("Call home", "📞", "#F2A3C7", "custom", (0, 2, 4), "18:00", 1.0, 3),
)


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def purge_old_demos(session: Session, *, now: datetime | None = None) -> None:
    moment = now or datetime.now(timezone.utc)
    cutoff = moment - timedelta(days=2)
    demos = session.exec(select(User).where(User.is_demo.is_(True))).all()
    old_ids = [user.id for user in demos if _as_utc(user.created_at) < cutoff]
    if not old_ids:
        return
    for checkin in session.exec(select(CheckIn).where(col(CheckIn.user_id).in_(old_ids))).all():
        session.delete(checkin)
    for habit in session.exec(select(Habit).where(col(Habit.user_id).in_(old_ids))).all():
        session.delete(habit)
    for user in session.exec(select(User).where(col(User.id).in_(old_ids))).all():
        session.delete(user)
    session.commit()


def recent_demo_count(session: Session, *, now: datetime | None = None) -> int:
    moment = now or datetime.now(timezone.utc)
    cutoff = moment - timedelta(hours=1)
    demos = session.exec(select(User).where(User.is_demo.is_(True))).all()
    return sum(1 for user in demos if _as_utc(user.created_at) >= cutoff)


def seed_demo(session: Session, user: User, today: date) -> None:
    rng = random.Random(user.id)
    start = today - timedelta(days=84)
    created_at = datetime.combine(start, time.min, tzinfo=timezone.utc)
    habits: list[tuple[Habit, DemoHabit]] = []
    for index, spec in enumerate(DEMO_HABITS):
        habit = Habit(
            user_id=user.id,
            name=spec.name,
            icon=spec.icon,
            color=spec.color,
            schedule=spec.schedule,
            weekdays=",".join(str(day) for day in spec.weekdays),
            reminder_time=spec.reminder_time,
            archived=False,
            sort_order=index,
            created_on=start,
            created_at=created_at,
            updated_at=created_at,
        )
        session.add(habit)
        habits.append((habit, spec))
    session.commit()

    for habit, spec in habits:
        weekdays = list(spec.weekdays)
        chosen: set[date] = set()
        previous = False
        cursor = start
        while cursor < today:
            if is_scheduled(spec.schedule, weekdays, cursor):
                chance = (0.84 if previous else 0.4) * spec.bias
                chance = min(0.94, max(0.12, chance))
                did = rng.random() < chance
                if did:
                    chosen.add(cursor)
                previous = did
            else:
                previous = False
            cursor += timedelta(days=1)

        forced = recent_scheduled_days(spec.schedule, weekdays, today, spec.force)
        chosen.update(forced)

        if spec.name == "Meditate":
            block_start = today - timedelta(days=40)
            for offset in range(12):
                day = block_start + timedelta(days=offset)
                if start <= day < today:
                    chosen.add(day)
            for offset in range(4, 16):
                chosen.discard(today - timedelta(days=offset))
            chosen.update(forced)

        for day in sorted(chosen):
            if day < start or day >= today:
                continue
            session.add(
                CheckIn(
                    habit_id=habit.id,
                    user_id=user.id,
                    day=day,
                )
            )
    session.commit()
