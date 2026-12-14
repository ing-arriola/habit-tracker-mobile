import os
from collections.abc import Generator
from pathlib import Path

DB_PATH = Path("/tmp/ritual-pytest.db")
if DB_PATH.exists():
    DB_PATH.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{DB_PATH}"
os.environ["SECRET_KEY"] = "test-secret-key-at-least-32-bytes"
os.environ["APP_ENV"] = "development"
os.environ["ALLOWED_ORIGINS"] = "http://localhost:8081"

from alembic import command
from alembic.config import Config

ROOT = Path(__file__).resolve().parents[1]
command.upgrade(Config(str(ROOT / "alembic.ini")), "head")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlmodel import Session

from app.database import engine
from app.main import app


@pytest.fixture(autouse=True)
def _clean_tables() -> Generator[None, None, None]:
    with Session(engine) as session:
        session.execute(text("DELETE FROM checkins"))
        session.execute(text("DELETE FROM habits"))
        session.execute(text("DELETE FROM users"))
        session.commit()
    yield


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    with TestClient(app) as test_client:
        yield test_client


def bearer(token: str, day: str | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {token}"}
    if day:
        headers["X-Client-Date"] = day
    return headers
