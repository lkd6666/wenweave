"""Regression checks for request admission and resource ownership."""
import unittest

import httpx
from fastapi import FastAPI, Request
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db.base import Base
from app.main import RequestBoundaryMiddleware, settings
from app.models.document import Document, DocumentImageGrant
from app.models.user import User
from app.services.document_images import document_image_keys


class RequestBoundaryTests(unittest.IsolatedAsyncioTestCase):
    async def test_request_rejections_happen_before_handlers(self) -> None:
        app = FastAPI()
        consumed = []

        @app.post("/{path:path}")
        async def read_body(request: Request):
            body = await request.body()
            consumed.append(len(body))
            return {"length": len(body)}

        app.add_middleware(RequestBoundaryMiddleware)
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://app.test") as client:
            valid = await client.post("/api/auth/login", json={"username": "fixture"})
            self.assertEqual(valid.status_code, 200)
            oversized = await client.post("/api/auth/login", content=b"{}", headers={
                "Content-Type": "application/json",
                "Content-Length": str(settings.MAX_JSON_BODY_BYTES + 1),
            })
            self.assertEqual(oversized.status_code, 413)
            captured = await client.post("/api/layout-references/capture-sessions/fixture/complete", content=b"{}")
            self.assertEqual(captured.status_code, 409)
        self.assertEqual(len(consumed), 1)


class ImageOwnershipTests(unittest.TestCase):
    def test_document_grants_do_not_follow_another_documents_keys(self) -> None:
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        with Session(engine) as db:
            db.add(User(id=1, username="fixture", password_hash="unused"))
            db.flush()
            db.add_all([Document(id=1, owner_id=1), Document(id=2, owner_id=1)])
            db.flush()
            db.add(DocumentImageGrant(document_id=2, object_key="images/cover.png"))
            db.commit()
            self.assertEqual(document_image_keys(db, 1), set())
            self.assertEqual(document_image_keys(db, 2), {"images/cover.png"})
