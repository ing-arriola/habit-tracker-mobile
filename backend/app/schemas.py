import re
from datetime import date
from typing import Literal, Self

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=1, max_length=80)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if not cleaned:
            raise ValueError("Name must not be blank")
        return cleaned


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class DemoIn(BaseModel):
    today: date


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    is_demo: bool


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class HabitIn(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    icon: str = Field(min_length=1, max_length=32)
    color: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")
    schedule: Literal["daily", "custom"]
    weekdays: list[int] = Field(default_factory=list)
    reminder_time: str | None = None

    @field_validator("name", "icon")
    @classmethod
    def clean_text(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if not cleaned:
            raise ValueError("Must not be blank")
        return cleaned

    @field_validator("color")
    @classmethod
    def normalize_color(cls, value: str) -> str:
        return value.upper()

    @field_validator("reminder_time", mode="before")
    @classmethod
    def blank_reminder(cls, value: object) -> object:
        if value is None or value == "":
            return None
        return value

    @field_validator("reminder_time")
    @classmethod
    def check_reminder(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", value):
            raise ValueError("Reminder time must be HH:MM")
        return value

    @model_validator(mode="after")
    def check_schedule(self) -> Self:
        if any(day < 0 or day > 6 for day in self.weekdays):
            raise ValueError("Weekdays must be between 0 (Monday) and 6 (Sunday)")
        if len(set(self.weekdays)) != len(self.weekdays):
            raise ValueError("Weekdays must be unique")
        if self.schedule == "custom" and not self.weekdays:
            raise ValueError("Choose at least one day")
        if self.schedule == "daily":
            self.weekdays = []
        else:
            self.weekdays = sorted(self.weekdays)
        return self


class HabitOut(BaseModel):
    id: str
    name: str
    icon: str
    color: str
    schedule: Literal["daily", "custom"]
    weekdays: list[int]
    reminder_time: str | None
    archived: bool
    sort_order: int
    created_on: date


class ToggleIn(BaseModel):
    habit_id: str
    day: date


class ToggleOut(BaseModel):
    habit_id: str
    day: date
    completed: bool


class CheckInOut(BaseModel):
    habit_id: str
    day: date


class CheckInsOut(BaseModel):
    checkins: list[CheckInOut]


class HabitStats(BaseModel):
    habit_id: str
    current_streak: int
    longest_streak: int
    scheduled_today: bool
    completed_today: bool
    completion_rate_30d: float


class DayStat(BaseModel):
    day: date
    scheduled: int
    completed: int


class StatsOut(BaseModel):
    today: date
    range_from: date
    range_to: date
    habits: list[HabitStats]
    days: list[DayStat]
