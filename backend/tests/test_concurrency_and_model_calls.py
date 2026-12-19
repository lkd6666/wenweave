from __future__ import annotations

import asyncio
import unittest
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

import app.models  # noqa: F401 - register every SQLAlchemy model
import httpx
from fastapi import HTTPException, Request
from langchain_core.messages import AIMessage
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.api.routes.model_calls import export_model_calls_csv, list_model_calls
from app.api.routes.workboard import get_workboard
from app.db.base import Base
from app.models.agent_run import AgentRun, AgentRunStatus
from app.models.ai_image_model import AIImageModel
from app.models.ai_model import AIModel
from app.models.ai_provider import AIProvider, ProviderType
from app.models.app_runtime_lock import AppRuntimeLock
from app.models.chat_message import ChatMessage, MessageRole
from app.models.chat_session import ChatSession
from app.models.client_ip_settings import ClientIpSettings
from app.models.document import Document
from app.models.image_generation import (
    ImageGeneration,
    ImageGenerationOperation,
    ImageGenerationPurpose,
    ImageGenerationSource,
    ImageGenerationStatus,
)
from app.models.model_call_record import ModelCallRecord, ModelCallSource, ModelCallStatus
from app.models.user import User, UserRole
from app.models.user_group import UserGroup, user_group_members
from app.schemas.concurrency import (
    ConcurrencyGlobalSettingsUpdate,
    GroupConcurrencyRuleUpsert,
    UserConcurrencyRuleUpsert,
)
from app.services.concurrency import (
    get_runtime_overview,
    require_agent_capacity,
    require_image_generation_capacity,
    resolve_effective_user_policy,
    update_global_concurrency_settings,
    upsert_group_concurrency_rule,
    upsert_user_concurrency_rule,
)
from app.services.model_call_accounting import (
    ModelCallTracker,
    extract_http_status,
    infer_chat_endpoint,
    usage_from_message,
)
from app.services.operation_logs import (
    diagnose_client_ip,
    invalidate_client_ip_settings_cache,
    parse_trusted_client_ip_headers,
    parse_trusted_proxy_cidrs,
    resolve_client_ip,
)


def _make_request(peer: str, headers: dict[str, str]) -> Request:
    return Request(
        {
            "type": "http",
            "method": "GET",
            "scheme": "http",
            "path": "/api/operation-logs/ip-diagnostics",
            "headers": [(k.lower().encode("latin-1"), v.encode("latin-1")) for k, v in headers.items()],
            "client": (peer, 12345),
            "server": ("testserver", 80),
        }
    )


class ClientIpDcdnTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.SessionFactory = sessionmaker(bind=self.engine)
        invalidate_client_ip_settings_cache()

    def tearDown(self) -> None:
        invalidate_client_ip_settings_cache()
        self.engine.dispose()

    def test_ali_cdn_real_ip_honored_only_for_trusted_peer(self) -> None:
        req_trusted = _make_request(
            "127.0.0.1",
            {
                "Ali-CDN-Real-IP": "116.24.10.88",
                "X-Forwarded-For": "116.24.10.88, 47.123.117.62, 172.18.0.5",
            },
        )
        req_untrusted = _make_request(
            "203.0.113.99",
            {
                "Ali-CDN-Real-IP": "116.24.10.88",
                "X-Forwarded-For": "116.24.10.88",
            },
        )
        self.assertEqual(
            resolve_client_ip(
                req_trusted,
                ["127.0.0.1/32", "172.16.0.0/12"],
                trusted_client_ip_headers=["Ali-CDN-Real-IP"],
            ),
            "116.24.10.88",
        )
        # Untrusted direct peer must never be able to spoof Ali-CDN-Real-IP.
        self.assertEqual(
            resolve_client_ip(
                req_untrusted,
                ["127.0.0.1/32", "172.16.0.0/12"],
                trusted_client_ip_headers=["Ali-CDN-Real-IP"],
            ),
            "203.0.113.99",
        )

    def test_trusted_proxy_hops_skips_dynamic_dcdn_ip_and_blocks_leftmost_spoof(self) -> None:
        req = _make_request(
            "127.0.0.1",
            {
                "X-Forwarded-For": "9.9.9.9, 116.24.10.88, 47.123.117.62, 172.18.0.5",
            },
        )
        self.assertEqual(
            resolve_client_ip(
                req,
                ["127.0.0.1/32", "172.16.0.0/12"],
                trusted_proxy_hops=1,
            ),
            "116.24.10.88",
        )

    def test_strict_validation_rejects_wildcard_cidrs_and_invalid_headers(self) -> None:
        with self.assertRaises(ValueError):
            parse_trusted_proxy_cidrs("127.0.0.1/32,0.0.0.0/0", strict=True)
        with self.assertRaises(ValueError):
            parse_trusted_proxy_cidrs("::/0", strict=True)
        with self.assertRaises(ValueError):
            parse_trusted_client_ip_headers("Authorization", strict=True)
        self.assertEqual(
            parse_trusted_client_ip_headers("Ali-CDN-Real-IP, X-Real-IP, ali-cdn-real-ip", strict=True),
            ["ali-cdn-real-ip", "x-real-ip"],
        )

    def test_database_override_takes_effect_live_and_diagnostics_report_source(self) -> None:
        with self.SessionFactory() as db:
            db.add(
                ClientIpSettings(
                    id=1,
                    override_enabled=True,
                    trusted_proxy_cidrs="127.0.0.1/32,172.16.0.0/12",
                    trusted_client_ip_headers="ali-cdn-real-ip",
                    trusted_proxy_hops=1,
                )
            )
            db.commit()

        req = _make_request(
            "127.0.0.1",
            {
                "Ali-CDN-Real-IP": "120.79.55.12",
                "X-Forwarded-For": "47.123.117.62, 172.18.0.2",
            },
        )
        with patch("app.services.operation_logs.SessionLocal", self.SessionFactory):
            invalidate_client_ip_settings_cache()
            self.assertEqual(resolve_client_ip(req), "120.79.55.12")
            diag = diagnose_client_ip(req)
            self.assertEqual(diag["resolved_ip"], "120.79.55.12")
            self.assertEqual(diag["matched_source"], "header:ali-cdn-real-ip")
            self.assertEqual(diag["effective_source"], "database")
            self.assertTrue(diag["peer_trusted"])

    def test_default_proxy_mode_resolves_ali_cdn_real_ip_out_of_the_box(self) -> None:
        from app.core.config import Settings

        default_settings = Settings(_env_file=None)
        self.assertEqual(default_settings.CLIENT_IP_MODE, "proxy")
        self.assertIn("127.0.0.1/32", default_settings.trusted_proxy_cidrs_list)
        self.assertEqual(default_settings.trusted_client_ip_headers_list, ["ali-cdn-real-ip", "cf-connecting-ip"])

        req = _make_request(
            "127.0.0.1",
            {
                "Ali-CDN-Real-IP": "116.24.10.88",
                "X-Real-IP": "47.123.117.21",
                "X-Forwarded-For": "116.24.10.88, 47.123.117.21",
            },
        )
        with (
            patch("app.services.operation_logs.SessionLocal", self.SessionFactory),
            patch("app.services.operation_logs.get_settings", return_value=default_settings),
        ):
            invalidate_client_ip_settings_cache()
            self.assertEqual(resolve_client_ip(req), "116.24.10.88")
            # Untrusted direct public peer still cannot spoof Ali-CDN-Real-IP.
            spoofed = _make_request("203.0.113.99", {"Ali-CDN-Real-IP": "116.24.10.88"})
            self.assertEqual(resolve_client_ip(spoofed), "203.0.113.99")

    def test_cdn_mode_and_origin_verify_token_match_xuankenew_contract(self) -> None:
        token = "a-32-character-origin-secret-123456"
        # 1. cdn mode with official CIDR accepts Ali-CDN-Real-IP only, rejects X-Real-IP / XFF.
        cdn_req = _make_request("47.123.117.21", {"Ali-CDN-Real-IP": "198.51.100.20"})
        self.assertEqual(
            resolve_client_ip(cdn_req, client_ip_mode="cdn", trusted_cdn_proxies=["47.123.117.0/24"]),
            "198.51.100.20",
        )
        generic_only = _make_request(
            "47.123.117.21",
            {"X-Real-IP": "198.51.100.21", "X-Forwarded-For": "198.51.100.22"},
        )
        self.assertEqual(
            resolve_client_ip(generic_only, client_ip_mode="cdn", trusted_cdn_proxies=["47.123.117.0/24"]),
            "47.123.117.21",
        )
        # 2. X-CDN-Origin-Verify verifies dynamic DCDN node without CIDR list (both cdn and proxy modes).
        verified = _make_request(
            "47.123.117.21",
            {"X-CDN-Origin-Verify": token, "Ali-CDN-Real-IP": "198.51.100.24"},
        )
        self.assertEqual(
            resolve_client_ip(verified, client_ip_mode="cdn", cdn_origin_verify_token=token),
            "198.51.100.24",
        )
        # Even in proxy mode when Uvicorn --proxy-headers rewrites peer to DCDN IP 47.123.117.21:
        self.assertEqual(
            resolve_client_ip(
                verified,
                ["127.0.0.1/32"],
                client_ip_mode="proxy",
                cdn_origin_verify_token=token,
            ),
            "198.51.100.24",
        )
        # Wrong verify token must be rejected.
        wrong = _make_request(
            "47.123.117.21",
            {"X-CDN-Origin-Verify": "wrong-secret", "Ali-CDN-Real-IP": "198.51.100.25"},
        )
        self.assertEqual(
            resolve_client_ip(wrong, client_ip_mode="cdn", cdn_origin_verify_token=token),
            "47.123.117.21",
        )
        # 3. proxy mode with leftmost XFF fallback (matching xuankenew getForwardedForClientIp).
        xff_req = _make_request(
            "127.0.0.1",
            {"X-Forwarded-For": "116.24.10.88, 47.123.117.21, 172.18.0.5"},
        )
        self.assertEqual(
            resolve_client_ip(xff_req, ["127.0.0.1/32"], xff_fallback="leftmost"),
            "116.24.10.88",
        )

    def test_encrypted_origin_verify_token_in_db_and_uvicorn_proxy_headers_diagnostic(self) -> None:
        from app.core.crypto import encrypt_secret

        token = "super-secret-dcdn-origin-verify-token-9876"
        with self.SessionFactory() as db:
            db.add(
                ClientIpSettings(
                    id=1,
                    override_enabled=True,
                    client_ip_mode="proxy",
                    trusted_proxy_cidrs="127.0.0.1/32",
                    trusted_client_ip_headers="ali-cdn-real-ip,cf-connecting-ip",
                    cdn_origin_verify_token_encrypted=encrypt_secret(token),
                )
            )
            db.commit()

        with patch("app.services.operation_logs.SessionLocal", self.SessionFactory):
            invalidate_client_ip_settings_cache()
            # Public peer == last XFF without verify header triggers Uvicorn --no-proxy-headers hint.
            unverified = _make_request(
                "47.123.117.21",
                {"X-Forwarded-For": "116.24.10.88, 47.123.117.21", "Ali-CDN-Real-IP": "116.24.10.88"},
            )
            diag_warn = diagnose_client_ip(unverified)
            self.assertFalse(diag_warn["peer_trusted"])
            self.assertTrue(any("--no-proxy-headers" in tip for tip in diag_warn["suggestions"]))
            self.assertNotIn("x-cdn-origin-verify", diag_warn["headers"])

            # Matching X-CDN-Origin-Verify unlocks Ali-CDN-Real-IP without exposing token.
            verified = _make_request(
                "47.123.117.21",
                {"X-CDN-Origin-Verify": token, "Ali-CDN-Real-IP": "116.24.10.88"},
            )
            diag_ok = diagnose_client_ip(verified)
            self.assertEqual(diag_ok["resolved_ip"], "116.24.10.88")
            self.assertTrue(diag_ok["cdn_origin_verify_present"])
            self.assertTrue(diag_ok["cdn_origin_verify_matched"])
            self.assertNotIn(token, str(diag_ok))


class ConcurrencyPolicyAndRuntimeTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.db.add(AppRuntimeLock(name="agent-admission"))
        self.admin = User(username="admin", display_name="管理员", password_hash="x", role=UserRole.ADMIN)
        self.alice = User(username="alice", display_name="爱丽丝", password_hash="x", role=UserRole.USER)
        self.bob = User(username="bob", display_name="鲍勃", password_hash="x", role=UserRole.USER)
        self.vip = User(username="vip", display_name="主编", password_hash="x", role=UserRole.USER)
        self.db.add_all([self.admin, self.alice, self.bob, self.vip])
        self.db.flush()

        self.g_editors = UserGroup(name="编辑组")
        self.g_lead = UserGroup(name="值班组")
        self.db.add_all([self.g_editors, self.g_lead])
        self.db.flush()
        self.db.execute(
            user_group_members.insert(),
            [
                {"group_id": self.g_editors.id, "user_id": self.alice.id},
                {"group_id": self.g_editors.id, "user_id": self.bob.id},
                {"group_id": self.g_editors.id, "user_id": self.vip.id},
                {"group_id": self.g_lead.id, "user_id": self.vip.id},
            ],
        )
        self.doc = Document(owner_id=self.admin.id, title="测试推文", current_html="<p>hi</p>", created_by_id=self.admin.id)
        self.db.add(self.doc)
        self.db.flush()
        self.session = ChatSession(document_id=self.doc.id, title="默认对话")
        self.db.add(self.session)
        self.db.flush()
        self.provider = AIProvider(
            name="测试供应商",
            provider_type=ProviderType.OPENAI_COMPATIBLE,
            base_url="https://example.com/v1",
            image_protocol="openai_images",
            api_key_encrypted="enc",
        )
        self.db.add(self.provider)
        self.db.flush()
        self.model = AIModel(provider_id=self.provider.id, model_name="gpt-test", display_name="GPT Test")
        self.img_model = AIImageModel(provider_id=self.provider.id, model_name="img-test", display_name="IMG Test")
        self.db.add_all([self.model, self.img_model])
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def _add_run(self, run_id: str, user: User, *, status: AgentRunStatus = AgentRunStatus.RUNNING, priority: int = 50) -> None:
        msg = ChatMessage(
            document_id=self.doc.id,
            session_id=self.session.id,
            created_by_id=user.id,
            role=MessageRole.USER,
            content="hello",
        )
        self.db.add(msg)
        self.db.flush()
        self.db.add(
            AgentRun(
                id=run_id,
                document_id=self.doc.id,
                session_id=self.session.id,
                user_id=user.id,
                user_message_id=msg.id,
                client_request_id=f"req-{run_id}",
                status=status,
                priority=priority,
                model_id=self.model.id,
                origin_client_ip="116.24.10.88",
            )
        )
        self.db.commit()

    def test_precedence_user_over_max_group_over_global(self) -> None:
        update_global_concurrency_settings(
            self.db,
            ConcurrencyGlobalSettingsUpdate(
                global_max_concurrent_runs=10,
                default_user_max_concurrent_runs=2,
                default_user_starts_per_minute=10,
                global_max_concurrent_image_generations=8,
                default_user_max_concurrent_image_generations=2,
                high_priority_reserved_slots=2,
                high_priority_threshold=80,
                default_user_priority=50,
            ),
            actor_user_id=self.admin.id,
        )
        upsert_group_concurrency_rule(
            self.db,
            self.g_editors.id,
            GroupConcurrencyRuleUpsert(member_max_concurrent_runs=3, priority=60),
        )
        upsert_group_concurrency_rule(
            self.db,
            self.g_lead.id,
            GroupConcurrencyRuleUpsert(member_max_concurrent_runs=5, priority=85),
        )
        # vip belongs to both groups -> takes highest member quota (5) and highest priority (85)
        vip_policy = resolve_effective_user_policy(self.db, self.vip.id)
        self.assertEqual(vip_policy.max_concurrent_runs, 5)
        self.assertEqual(vip_policy.max_concurrent_runs_source, "group")
        self.assertEqual(vip_policy.priority, 85)
        self.assertTrue(vip_policy.is_high_priority)

        # User rule overrides group rule even if lower/higher
        upsert_user_concurrency_rule(
            self.db,
            self.vip.id,
            UserConcurrencyRuleUpsert(max_concurrent_runs=7, priority=95, note="值班主编"),
        )
        vip_override = resolve_effective_user_policy(self.db, self.vip.id)
        self.assertEqual(vip_override.max_concurrent_runs, 7)
        self.assertEqual(vip_override.max_concurrent_runs_source, "user")
        self.assertEqual(vip_override.priority, 95)
        self.assertEqual(vip_override.priority_source, "user")

    def test_high_priority_reserved_slots_and_group_cap(self) -> None:
        update_global_concurrency_settings(
            self.db,
            ConcurrencyGlobalSettingsUpdate(
                global_max_concurrent_runs=3,
                default_user_max_concurrent_runs=3,
                default_user_starts_per_minute=20,
                global_max_concurrent_image_generations=3,
                default_user_max_concurrent_image_generations=2,
                high_priority_reserved_slots=1,
                high_priority_threshold=80,
                default_user_priority=50,
            ),
            actor_user_id=self.admin.id,
        )
        upsert_user_concurrency_rule(self.db, self.vip.id, UserConcurrencyRuleUpsert(priority=90))

        self._add_run("r1", self.alice, priority=50)
        self._add_run("r2", self.bob, priority=50)
        # Normal limit = 3 - 1 = 2; normal user (admin with default priority 50) gets rejected
        with self.assertRaises(HTTPException) as ctx:
            require_agent_capacity(self.db, self.admin.id)
        self.assertEqual(ctx.exception.status_code, 429)
        self.assertIn("预留", str(ctx.exception.detail))

        # High priority user can use the reserved slot
        policy = require_agent_capacity(self.db, self.vip.id)
        self.assertTrue(policy.is_high_priority)

        # Now add a group total cap of 2 on 编辑组 -> vip is also in 编辑组 (alice+bob=2) so blocked
        upsert_group_concurrency_rule(
            self.db,
            self.g_editors.id,
            GroupConcurrencyRuleUpsert(group_max_concurrent_runs=2),
        )
        with self.assertRaises(HTTPException) as gctx:
            require_agent_capacity(self.db, self.vip.id)
        self.assertEqual(gctx.exception.status_code, 429)
        self.assertIn("编辑组", str(gctx.exception.detail))

    def test_image_generation_group_cap_and_runtime_overview(self) -> None:
        upsert_group_concurrency_rule(
            self.db,
            self.g_editors.id,
            GroupConcurrencyRuleUpsert(group_max_concurrent_image_generations=1),
        )
        self.db.add(
            ImageGeneration(
                id="img-1",
                document_id=self.doc.id,
                session_id=self.session.id,
                model_id=self.img_model.id,
                user_id=self.alice.id,
                source=ImageGenerationSource.EDITOR,
                purpose=ImageGenerationPurpose.BODY,
                operation=ImageGenerationOperation.GENERATE,
                prompt="draw a cat",
                quantity=1,
                aspect_ratio="landscape",
                quality="auto",
                status=ImageGenerationStatus.RUNNING,
            )
        )
        self.db.commit()
        with self.assertRaises(HTTPException) as ctx:
            require_image_generation_capacity(self.db, self.bob.id)
        self.assertEqual(ctx.exception.status_code, 429)

        self._add_run("low-run", self.alice, status=AgentRunStatus.RUNNING, priority=20)
        self._add_run("high-run", self.vip, status=AgentRunStatus.RUNNING, priority=95)
        self._add_run("wait-run", self.bob, status=AgentRunStatus.WAITING_FOR_INPUT, priority=50)
        overview = get_runtime_overview(self.db)
        self.assertEqual(overview.summary.executing_runs, 2)
        self.assertEqual(overview.summary.waiting_for_input_runs, 1)
        self.assertEqual(overview.summary.active_image_generations, 1)
        self.assertEqual([item.run_id for item in overview.active_agent_runs], ["high-run", "wait-run", "low-run"])


class ModelCallLogAndExportTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.SessionFactory = sessionmaker(bind=self.engine)
        self.db = self.SessionFactory()
        self.admin = User(username="admin", display_name="=EVIL()", password_hash="x", role=UserRole.ADMIN)
        self.db.add(self.admin)
        self.db.flush()
        self.provider = AIProvider(
            name="OpenAI网关",
            provider_type=ProviderType.OPENAI_RESPONSES,
            base_url="https://api.example.com/v1",
            image_protocol="openai_images",
            api_key_encrypted="enc",
        )
        self.db.add(self.provider)
        self.db.flush()
        self.chat_model = AIModel(provider_id=self.provider.id, model_name="gpt-5", display_name="GPT 5")
        self.img_model = AIImageModel(provider_id=self.provider.id, model_name="gpt-image-1", display_name="GPT Image")
        self.doc = Document(owner_id=self.admin.id, title="=SUM(A1:A2)", current_html="<p>x</p>", created_by_id=self.admin.id)
        self.db.add_all([self.chat_model, self.img_model, self.doc])
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def test_tracker_hydrates_snapshots_ttft_tps_and_workboard_excludes_image_and_test(self) -> None:
        self.assertEqual(infer_chat_endpoint("openai_responses"), "/v1/responses")
        self.assertEqual(infer_chat_endpoint("anthropic"), "/v1/messages")
        self.assertEqual(infer_chat_endpoint("gemini_native", model_name="gemini-2.5", is_stream=True), "/v1beta/models/gemini-2.5:streamGenerateContent")

        err = httpx.HTTPStatusError(
            "rate limited",
            request=httpx.Request("POST", "https://api.example.com/v1/responses"),
            response=httpx.Response(429),
        )
        self.assertEqual(extract_http_status(err), 429)

        msg = AIMessage(content="ok")
        msg.usage_metadata = {
            "input_tokens": 2000,
            "output_tokens": 500,
            "input_token_details": {"cache_read": 1500, "cache_creation": 100},
            "output_token_details": {"reasoning": 200},
        }
        usage = usage_from_message(msg)
        assert usage is not None
        self.assertEqual(usage.reasoning_tokens, 200)

        with patch("app.services.model_call_accounting.SessionLocal", self.SessionFactory):
            tracker = ModelCallTracker(
                model_id=self.chat_model.id,
                user_id=self.admin.id,
                document_id=self.doc.id,
                source=ModelCallSource.AGENT,
                source_id="run-123",
                reasoning_effort="xhigh",
                is_stream=True,
                client_ip="116.24.10.88",
            )
            tracker.set_attempt(2, turn=3)
            tracker.mark_first_token()
            tracker.complete(msg)

            # Image call with same numeric ID as chat model must NOT pollute workboard
            img_tracker = ModelCallTracker(
                model_id=self.img_model.id,
                model_kind="image",
                user_id=self.admin.id,
                document_id=self.doc.id,
                source=ModelCallSource.IMAGE_GENERATION,
                source_id="img-123",
                client_ip="127.0.0.1",
            )
            img_tracker.complete({"input_tokens": 900, "output_tokens": 100})

            # Connection test must NOT pollute workboard
            test_tracker = ModelCallTracker(
                model_id=self.chat_model.id,
                user_id=self.admin.id,
                source=ModelCallSource.CONNECTION_TEST,
                source_id="provider:1",
                client_ip="116.24.10.88",
            )
            test_tracker.fail(err)

        self.db.expire_all()
        listed = list_model_calls(
            page=1,
            page_size=20,
            status=None,
            source=None,
            model_kind=None,
            provider_id=None,
            model_id=None,
            model_name=None,
            user_id=None,
            is_stream=None,
            reasoning_effort=None,
            client_ip=None,
            document_id=None,
            started_at=None,
            ended_at=None,
            keyword=None,
            sort_by="started_at",
            sort_order="desc",
            db=self.db,
        )
        self.assertEqual(listed.total, 3)
        self.assertEqual(listed.summary.completed_calls, 2)
        self.assertEqual(listed.summary.failed_calls, 1)
        # Only 116.24.10.88 is a pending public IP (127.0.0.1 gets immediate local label)
        self.assertEqual(listed.pending_region_ip_count, 1)

        agent_row = next(item for item in listed.items if item.source == ModelCallSource.AGENT)
        self.assertEqual(agent_row.provider_name, "OpenAI网关")
        self.assertEqual(agent_row.endpoint, "/v1/responses")
        self.assertEqual(agent_row.reasoning_effort, "xhigh")
        self.assertEqual(agent_row.attempt, 2)
        self.assertEqual(agent_row.turn, 3)
        self.assertEqual(agent_row.reasoning_tokens, 200)
        self.assertIsNotNone(agent_row.first_token_ms)
        self.assertIsNotNone(agent_row.duration_ms)

        failed_row = next(item for item in listed.items if item.source == ModelCallSource.CONNECTION_TEST)
        self.assertEqual(failed_row.http_status, 429)
        self.assertEqual(failed_row.status, ModelCallStatus.FAILED)

        img_row = next(item for item in listed.items if item.source == ModelCallSource.IMAGE_GENERATION)
        self.assertEqual(img_row.ip_region, "本机回环")
        self.assertEqual(img_row.endpoint, "/v1/images/generations")

        # Workboard should count only the single chat agent call
        wb = get_workboard(period="30d", current_user=self.admin, db=self.db)
        self.assertEqual(wb.overview.model_call_count, 1)
        self.assertEqual(wb.overview.input_tokens, 2000)

        # CSV export includes UTF-8 BOM and escapes formula injection
        resp = export_model_calls_csv(
            status=None,
            source=None,
            model_kind=None,
            provider_id=None,
            model_id=None,
            model_name=None,
            user_id=None,
            is_stream=None,
            reasoning_effort=None,
            client_ip=None,
            document_id=None,
            started_at=None,
            ended_at=None,
            keyword=None,
            sort_by="started_at",
            sort_order="desc",
            db=self.db,
        )

        async def _read_stream() -> bytes:
            chunks = []
            async for chunk in resp.body_iterator:
                chunks.append(chunk if isinstance(chunk, bytes) else chunk.encode("utf-8"))
            return b"".join(chunks)

        csv_bytes = asyncio.run(_read_stream())
        self.assertTrue(csv_bytes.startswith(b"\xef\xbb\xbf"))
        csv_text = csv_bytes.decode("utf-8-sig")
        self.assertIn("开始时间（UTC+8）", csv_text)
        self.assertIn("+08:00", csv_text)
        self.assertTrue(all(item.started_at.utcoffset() == timedelta(0) for item in listed.items))
        self.assertIn("'=EVIL()", csv_text)
        self.assertIn("'=SUM(A1:A2)", csv_text)

    def test_recover_stale_model_call_records_reconciles_orphans_without_killing_live_runs(self) -> None:
        from app.models.image_generation import ImageGenerationSource
        from app.services.model_call_accounting import recover_stale_model_call_records

        now = datetime.now(timezone.utc)
        doc = Document(title="测试文档", owner_id=self.admin.id, current_html="<p>hi</p>")
        self.db.add(doc)
        self.db.flush()
        session = ChatSession(document_id=doc.id, title="会话")
        self.db.add(session)
        self.db.flush()
        msg = ChatMessage(
            document_id=doc.id,
            session_id=session.id,
            created_by_id=self.admin.id,
            role=MessageRole.USER,
            content="hi",
        )
        self.db.add(msg)
        self.db.flush()

        done_run = AgentRun(
            id="run-done-1",
            document_id=doc.id,
            session_id=session.id,
            user_id=self.admin.id,
            user_message_id=msg.id,
            client_request_id="c-done-1",
            model_id=self.chat_model.id,
            status=AgentRunStatus.COMPLETED,
            finished_at=now - timedelta(minutes=2),
        )
        live_run = AgentRun(
            id="run-live-1",
            document_id=doc.id,
            session_id=session.id,
            user_id=self.admin.id,
            user_message_id=msg.id,
            client_request_id="c-live-1",
            model_id=self.chat_model.id,
            status=AgentRunStatus.RUNNING,
            owner_id="worker-active",
            lease_expires_at=now + timedelta(minutes=2),
        )
        done_img = ImageGeneration(
            id="img-done-1",
            document_id=doc.id,
            user_id=self.admin.id,
            model_id=self.img_model.id,
            source=ImageGenerationSource.EDITOR,
            purpose=ImageGenerationPurpose.BODY,
            operation=ImageGenerationOperation.GENERATE,
            prompt="sunset",
            status=ImageGenerationStatus.SUCCEEDED,
            finished_at=now - timedelta(minutes=1),
        )
        self.db.add_all([done_run, live_run, done_img])
        self.db.flush()

        c_done_no_usage = ModelCallRecord(
            model_id=self.chat_model.id,
            user_id=self.admin.id,
            source=ModelCallSource.AGENT,
            source_id=done_run.id,
            status=ModelCallStatus.RUNNING,
            started_at=now - timedelta(minutes=5),
        )
        c_done_with_usage = ModelCallRecord(
            model_id=self.chat_model.id,
            user_id=self.admin.id,
            source=ModelCallSource.AGENT,
            source_id=done_run.id,
            status=ModelCallStatus.RUNNING,
            usage_reported=True,
            input_tokens=1200,
            output_tokens=200,
            started_at=now - timedelta(minutes=4),
        )
        c_missing_run = ModelCallRecord(
            model_id=self.chat_model.id,
            user_id=self.admin.id,
            source=ModelCallSource.AGENT,
            source_id="run-deleted-999",
            status=ModelCallStatus.RUNNING,
            started_at=now - timedelta(minutes=10),
        )
        c_live_superseded = ModelCallRecord(
            model_id=self.chat_model.id,
            user_id=self.admin.id,
            source=ModelCallSource.AGENT,
            source_id=live_run.id,
            status=ModelCallStatus.RUNNING,
            started_at=now - timedelta(seconds=30),
        )
        c_live_current = ModelCallRecord(
            model_id=self.chat_model.id,
            user_id=self.admin.id,
            source=ModelCallSource.AGENT,
            source_id=live_run.id,
            status=ModelCallStatus.RUNNING,
            started_at=now - timedelta(seconds=5),
        )
        c_img_orphan = ModelCallRecord(
            model_id=self.img_model.id,
            model_kind="image",
            user_id=self.admin.id,
            source=ModelCallSource.IMAGE_GENERATION,
            source_id=done_img.id,
            status=ModelCallStatus.RUNNING,
            started_at=now - timedelta(minutes=3),
        )
        c_conn_stale = ModelCallRecord(
            model_id=self.chat_model.id,
            user_id=self.admin.id,
            source=ModelCallSource.CONNECTION_TEST,
            source_id="provider:1",
            status=ModelCallStatus.RUNNING,
            started_at=now - timedelta(minutes=5),
        )
        self.db.add_all([
            c_done_no_usage,
            c_done_with_usage,
            c_missing_run,
            c_live_superseded,
            c_live_current,
            c_img_orphan,
            c_conn_stale,
        ])
        self.db.commit()

        result = recover_stale_model_call_records(self.db, startup=True)
        self.assertEqual(result.completed_count, 1)
        self.assertEqual(result.abandoned_count, 5)
        self.assertEqual(result.recovered_count, 6)
        self.assertEqual(result.remaining_running_count, 1)

        self.db.expire_all()
        self.assertEqual(self.db.get(ModelCallRecord, c_done_no_usage.id).status, ModelCallStatus.ABANDONED)
        self.assertEqual(self.db.get(ModelCallRecord, c_done_with_usage.id).status, ModelCallStatus.COMPLETED)
        self.assertEqual(self.db.get(ModelCallRecord, c_missing_run.id).status, ModelCallStatus.ABANDONED)
        self.assertEqual(self.db.get(ModelCallRecord, c_live_superseded.id).status, ModelCallStatus.ABANDONED)
        self.assertEqual(self.db.get(ModelCallRecord, c_live_current.id).status, ModelCallStatus.RUNNING)
        self.assertEqual(self.db.get(ModelCallRecord, c_img_orphan.id).status, ModelCallStatus.ABANDONED)
        self.assertEqual(self.db.get(ModelCallRecord, c_conn_stale.id).status, ModelCallStatus.ABANDONED)


if __name__ == "__main__":
    unittest.main()
