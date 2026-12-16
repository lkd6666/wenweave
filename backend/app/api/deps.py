"""通用依赖注入：当前登录用户、管理员权限校验。"""
from __future__ import annotations

from typing import Optional

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session, selectinload

from app.core.security import decode_bearer_token
from app.db.session import SessionLocal
from app.models.user import RefreshSession, User, UserRole

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


def _resolve_current_user(token: Optional[str], db: Session) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="未登录或登录已过期",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not token:
        raise credentials_exception
    try:
        payload = decode_bearer_token(token)
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        raise credentials_exception

    user = db.get(User, user_id, options=(selectinload(User.groups),))
    if user is None or not user.is_active:
        raise credentials_exception
    session_id = payload.get("sid")
    if session_id is not None:
        session = db.get(RefreshSession, session_id)
        if session is None or session.user_id != user_id:
            raise credentials_exception
    return user


def get_current_user(token: Optional[str] = Depends(oauth2_scheme)) -> User:
    user = get_current_user_allow_password_change(token)
    if user.password_change_required:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="当前密码存在安全风险，请先修改密码")
    return user


def get_current_user_allow_password_change(
    token: Optional[str] = Depends(oauth2_scheme),
) -> User:
    """Allow only the account endpoints to work while a password is being replaced."""
    with SessionLocal() as db:
        return _resolve_current_user(token, db)


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="需要管理员权限")
    return current_user
