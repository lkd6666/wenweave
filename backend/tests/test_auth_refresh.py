import unittest
from unittest.mock import patch
from http.cookies import SimpleCookie

from fastapi import HTTPException, Response
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

import app.models  # noqa: F401

from app.api.deps import get_current_user
from app.api.routes.auth import REFRESH_TOKEN_COOKIE, login, logout, refresh_access_token
from app.db.base import Base
from app.schemas.auth import LoginRequest
from app.core.security import (
    ACCESS_TOKEN_TYPE,
    REFRESH_TOKEN_TYPE,
    create_access_token,
    create_refresh_token,
    create_scoped_token,
    hash_password,
    decode_access_token,
)
from app.models.user import User, UserRole


class AuthRefreshTests(unittest.TestCase):
    def setUp(self) -> None:
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        self.db = Session(engine)
        self.addCleanup(engine.dispose)
        self.addCleanup(self.db.close)
        self.user = User(username="editor", password_hash=hash_password("long test password"), role=UserRole.USER)
        self.db.add(self.user)
        self.db.commit()

    def _sign_in(self) -> str:
        response = Response()
        login(LoginRequest(username="editor", password="long test password"), response, self.db)
        return self._cookie(response)

    @staticmethod
    def _cookie(response: Response) -> str:
        return SimpleCookie(response.headers["set-cookie"])[REFRESH_TOKEN_COOKIE].value

    def test_refresh_rotates_cookie_and_returns_a_new_access_token(self) -> None:
        previous = self._sign_in()
        response = Response()
        refreshed = refresh_access_token(
            response=response,
            refresh_token=previous,
            db=self.db,
        )

        self.assertEqual(decode_access_token(refreshed.access_token)["token_type"], ACCESS_TOKEN_TYPE)
        self.assertIn(f"{REFRESH_TOKEN_COOKIE}=", response.headers["set-cookie"])
        self.assertIn("HttpOnly", response.headers["set-cookie"])
        current = self._cookie(response)
        self.assertNotEqual(current, previous)
        self.assertEqual(refresh_access_token(Response(), previous, self.db).status_code, 401)
        logout(Response(), current, self.db)
        self.assertEqual(refresh_access_token(Response(), current, self.db).status_code, 401)
        with self.assertRaises(HTTPException):
            with patch("app.api.deps.SessionLocal", return_value=self.db):
                get_current_user(token=refreshed.access_token)

    def test_resource_credential_stays_scoped(self) -> None:
        scoped = create_scoped_token(str(self.user.id), "document-download")
        self.assertEqual(decode_access_token(scoped)["scope"], "document-download")
        with self.assertRaises(HTTPException):
            with patch("app.api.deps.SessionLocal", return_value=self.db):
                get_current_user(token=scoped)

    def test_access_token_cannot_refresh_and_refresh_token_cannot_authorize(self) -> None:
        refresh_response = refresh_access_token(
            response=Response(),
            refresh_token=create_access_token(str(self.user.id)),
            db=self.db,
        )
        self.assertEqual(refresh_response.status_code, 401)
        self.assertIn("Max-Age=0", refresh_response.headers["set-cookie"])

        refresh_token = create_refresh_token(str(self.user.id))
        self.assertEqual(decode_access_token(refresh_token)["token_type"], REFRESH_TOKEN_TYPE)
        with self.assertRaises(HTTPException) as access_error:
            with patch("app.api.deps.SessionLocal", return_value=self.db):
                get_current_user(token=refresh_token)
        self.assertEqual(access_error.exception.status_code, 401)


if __name__ == "__main__":
    unittest.main()
