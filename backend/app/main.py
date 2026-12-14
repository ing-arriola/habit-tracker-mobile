from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

from app.config import DEFAULT_SECRET, get_settings
from app.database import get_session
from app.routers import auth, checkins, habits, stats


def create_app() -> FastAPI:
    settings = get_settings()
    if settings.is_production and (settings.secret_key == DEFAULT_SECRET or len(settings.secret_key) < 16):
        raise RuntimeError("Set a strong SECRET_KEY when APP_ENV=production")

    app = FastAPI(
        title="Ritual API",
        version="1.0.0",
        description="Habit tracker API for the Ritual portfolio app.",
    )
    origins = settings.cors_origins
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"] if origins == ["*"] else origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/")
    def root() -> dict[str, str]:
        return {"name": "Ritual API", "status": "ok", "docs": "/docs"}

    @app.get("/health")
    def health(session: Session = Depends(get_session)) -> dict[str, str]:
        try:
            session.exec(select(1)).one()
        except Exception as exc:
            raise HTTPException(status_code=503, detail="Database is waking up") from exc
        return {"status": "ok"}

    app.include_router(auth.router, prefix="/auth", tags=["auth"])
    app.include_router(habits.router, prefix="/habits", tags=["habits"])
    app.include_router(checkins.router, prefix="/checkins", tags=["checkins"])
    app.include_router(stats.router, prefix="/stats", tags=["stats"])
    return app


app = create_app()
