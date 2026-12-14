from datetime import date, datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.database import get_session
from app.deps import get_current_user, get_today
from app.models import Habit, User
from app.schemas import HabitIn, HabitOut
from app.scheduling import dump_weekdays, parse_weekdays

router = APIRouter()

MAX_HABITS = 40


def habit_out(habit: Habit) -> HabitOut:
    schedule = habit.schedule if habit.schedule in {"daily", "custom"} else "daily"
    return HabitOut(
        id=habit.id,
        name=habit.name,
        icon=habit.icon,
        color=habit.color,
        schedule=schedule,  # type: ignore[arg-type]
        weekdays=parse_weekdays(habit.weekdays),
        reminder_time=habit.reminder_time,
        archived=habit.archived,
        sort_order=habit.sort_order,
        created_on=habit.created_on,
    )


def owned_habit(session: Session, user: User, habit_id: str) -> Habit:
    habit = session.get(Habit, habit_id)
    if habit is None or habit.user_id != user.id:
        raise HTTPException(status_code=404, detail="Habit not found")
    return habit


@router.get("", response_model=list[HabitOut])
def list_habits(
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
    archived: bool = False,
) -> list[HabitOut]:
    statement = (
        select(Habit)
        .where(Habit.user_id == user.id, Habit.archived == archived)
        .order_by(Habit.sort_order, Habit.created_at)
    )
    return [habit_out(habit) for habit in session.exec(statement).all()]


@router.post("", response_model=HabitOut, status_code=201)
def create_habit(
    body: HabitIn,
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
    today: Annotated[date, Depends(get_today)],
) -> HabitOut:
    count = session.exec(select(Habit).where(Habit.user_id == user.id)).all()
    if len(count) >= MAX_HABITS:
        raise HTTPException(status_code=400, detail="You can keep up to 40 habits")
    orders = [habit.sort_order for habit in count]
    now = datetime.now(timezone.utc)
    habit = Habit(
        user_id=user.id,
        name=body.name,
        icon=body.icon,
        color=body.color,
        schedule=body.schedule,
        weekdays=dump_weekdays(body.weekdays),
        reminder_time=body.reminder_time,
        archived=False,
        sort_order=(max(orders) + 1) if orders else 0,
        created_on=today,
        created_at=now,
        updated_at=now,
    )
    session.add(habit)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(status_code=400, detail="Could not create that habit") from exc
    session.refresh(habit)
    return habit_out(habit)


@router.get("/{habit_id}", response_model=HabitOut)
def get_habit(
    habit_id: str,
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
) -> HabitOut:
    return habit_out(owned_habit(session, user, habit_id))


@router.put("/{habit_id}", response_model=HabitOut)
def update_habit(
    habit_id: str,
    body: HabitIn,
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
) -> HabitOut:
    habit = owned_habit(session, user, habit_id)
    habit.name = body.name
    habit.icon = body.icon
    habit.color = body.color
    habit.schedule = body.schedule
    habit.weekdays = dump_weekdays(body.weekdays)
    habit.reminder_time = body.reminder_time
    habit.updated_at = datetime.now(timezone.utc)
    session.add(habit)
    session.commit()
    session.refresh(habit)
    return habit_out(habit)


def _set_archived(session: Session, user: User, habit_id: str, archived: bool) -> HabitOut:
    habit = owned_habit(session, user, habit_id)
    habit.archived = archived
    habit.updated_at = datetime.now(timezone.utc)
    session.add(habit)
    session.commit()
    session.refresh(habit)
    return habit_out(habit)


@router.post("/{habit_id}/archive", response_model=HabitOut)
def archive_habit(
    habit_id: str,
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
) -> HabitOut:
    return _set_archived(session, user, habit_id, True)


@router.post("/{habit_id}/restore", response_model=HabitOut)
def restore_habit(
    habit_id: str,
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
) -> HabitOut:
    return _set_archived(session, user, habit_id, False)
