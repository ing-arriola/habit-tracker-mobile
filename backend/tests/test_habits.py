from datetime import date, datetime, timezone

from sqlmodel import Session

from app.database import engine
from app.models import Habit
from tests.conftest import bearer


def register(client, email: str = "ada@example.com") -> dict:
    response = client.post(
        "/auth/register",
        json={"email": email, "password": "supersecret1", "name": "Ada"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_habit_crud_archive_and_ownership(client) -> None:
    owner = register(client)
    other = register(client, "grace@example.com")
    headers = bearer(owner["access_token"], "2026-06-04")
    created = client.post(
        "/habits",
        headers=headers,
        json={
            "name": "  Read  ",
            "icon": "📚",
            "color": "#c4b5fd",
            "schedule": "custom",
            "weekdays": [0, 2, 4],
            "reminder_time": "21:30",
        },
    )
    assert created.status_code == 201, created.text
    habit = created.json()
    assert habit["name"] == "Read"
    assert habit["color"] == "#C4B5FD"
    assert habit["weekdays"] == [0, 2, 4]
    assert habit["created_on"] == "2026-06-04"

    invalid = client.post(
        "/habits",
        headers=headers,
        json={"name": "Nope", "icon": "📚", "color": "blue", "schedule": "custom", "weekdays": []},
    )
    assert invalid.status_code == 422

    updated = client.put(
        f"/habits/{habit['id']}",
        headers=headers,
        json={
            "name": "Read more",
            "icon": "📚",
            "color": "#C4B5FD",
            "schedule": "daily",
            "weekdays": [0],
            "reminder_time": None,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["schedule"] == "daily"
    assert updated.json()["weekdays"] == []

    hidden = client.get(f"/habits/{habit['id']}", headers=bearer(other["access_token"]))
    assert hidden.status_code == 404

    archived = client.post(f"/habits/{habit['id']}/archive", headers=headers)
    assert archived.status_code == 200
    assert client.get("/habits", headers=headers).json() == []
    assert len(client.get("/habits?archived=true", headers=headers).json()) == 1
    restored = client.post(f"/habits/{habit['id']}/restore", headers=headers)
    assert restored.json()["archived"] is False


def test_checkins_streaks_and_schedule_rules(client) -> None:
    owner = register(client)
    headers = bearer(owner["access_token"], "2026-06-04")
    created = client.post(
        "/habits",
        headers=headers,
        json={"name": "Read", "icon": "📚", "color": "#C4B5FD", "schedule": "daily", "weekdays": []},
    )
    habit_id = created.json()["id"]
    with Session(engine) as session:
        habit = session.get(Habit, habit_id)
        assert habit is not None
        habit.created_on = date(2026, 6, 1)
        habit.created_at = datetime(2026, 6, 1, tzinfo=timezone.utc)
        session.add(habit)
        session.commit()

    for day in ("2026-06-01", "2026-06-02", "2026-06-03"):
        toggled = client.post(
            "/checkins/toggle",
            headers=headers,
            json={"habit_id": habit_id, "day": day},
        )
        assert toggled.status_code == 200, toggled.text
        assert toggled.json()["completed"] is True

    again = client.post(
        "/checkins/toggle",
        headers=headers,
        json={"habit_id": habit_id, "day": "2026-06-03"},
    )
    assert again.json()["completed"] is False
    client.post("/checkins/toggle", headers=headers, json={"habit_id": habit_id, "day": "2026-06-03"})

    future = client.post(
        "/checkins/toggle",
        headers=headers,
        json={"habit_id": habit_id, "day": "2026-06-05"},
    )
    assert future.status_code == 400

    stats = client.get("/stats?from=2026-06-01&to=2026-06-04", headers=headers).json()
    assert stats["habits"][0]["current_streak"] == 3
    assert stats["habits"][0]["completed_today"] is False
    assert len(stats["days"]) == 4
    assert stats["days"][-1] == {"day": "2026-06-04", "scheduled": 1, "completed": 0}

    weekend = client.post(
        "/habits",
        headers=bearer(owner["access_token"], "2026-06-07"),
        json={
            "name": "Move",
            "icon": "🏃",
            "color": "#8EB6FF",
            "schedule": "custom",
            "weekdays": [0, 1, 2, 3, 4],
        },
    )
    move_id = weekend.json()["id"]
    with Session(engine) as session:
        habit = session.get(Habit, move_id)
        assert habit is not None
        habit.created_on = date(2026, 6, 1)
        session.add(habit)
        session.commit()
    sunday = client.post(
        "/checkins/toggle",
        headers=bearer(owner["access_token"], "2026-06-07"),
        json={"habit_id": move_id, "day": "2026-06-07"},
    )
    assert sunday.status_code == 400
