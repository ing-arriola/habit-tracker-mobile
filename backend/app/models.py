from datetime import date, datetime, timezone
from uuid import uuid4

from sqlalchemy import Date, DateTime, UniqueConstraint
from sqlmodel import Column, Field, SQLModel


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    email: str = Field(index=True, unique=True, max_length=255)
    name: str = Field(max_length=80)
    password_hash: str
    is_demo: bool = Field(default=False)
    created_at: datetime = Field(
        default_factory=utcnow,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )


class Habit(SQLModel, table=True):
    __tablename__ = "habits"

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True)
    name: str = Field(max_length=40)
    icon: str = Field(max_length=32)
    color: str = Field(max_length=7)
    schedule: str = Field(max_length=16)
    weekdays: str = Field(default="")
    reminder_time: str | None = Field(default=None, max_length=5)
    archived: bool = Field(default=False, index=True)
    sort_order: int = Field(default=0)
    created_on: date = Field(sa_column=Column(Date, nullable=False))
    created_at: datetime = Field(
        default_factory=utcnow,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
    updated_at: datetime = Field(
        default_factory=utcnow,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )


class CheckIn(SQLModel, table=True):
    __tablename__ = "checkins"
    __table_args__ = (UniqueConstraint("habit_id", "day", name="uq_checkin_habit_day"),)

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    habit_id: str = Field(foreign_key="habits.id", index=True)
    user_id: str = Field(foreign_key="users.id", index=True)
    day: date = Field(sa_column=Column(Date, nullable=False, index=True))
    created_at: datetime = Field(
        default_factory=utcnow,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
