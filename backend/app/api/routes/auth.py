from datetime import datetime, timedelta, timezone
from typing import Annotated
from uuid import uuid4

import jwt
from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_allow_password_change
from app.core.config import get_settings
from app.core.security import create_access_token, create_refresh_token, decode_refresh_token, verify_password
from app.db.datetime import database_clock_to_utc
from app.db.session import get_db
from app.models.user import RefreshSession, User
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.user import UserRead

router = APIRouter(prefix="/api/auth", tags=["auth"])
REFRESH_TOKEN_COOKIE = "refresh_token"


def _expiry() -> datetime:
    return datetime.now(timezone.utc) + timedelta(days=get_settings().REFRESH_TOKEN_EXPIRE_DAYS)


def _issue(user: User, session: RefreshSession, response: Response) -> TokenResponse:
    required = bool(user.password_change_required)
    access = create_access_token(str(user.id), {"role": user.role.value, "password_change_required": required, "sid": session.id})
    _set_refresh_cookie(response, create_refresh_token(str(user.id), session_id=session.id, token_id=session.token_id))
    return TokenResponse(access_token=access, password_change_required=required, user_id=user.id)


def _set_refresh_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=REFRESH_TOKEN_COOKIE,
        value=token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        path="/api/auth",
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=REFRESH_TOKEN_COOKIE,
        path="/api/auth",
        httponly=True,
        secure=get_settings().is_production,
        samesite="lax",
    )


def _refresh_failure_response(*, clear_cookie: bool = True) -> JSONResponse:
    response = JSONResponse(status_code=status.HTTP_401_UNAUTHORIZED, content={"detail": "登录会话已失效，请重新登录"})
    if clear_cookie:
        _clear_refresh_cookie(response)
    return response


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)) -> TokenResponse:
    user = db.query(User).filter(User.username == payload.username).with_for_update().first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户名或密码错误")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="账号已被禁用")
    db.query(RefreshSession).filter(
        RefreshSession.user_id == user.id, RefreshSession.expires_at <= datetime.now(timezone.utc)
    ).delete()
    session = RefreshSession(id=uuid4().hex, user_id=user.id, token_id=uuid4().hex, expires_at=_expiry())
    db.add(session)
    result = _issue(user, session, response)
    db.commit()
    return result


@router.post("/refresh", response_model=TokenResponse)
def refresh_access_token(
    response: Response,
    refresh_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
    expected_session: Annotated[str | None, Header(alias="X-Auth-Session")] = None,
) -> TokenResponse | JSONResponse:
    try:
        payload = decode_refresh_token(refresh_token or "")
        user_id = int(payload["sub"])
        session_id, token_id = payload["sid"], payload["jti"]
        if not session_id or not token_id:
            return _refresh_failure_response()
        if expected_session is not None and expected_session != session_id:
            return _refresh_failure_response(clear_cookie=False)
    except (KeyError, TypeError, ValueError, jwt.PyJWTError):
        return _refresh_failure_response()

    user = db.get(User, user_id, with_for_update=True)
    if user is None or not user.is_active:
        return _refresh_failure_response()

    updated = db.query(RefreshSession).filter(
        RefreshSession.id == session_id,
        RefreshSession.user_id == user_id,
        RefreshSession.token_id == token_id,
        RefreshSession.expires_at > datetime.now(timezone.utc),
    ).update({"token_id": uuid4().hex, "expires_at": _expiry()}, synchronize_session=False)
    if not updated:
        # A parallel tab may already have replaced this cookie.
        return _refresh_failure_response(clear_cookie=False)
    session = db.get(RefreshSession, session_id, populate_existing=True)
    result = _issue(user, session, response)
    db.commit()
    return result


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    refresh_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
    expected_session: Annotated[str | None, Header(alias="X-Auth-Session")] = None,
) -> Response:
    if isinstance(refresh_token, str):
        try:
            payload = decode_refresh_token(refresh_token)
            if expected_session is not None and expected_session != payload.get("sid"):
                response.status_code = status.HTTP_204_NO_CONTENT
                return response
            db.query(RefreshSession).filter(
                RefreshSession.id == payload["sid"], RefreshSession.user_id == int(payload["sub"])
            ).delete()
            db.commit()
        except (KeyError, TypeError, ValueError, jwt.PyJWTError):
            pass
    _clear_refresh_cookie(response)
    response.status_code = status.HTTP_204_NO_CONTENT
    return response


@router.get("/me", response_model=UserRead)
def get_me(
    current_user: User = Depends(get_current_user_allow_password_change),
    db: Session = Depends(get_db),
) -> UserRead:
    return UserRead.model_validate(current_user).model_copy(update={
        "created_at": database_clock_to_utc(current_user.created_at, db),
    })
