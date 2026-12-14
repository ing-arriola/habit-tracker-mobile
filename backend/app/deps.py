from datetime import date, datetime, timezone
from typing import Annotated

from fastapi import Depends, Header, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlmodel import Session

from app.config import get_settings
from app.database import get_session
from app.models import User
from app.security import AuthError, decode_user_id

bearer_scheme = HTTPBearer(auto_error=False)


def resolve_today(raw: str | None) -> date:
    if raw is None or raw == "":
        return datetime.now(timezone.utc).date()
    try:
        return date.fromisoformat(raw)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="X-Client-Date must be YYYY-MM-DD") from exc


def get_today(x_client_date: Annotated[str | None, Header()] = None) -> date:
    return resolve_today(x_client_date)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    session: Annotated[Session, Depends(get_session)],
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Not authenticated")
    settings = get_settings()
    try:
        user_id = decode_user_id(credentials.credentials, settings.secret_key)
    except AuthError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired session") from exc
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user
