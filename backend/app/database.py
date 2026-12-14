import os
from collections.abc import Generator

from sqlalchemy import event
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, create_engine

from app.config import get_settings
from app.db_url import normalize_database_url


def make_engine(url: str):
    normalized = normalize_database_url(url)
    if normalized.startswith("sqlite"):
        engine = create_engine(
            normalized,
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )

        @event.listens_for(engine, "connect")
        def _enable_sqlite_fks(dbapi_connection, _connection_record) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

        return engine

    connect_args: dict = {"connect_timeout": 15}
    if "-pooler." in normalized:
        # Neon's pooler runs PgBouncer in transaction mode. Server-side
        # prepared statements do not survive across pooled transactions.
        connect_args["prepare_threshold"] = None

    if os.getenv("VERCEL"):
        # Vercel Functions: instances freeze between requests and can be
        # reused (Fluid compute). Keep at most one idle connection per
        # instance, check it before use, and let Neon's pooler do the rest.
        return create_engine(
            normalized,
            pool_pre_ping=True,
            pool_size=1,
            max_overflow=4,
            pool_recycle=60,
            connect_args=connect_args,
        )

    # A free Render web service has 512 MB. Keep the pool tiny and recycle
    # connections so a sleeping Neon compute does not leave them stale.
    return create_engine(
        normalized,
        pool_pre_ping=True,
        pool_size=2,
        max_overflow=0,
        pool_recycle=300,
        connect_args=connect_args,
    )

engine = make_engine(get_settings().database_url)


def get_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session
