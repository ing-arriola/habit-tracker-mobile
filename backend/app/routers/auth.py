from datetime import datetime, timezone
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.config import get_settings
from app.database import get_session
from app.deps import get_current_user
from app.models import User
from app.schemas import DemoIn, LoginIn, RegisterIn, TokenOut, UserOut
from app.security import create_access_token, hash_password, verify_password
from app.seed import purge_old_demos, recent_demo_count, seed_demo

router = APIRouter()


def _user_out(user: User) -> UserOut:
    return UserOut(id=user.id, email=user.email, name=user.name, is_demo=user.is_demo)


def _token(user: User) -> TokenOut:
    settings = get_settings()
    return TokenOut(
        access_token=create_access_token(
            user_id=user.id,
            secret=settings.secret_key,
            expires_minutes=settings.access_token_expire_minutes,
        ),
        user=_user_out(user),
    )


def _assert_client_day(today) -> None:
    server_day = datetime.now(timezone.utc).date()
    if abs((today - server_day).days) > 1:
        raise HTTPException(status_code=400, detail="Client date is too far from the server date")


@router.post("/register", response_model=TokenOut, status_code=201)
def register(body: RegisterIn, session: Annotated[Session, Depends(get_session)]) -> TokenOut:
    email = body.email.lower()
    existing = session.exec(select(User).where(User.email == email)).first()
    if existing is not None:
        raise HTTPException(status_code=409, detail="An account with that email already exists")
    user = User(
        email=email,
        name=body.name,
        password_hash=hash_password(body.password),
        is_demo=False,
    )
    session.add(user)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(status_code=409, detail="An account with that email already exists") from exc
    session.refresh(user)
    return _token(user)


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, session: Annotated[Session, Depends(get_session)]) -> TokenOut:
    email = body.email.lower()
    user = session.exec(select(User).where(User.email == email)).first()
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    return _token(user)


@router.post("/demo", response_model=TokenOut)
def demo(body: DemoIn, session: Annotated[Session, Depends(get_session)]) -> TokenOut:
    _assert_client_day(body.today)
    purge_old_demos(session)
    if recent_demo_count(session) >= 40:
        raise HTTPException(
            status_code=429,
            detail="Too many demo sessions were just created. Try again in a little while.",
        )
    user = User(
        email=f"demo+{uuid4().hex[:10]}@demo.ritual.app",
        name="Alex Rivera",
        password_hash=hash_password(uuid4().hex),
        is_demo=True,
        created_at=datetime.now(timezone.utc),
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    seed_demo(session, user, body.today)
    return _token(user)


@router.get("/me", response_model=UserOut)
def me(user: Annotated[User, Depends(get_current_user)]) -> UserOut:
    return _user_out(user)
