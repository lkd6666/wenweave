import json
import unittest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import app.models  # noqa: F401
from app.api.routes.chat import get_active_run, get_chat_run
from app.api.routes.documents import get_document
from app.db.base import Base
from app.models.agent_run import AgentRun, AgentRunStatus
from app.models.agent_run_event import AgentRunEvent
from app.models.chat_message import ChatMessage, MessageRole
from app.models.chat_session import ChatSession
from app.models.document import Document, DocumentSourceType
from app.models.document_visibility import VisibilityMode
from app.models.user import User, UserRole
from app.services.agent_run_recovery import replay_agent_turn


class ActiveRunCheckpointVisibilityTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.db = self.Session()

        self.owner = User(
            username="owner",
            display_name="发起人",
            password_hash="hash",
            role=UserRole.USER,
            is_active=True,
        )
        self.collaborator = User(
            username="collab",
            display_name="协作者",
            password_hash="hash",
            role=UserRole.USER,
            is_active=True,
        )
        self.db.add_all([self.owner, self.collaborator])
        self.db.flush()

        self.doc = Document(
            owner_id=self.owner.id,
            title="测试推文",
            current_html="<p>baseline</p>",
            source_type=DocumentSourceType.BLANK,
            visibility_mode=VisibilityMode.ALL,
        )
        self.db.add(self.doc)
        self.db.flush()

        self.session = ChatSession(document_id=self.doc.id, title="默认对话")
        self.db.add(self.session)
        self.db.flush()

        self.user_message = ChatMessage(
            document_id=self.doc.id,
            session_id=self.session.id,
            role=MessageRole.USER,
            content="修改正文",
            html_before="<p>baseline</p>",
        )
        self.db.add(self.user_message)
        self.db.flush()
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def _create_run(
        self,
        *,
        run_id: str = "run-1",
        status: AgentRunStatus = AgentRunStatus.RUNNING,
        checkpoint_html: str = "",
        checkpoint_document_html: str | None = None,
        event_sequence: int = 0,
    ) -> AgentRun:
        run = AgentRun(
            id=run_id,
            document_id=self.doc.id,
            session_id=self.session.id,
            user_id=self.owner.id,
            user_message_id=self.user_message.id,
            client_request_id=f"req-{run_id}",
            status=status,
            checkpoint_html=checkpoint_html,
            checkpoint_document_html=checkpoint_document_html,
            event_sequence=event_sequence,
        )
        self.db.add(run)
        self.db.commit()
        return run

    def _add_event(self, run_id: str, sequence: int, event: str, data: dict) -> None:
        self.db.add(
            AgentRunEvent(
                run_id=run_id,
                sequence=sequence,
                event=event,
                payload_json=json.dumps(data, ensure_ascii=False),
            )
        )
        self.db.commit()

    def test_get_document_returns_active_checkpoint_for_owner_and_collaborator_without_mutating_db(self) -> None:
        self._create_run(
            checkpoint_html="<p>mid-run v2</p>",
            checkpoint_document_html="<p>baseline</p>",
        )

        owner_detail = get_document(self.doc.id, self.owner, self.db)
        collab_detail = get_document(self.doc.id, self.collaborator, self.db)

        self.assertTrue(owner_detail.is_ai_editing)
        self.assertEqual(owner_detail.current_html, "<p>mid-run v2</p>")
        self.assertTrue(collab_detail.is_ai_editing)
        self.assertEqual(collab_detail.current_html, "<p>mid-run v2</p>")

        # The committed database baseline remains untouched until terminal save.
        self.db.expire_all()
        self.assertEqual(self.db.get(Document, self.doc.id).current_html, "<p>baseline</p>")

    def test_get_document_supports_empty_checkpoint_and_guards_diverged_baseline(self) -> None:
        run = self._create_run(
            checkpoint_html="",
            checkpoint_document_html="<p>baseline</p>",
        )
        detail = get_document(self.doc.id, self.collaborator, self.db)
        self.assertEqual(detail.current_html, "")

        # Simulate an out-of-band DB change diverging from checkpoint_document_html.
        self.doc.current_html = "<p>external write</p>"
        run.checkpoint_html = "<p>stale candidate</p>"
        self.db.commit()
        diverged = get_document(self.doc.id, self.collaborator, self.db)
        self.assertEqual(diverged.current_html, "<p>external write</p>")

    def test_active_run_returns_checkpoint_html_and_ahead_of_timeline_flag(self) -> None:
        run = self._create_run(
            checkpoint_html="<p>v2</p>",
            checkpoint_document_html="<p>baseline</p>",
            event_sequence=2,
        )
        self._add_event(run.id, 1, "tool_call", {"id": "t1", "name": "edit_file", "arguments": {}})
        self._add_event(run.id, 2, "tool_result", {"id": "t1", "name": "edit_file", "result": "ok", "html": "<p>v2</p>"})

        active = get_active_run(self.doc.id, self.owner, self.db)
        self.assertIsNotNone(active)
        self.assertEqual(active.checkpoint_html, "<p>v2</p>")
        self.assertFalse(active.checkpoint_ahead_of_timeline)

        # Collaborators do not hijack the owner's active run stream.
        self.assertIsNone(get_active_run(self.doc.id, self.collaborator, self.db))

        # A newer edit persisted checkpoint_html before its tool_result reached event_sequence.
        run.checkpoint_html = "<p>v3</p>"
        self.db.commit()
        ahead = get_active_run(self.doc.id, self.owner, self.db)
        self.assertEqual(ahead.checkpoint_html, "<p>v3</p>")
        self.assertTrue(ahead.checkpoint_ahead_of_timeline)

        fetched = get_chat_run(self.doc.id, run.id, self.owner, self.db)
        self.assertEqual(fetched.checkpoint_html, "<p>v3</p>")
        self.assertTrue(fetched.checkpoint_ahead_of_timeline)

        # Waiting for user input commits timeline and checkpoint atomically.
        run.status = AgentRunStatus.WAITING_FOR_INPUT
        self.db.commit()
        waiting = get_active_run(self.doc.id, self.owner, self.db)
        self.assertEqual(waiting.checkpoint_html, "<p>v3</p>")
        self.assertFalse(waiting.checkpoint_ahead_of_timeline)

        # Terminal runs do not serve active checkpoint_html.
        run.status = AgentRunStatus.COMPLETED
        self.db.commit()
        terminal = get_chat_run(self.doc.id, run.id, self.owner, self.db)
        self.assertIsNone(terminal.checkpoint_html)
        self.assertFalse(terminal.checkpoint_ahead_of_timeline)

    def test_replay_agent_turn_tracks_latest_html_including_empty_string(self) -> None:
        events = [
            AgentRunEvent(
                run_id="r",
                sequence=1,
                event="tool_call",
                payload_json=json.dumps({"id": "t1", "name": "write_file", "arguments": {}}),
            ),
            AgentRunEvent(
                run_id="r",
                sequence=2,
                event="tool_result",
                payload_json=json.dumps({"id": "t1", "name": "write_file", "result": "ok", "html": ""}),
            ),
        ]
        replayed = replay_agent_turn(events)
        self.assertEqual(replayed.latest_html, "")
        self.assertTrue(replayed.tool_calls[0]["html_changed"])


if __name__ == "__main__":
    unittest.main()
