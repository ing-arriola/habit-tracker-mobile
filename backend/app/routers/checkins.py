from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.database import get_session
from app.deps import get_current_user, get_today
from app.models import CheckIn, User
from app.routers.habits import owned_habit
from app.schemas import CheckInOut, CheckInsOut, ToggleIn, ToggleOut
from app.scheduling import is_scheduled, parse_weekdays

router = APIRouter()


def _validate_day(habit, day: date, today: date) -> None:
    if habit.archived:
        raise HTTPException(status_code=400, detail="Unarchive this habit to check in")
    if day > today:
        raise HTTPException(status_code=400, detail="You can't check in a future day")
    if day < habit.created_on:
        raise HTTPException(status_code=400, detail="That day is before this habit started")
    if not is_scheduled(habit.schedule, parse_weekdays(habit.weekdays), day):
        raise HTTPException(status_code=400, detail="This habit isn't scheduled that day")


@router.get("", response_model=CheckInsOut)
def list_checkins(
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
    from_day: Annotated[date, Query(alias="from")],
    to: date,
) -> CheckInsOut:
    if from_day > to:
        raise HTTPException(status_code=400, detail="from must be on or before to")
    if (to - from_day).days > 420:
        raise HTTPException(status_code=400, detail="Date range is too long")
    rows = session.exec(
        select(CheckIn)
        .where(CheckIn.user_id == user.id, CheckIn.day >= from_day, CheckIn.day <= to)
        .order_by(CheckIn.day)
    ).all()
    return CheckInsOut(checkins=[CheckInOut(habit_id=row.habit_id, day=row.day) for row in rows])


@router.post("/toggle", response_model=ToggleOut)
def toggle_checkin(
    body: ToggleIn,
    session: Annotated[Session, Depends(get_session)],
    user: Annotated[User, Depends(get_current_user)],
    today: Annotated[date, Depends(get_today)],
) -> ToggleOut:
    habit = owned_habit(session, user, body.habit_id)
    _validate_day(habit, body.day, today)
    existing = session.exec(
        select(CheckIn).where(CheckIn.habit_id == habit.id, CheckIn.day == body.day)
    ).first()
    if existing is not None:
        session.delete(existing)
        session.commit()
        return ToggleOut(habit_id=habit.id, day=body.day, completed=False)
    session.add(CheckIn(habit_id=habit.id, user_id=user.id, day=body.day))
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        return ToggleOut(habit_id=habit.id, day=body.day, completed=True)
    return ToggleOut(habit_id=habit.id, day=body.day, completed=True)
