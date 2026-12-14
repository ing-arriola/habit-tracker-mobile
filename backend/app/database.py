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

    # A free Render web service has 512 MB. Keep the pool tiny and recycle
    # connections so a sleeping Neon compute does not leave them stale.
    return create_engine(
        normalized,
        pool_pre_ping=True,
        pool_size=2,
        max_overflow=0,
        pool_recycle=300,
        connect_args={"connect_timeout": 15},
    )


engine = make_engine(get_settings().database_url)


def get_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session
