from datetime import datetime, timedelta, timezone

import pytest
from sqlmodel import Session, select

from app.config import get_settings
from app.database import engine
from app.main import create_app
from app.models import User
from tests.conftest import bearer


def test_health_and_root(client) -> None:
    assert client.get("/health").json() == {"status": "ok"}
    assert client.get("/").json()["name"] == "Ritual API"


def test_cors_allows_configured_origin(client) -> None:
    response = client.options(
        "/health",
        headers={
            "Origin": "http://localhost:8081",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.headers.get("access-control-allow-origin") == "http://localhost:8081"


def test_register_login_and_me(client) -> None:
    created = client.post(
        "/auth/register",
        json={"email": "Ada@Example.com", "password": "supersecret1", "name": "  Ada  Lovelace "},
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["user"]["email"] == "ada@example.com"
    assert body["user"]["name"] == "Ada Lovelace"
    assert body["user"]["is_demo"] is False

    me = client.get("/auth/me", headers=bearer(body["access_token"]))
    assert me.status_code == 200
    assert me.json()["id"] == body["user"]["id"]

    logged = client.post(
        "/auth/login",
        json={"email": "ada@example.com", "password": "supersecret1"},
    )
    assert logged.status_code == 200
    assert client.get("/habits").status_code == 401
    assert client.post("/auth/login", json={"email": "ada@example.com", "password": "nope-nope"}).status_code == 401


def test_duplicate_email_and_short_password(client) -> None:
    payload = {"email": "ada@example.com", "password": "supersecret1", "name": "Ada"}
    assert client.post("/auth/register", json=payload).status_code == 201
    assert client.post("/auth/register", json=payload).status_code == 409
    short = client.post(
        "/auth/register",
        json={"email": "short@example.com", "password": "short", "name": "Ada"},
    )
    assert short.status_code == 422


def test_demo_seeds_private_history_and_purges_old_ones(client) -> None:
    today = datetime.now(timezone.utc).date().isoformat()
    first = client.post("/auth/demo", json={"today": today})
    assert first.status_code == 200, first.text
    token = first.json()["access_token"]
    headers = bearer(token, today)
    assert first.json()["user"]["is_demo"] is True
    assert first.json()["user"]["name"] == "Alex Rivera"

    habits = client.get("/habits", headers=headers)
    assert habits.status_code == 200
    assert len(habits.json()) == 5
    start = (datetime.now(timezone.utc).date() - timedelta(days=100)).isoformat()
    listed = client.get(f"/checkins?from={start}&to={today}", headers=headers)
    assert listed.status_code == 200, listed.text
    checkins = listed.json()["checkins"]
    assert len(checkins) > 40
    assert all(item["day"] != today for item in checkins)

    stats = client.get("/stats", headers=headers).json()
    meditate = next(habit for habit in habits.json() if habit["name"] == "Meditate")
    meditate_stats = next(item for item in stats["habits"] if item["habit_id"] == meditate["id"])
    assert meditate_stats["current_streak"] == 3
    assert meditate_stats["longest_streak"] >= 12
    assert meditate_stats["completed_today"] is False
    assert all(item["completed_today"] is False for item in stats["habits"])

    with Session(engine) as session:
        user = session.exec(select(User).where(User.email == first.json()["user"]["email"])).one()
        user.created_at = datetime.now(timezone.utc) - timedelta(days=10)
        session.add(user)
        session.commit()

    second = client.post("/auth/demo", json={"today": today})
    assert second.status_code == 200
    stale = client.get("/auth/me", headers=headers)
    assert stale.status_code == 401


def test_production_refuses_default_secret(monkeypatch: pytest.MonkeyPatch) -> None:
    get_settings.cache_clear()
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SECRET_KEY", "dev-only-change-me")
    try:
        with pytest.raises(RuntimeError):
            create_app()
    finally:
        get_settings.cache_clear()
