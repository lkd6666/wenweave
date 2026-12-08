"""Regression tests for Anthropic (incl. cross-turn caching) and Gemini native protocol fixes."""
from __future__ import annotations

import asyncio
import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import anthropic.types as atypes
import httpx
from langchain_core.messages import AIMessage, AIMessageChunk, HumanMessage, SystemMessage, ToolMessage

from app.models.ai_model import AIModel
from app.models.ai_provider import AIProvider, ProviderType
from app.services import chat_agent as agent
from app.services.agent_context import ContextRecord
from app.services.ai_client.gemini_native import (
    DEFAULT_GEMINI_BASE_URL,
    GeminiNativeClient,
    messages_to_gemini,
    normalize_gemini_base_url,
    normalize_gemini_generation_config,
    normalize_gemini_thinking_config_map,
)
from app.services.anthropic_compatible_chat_model import AnthropicCompatibleChatModel
from app.services.gemini_native_chat_model import GeminiNativeChatModel, _usage_metadata
from app.services.model_call_accounting import usage_from_message
from app.services.model_presets import GEMINI_DISCOVERY


class _FakeAsyncAnthropicStream:
    def __init__(self, events):
        self._events = list(events)

    def __aiter__(self):
        self._iter = iter(self._events)
        return self

    async def __anext__(self):
        try:
            return next(self._iter)
        except StopIteration as exc:
            raise StopAsyncIteration from exc


class _FakeHttpxStreamResponse:
    def __init__(self, lines: list[str], status_code: int = 200, body: bytes = b""):
        self._lines = lines
        self.status_code = status_code
        self._body = body
        self.aread_called = False
        self.request = httpx.Request("POST", "https://example.test/v1beta/models/gemini-4-neon:streamGenerateContent")

    @property
    def is_error(self) -> bool:
        return self.status_code >= 400

    async def aread(self) -> bytes:
        self.aread_called = True
        return self._body

    def raise_for_status(self) -> None:
        if self.is_error:
            response = httpx.Response(self.status_code, content=self._body, request=self.request)
            raise httpx.HTTPStatusError(f"HTTP {self.status_code}", request=self.request, response=response)

    async def aiter_lines(self):
        for line in self._lines:
            yield line

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False


class _FakeHttpxAsyncClient:
    def __init__(self, response: _FakeHttpxStreamResponse, recorded_urls: list[str] | None = None):
        self._response = response
        self._recorded_urls = recorded_urls

    def stream(self, method: str, url: str, **kwargs):
        if self._recorded_urls is not None:
            self._recorded_urls.append(url)
        return self._response

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False


class AnthropicProtocolCompatibilityTests(unittest.TestCase):
    def test_auth_style_switches_between_api_key_and_bearer(self) -> None:
        api_key_model = AnthropicCompatibleChatModel(
            model="claude-sonnet-5",
            api_key="test-secret-token",
            auth_style="x-api-key",
        )
        self.assertEqual(api_key_model._client_params.get("api_key"), "test-secret-token")
        self.assertIsNone(api_key_model._client_params.get("auth_token"))

        bearer_model = AnthropicCompatibleChatModel(
            model="qwen3-coder-plus",
            api_key="test-secret-token",
            base_url="https://dashscope.aliyuncs.com/apps/anthropic",
            auth_style="bearer",
        )
        self.assertEqual(bearer_model._client_params.get("auth_token"), "test-secret-token")
        self.assertIsNone(bearer_model._client_params.get("api_key"))

    def test_astream_backfills_start_usage_handles_interleaved_tool_blocks_and_dict_context_mgmt(self) -> None:
        events = [
            atypes.RawMessageStartEvent(
                type="message_start",
                message=atypes.Message(
                    id="msg_1",
                    type="message",
                    role="assistant",
                    model="claude-sonnet-5",
                    content=[],
                    stop_reason=None,
                    stop_sequence=None,
                    usage=atypes.Usage(
                        input_tokens=120,
                        output_tokens=1,
                        cache_read_input_tokens=800,
                        cache_creation_input_tokens=200,
                    ),
                ),
            ),
            atypes.RawContentBlockStartEvent(
                type="content_block_start",
                index=0,
                content_block=atypes.ToolUseBlock(
                    id="toolu_1",
                    type="tool_use",
                    name="write_file",
                    input={},
                ),
            ),
            # Interleaved redacted_thinking block overwrites LangChain's single block_start_event.
            atypes.RawContentBlockStartEvent(
                type="content_block_start",
                index=1,
                content_block=atypes.RedactedThinkingBlock(type="redacted_thinking", data="opaque-blob"),
            ),
            atypes.RawContentBlockDeltaEvent(
                type="content_block_delta",
                index=0,
                delta=atypes.InputJSONDelta(type="input_json_delta", partial_json='{"path":"/article.html",'),
            ),
            atypes.RawContentBlockDeltaEvent(
                type="content_block_delta",
                index=0,
                delta=atypes.InputJSONDelta(type="input_json_delta", partial_json='"content":"<p>ok</p>"}'),
            ),
            atypes.RawMessageDeltaEvent.model_construct(
                type="message_delta",
                delta=atypes.raw_message_delta_event.Delta(stop_reason="tool_use", stop_sequence=None),
                usage=atypes.MessageDeltaUsage(
                    output_tokens=45,
                    input_tokens=0,
                    cache_read_input_tokens=0,
                    cache_creation_input_tokens=None,
                ),
                context_management={"applied_edits": [{"type": "clear_tool_uses_20250919"}]},
            ),
        ]

        model = AnthropicCompatibleChatModel(model="claude-sonnet-5", api_key="test-key")

        async def _collect():
            chunks: list[AIMessageChunk] = []
            bound_tools = [{"name": "write_file", "description": "write", "input_schema": {"type": "object", "properties": {}}}]
            with patch.object(model, "_acreate", return_value=_FakeAsyncAnthropicStream(events)):
                async for gen_chunk in model._astream([HumanMessage(content="update article")], tools=bound_tools):
                    chunks.append(gen_chunk.message)
            return chunks

        chunks = asyncio.run(_collect())
        tool_args_fragments = [
            tc["args"]
            for chunk in chunks
            for tc in (chunk.tool_call_chunks or [])
            if tc.get("args")
        ]
        self.assertEqual("".join(tool_args_fragments), '{"path":"/article.html","content":"<p>ok</p>"}')

        merged = chunks[0]
        for chunk in chunks[1:]:
            merged = merged + chunk
        parsed_usage = usage_from_message(merged)
        self.assertIsNotNone(parsed_usage)
        assert parsed_usage is not None
        # 120 uncached + 800 cache_read + 200 cache_creation = 1120 (must NOT double count).
        self.assertEqual(parsed_usage.input_tokens, 1120)
        self.assertEqual(parsed_usage.output_tokens, 45)
        self.assertEqual(parsed_usage.cache_read_tokens, 800)
        self.assertEqual(parsed_usage.cache_write_tokens, 200)
        self.assertEqual(merged.response_metadata.get("stop_reason"), "tool_use")
        self.assertEqual(
            merged.response_metadata.get("context_management"),
            {"applied_edits": [{"type": "clear_tool_uses_20250919"}]},
        )

    def test_message_content_filters_thinking_blocks_and_progress_detects_signatures(self) -> None:
        content = [
            {"type": "thinking", "thinking": "secret", "text": "leaked-thought", "signature": "sig-1"},
            {"type": "redacted_thinking", "data": "enc-data", "text": "leaked-redacted"},
            {"type": "signature_delta", "signature": "sig-2", "text": "leaked-sig"},
            {"type": "text", "text": "visible reply"},
        ]
        self.assertEqual(agent._message_content(content), "visible reply")

        self.assertTrue(
            agent._model_chunk_has_text_progress(
                AIMessageChunk(content=[{"type": "signature_delta", "signature": "abc"}])
            )
        )
        self.assertTrue(
            agent._model_chunk_has_text_progress(
                AIMessageChunk(content=[{"type": "redacted_thinking", "data": "xyz"}])
            )
        )
        self.assertFalse(
            agent._model_chunk_has_text_progress(
                AIMessageChunk(content=[{"type": "thinking", "thinking": "", "signature": ""}])
            )
        )

        fallback_chunk = AIMessageChunk(
            content=[{"type": "input_json_delta", "index": 2, "partial_json": '{"a":1}'}]
        )
        recovered = agent._extract_chunk_tool_call_chunks(fallback_chunk)
        self.assertEqual(len(recovered), 1)
        self.assertEqual(recovered[0]["index"], 2)
        self.assertEqual(recovered[0]["args"], '{"a":1}')

    def test_build_chat_model_clamps_anthropic_budget_sets_auth_style_and_metadata(self) -> None:
        dashscope_provider = AIProvider(
            id=7,
            provider_type=ProviderType.ANTHROPIC,
            base_url="https://coding.dashscope.aliyuncs.com/apps/anthropic",
            api_key_encrypted="enc",
        )
        original_thinking_cfg = {"enabled": {"type": "enabled", "budget_tokens": 4096}}
        cases = [
            (4096, 4096, 3072, 4096),
            (1500, 2048, 1024, 2048),
            (512, 2048, 2048, 3072),
            (8192, 512, 1024, 8192),
        ]
        for max_out, raw_budget, expected_budget, expected_max in cases:
            with self.subTest(max_out=max_out, raw_budget=raw_budget):
                cfg = {"enabled": {"thinking": {"type": "enabled", "budget_tokens": raw_budget}}}
                model = AIModel(
                    id=12,
                    provider_id=7,
                    model_name="claude-sonnet-5",
                    display_name="Claude",
                    max_output_tokens=max_out,
                    prompt_cache_enabled=True,
                    thinking_config=cfg,
                )
                sticky_id = agent.build_anthropic_metadata_user_id(dashscope_provider, model, 99, 321)
                self.assertIsNotNone(sticky_id)
                self.assertIsNone(agent.build_agent_prompt_cache_key(dashscope_provider, model, 99))
                with patch.object(agent, "decrypt_secret", return_value="test-key"):
                    chat_model, _ = agent.build_chat_model(
                        dashscope_provider,
                        model,
                        "enabled",
                        anthropic_user_id=sticky_id,
                    )
                self.assertIsInstance(chat_model, AnthropicCompatibleChatModel)
                self.assertEqual(chat_model.auth_style, "bearer")
                self.assertEqual(chat_model.thinking["budget_tokens"], expected_budget)
                self.assertEqual(chat_model.max_tokens, expected_max)
                self.assertGreater(chat_model.max_tokens, chat_model.thinking["budget_tokens"])
                self.assertEqual(chat_model.request_user_id, sticky_id)
                wire_payload = chat_model._get_request_payload([HumanMessage(content="ping")])
                self.assertEqual(wire_payload.get("metadata"), {"user_id": sticky_id})
                # Original persisted dict must not be mutated.
                self.assertEqual(cfg["enabled"]["thinking"]["budget_tokens"], raw_budget)
        self.assertEqual(original_thinking_cfg["enabled"]["budget_tokens"], 4096)

    def test_empty_stream_with_terminal_stop_reason_raises_actionable_error_without_retrying(self) -> None:
        attempts = 0

        class _MaxTokensModel:
            async def astream(self, outgoing):
                nonlocal attempts
                attempts += 1
                yield AIMessageChunk(content="", response_metadata={"stop_reason": "max_tokens"})

        async def _consume():
            async for _ in agent._stream_model_turn_with_retry(
                _MaxTokensModel(),
                [HumanMessage(content="hi")],
                turn=1,
                writer=lambda evt: None,
            ):
                pass

        with self.assertRaises(RuntimeError) as ctx:
            asyncio.run(_consume())
        self.assertIn("max_tokens", str(ctx.exception))
        self.assertEqual(attempts, 1)

    def test_cross_turn_cache_projection_tool_groups_and_thinking_signature_replay(self) -> None:
        native = AnthropicCompatibleChatModel(model="claude-sonnet-5", api_key="unused")
        system = agent.build_system_message(native, "title", "<p>hi</p>", static_only=True, tool_protocol="v2")
        history = [
            system,
            HumanMessage(content="第一轮任务"),
            AIMessage(
                content=[
                    {"type": "thinking", "thinking": "checked layout", "signature": "sig-valid"},
                    {"type": "thinking", "thinking": "unsigned-drop", "signature": ""},
                    {"type": "redacted_thinking", "data": "enc-payload"},
                    {"type": "text", "text": "已加载图片工具。"},
                ],
                tool_calls=[{"id": "c1", "name": "enable_tool_groups", "args": {"groups": ["themes"]}}],
                response_metadata={"model_provider": "anthropic"},
            ),
            ToolMessage(content='{"enabled":["themes"]}', name="enable_tool_groups", tool_call_id="c1"),
            AIMessage(
                content="",
                tool_calls=[{"id": "c2", "name": "search_article_images", "args": {"query": "campus"}}],
                additional_kwargs={"gemini_thought_signatures": {"c2": "gem-sig-2"}},
            ),
            ToolMessage(content='{"items":[]}', name="search_article_images", tool_call_id="c2"),
            AIMessage(content="第一轮已完成。"),
            HumanMessage(content="第二轮微调标题"),
            HumanMessage(content="latest state", additional_kwargs={agent.RUNTIME_CONTEXT_MARKER: True}),
        ]

        # 1. Dual history cache breakpoints on new HumanMessage turn (4 total <= Anthropic max 4).
        original = [m.model_dump() for m in history]
        projected = agent._anthropic_history_cache_projection(history)
        payload = native._get_request_payload(
            projected,
            tools=agent._anthropic_tools_with_cache_breakpoint(
                [{"name": "read_file", "description": "read", "input_schema": {"type": "object", "properties": {}}}]
            ),
        )
        self.assertEqual(json.dumps(payload).count('"cache_control"'), 4)
        self.assertIn("cache_control", projected[6].content[0])  # Previous assistant reply anchor
        self.assertIn("cache_control", projected[7].content[0])  # New user prompt boundary
        self.assertEqual([m.model_dump() for m in history], original)

        # 2. Recover lazily enabled tool groups in canonical order.
        self.assertEqual(
            agent.infer_loaded_tool_groups_from_history(history, existing=["history"]),
            ["images", "history", "themes"],
        )

        # 3. Context event serialization & provider-scoped restoration.
        events = agent.serialise_context_events(history[1:-1])
        first_ai_event = events[0]
        self.assertEqual(len(first_ai_event["payload"]["anthropic_thinking_blocks"]), 2)
        self.assertEqual(first_ai_event["payload"]["anthropic_thinking_blocks"][0]["signature"], "sig-valid")
        self.assertEqual(first_ai_event["payload"]["anthropic_thinking_blocks"][1]["type"], "redacted_thinking")

        replayed_anthropic = ContextRecord(1, 1, "assistant", first_ai_event["payload"]).to_message(
            "rev-2", 512, preserve_tool_history=True, provider_type="anthropic"
        )
        self.assertIsInstance(replayed_anthropic.content, list)
        wire = native._get_request_payload([HumanMessage(content="go"), replayed_anthropic, history[3]])
        wire_types = [block.get("type") for block in wire["messages"][1]["content"]]
        self.assertEqual(wire_types[:2], ["thinking", "redacted_thinking"])

        replayed_openai = ContextRecord(1, 1, "assistant", first_ai_event["payload"]).to_message(
            "rev-2", 512, preserve_tool_history=True, provider_type="openai_compatible"
        )
        self.assertIsInstance(replayed_openai.content, str)

        second_ai_event = events[2]
        self.assertEqual(second_ai_event["payload"]["gemini_thought_signatures"], {"c2": "gem-sig-2"})
        replayed_gemini = ContextRecord(2, 1, "assistant", second_ai_event["payload"]).to_message(
            "rev-2", 512, preserve_tool_history=False, provider_type="gemini_native"
        )
        self.assertEqual(replayed_gemini.additional_kwargs.get("gemini_thought_signatures"), {"c2": "gem-sig-2"})
        replayed_non_gemini = ContextRecord(2, 1, "assistant", second_ai_event["payload"]).to_message(
            "rev-2", 512, preserve_tool_history=True, provider_type="anthropic"
        )
        self.assertNotIn("gemini_thought_signatures", replayed_non_gemini.additional_kwargs)

        # 4. Resume messages keep gemini_thought_signatures.
        resumed = agent.restore_resume_messages(agent.serialise_resume_messages([history[4], history[5]]))
        self.assertEqual(resumed[0].additional_kwargs.get("gemini_thought_signatures"), {"c2": "gem-sig-2"})


class GeminiNativeProtocolCompatibilityTests(unittest.TestCase):
    def test_normalize_gemini_base_url_and_discovery_preset(self) -> None:
        self.assertEqual(normalize_gemini_base_url(""), DEFAULT_GEMINI_BASE_URL)
        self.assertEqual(normalize_gemini_base_url("https://gateway.example.com"), "https://gateway.example.com/v1beta")
        self.assertEqual(normalize_gemini_base_url("https://gateway.example.com/"), "https://gateway.example.com/v1beta")
        self.assertEqual(normalize_gemini_base_url("https://proxy.example/gemini"), "https://proxy.example/gemini/v1beta")
        self.assertEqual(normalize_gemini_base_url("https://gateway.example.com/v1beta"), "https://gateway.example.com/v1beta")
        self.assertEqual(normalize_gemini_base_url("https://gateway.example.com/v1alpha/"), "https://gateway.example.com/v1alpha")
        self.assertEqual(normalize_gemini_base_url("https://gateway.example.com/v1"), "https://gateway.example.com/v1")

        client = GeminiNativeClient("https://gateway.example.com", "key")
        self.assertEqual(
            client._url("gemini-4-neon", "generateContent"),
            "https://gateway.example.com/v1beta/models/gemini-4-neon:generateContent",
        )
        self.assertNotIn("url", GEMINI_DISCOVERY)
        self.assertEqual(GEMINI_DISCOVERY["path"], "/models")

    def test_messages_to_gemini_wraps_non_dict_tool_results_and_merges_parallel_tools(self) -> None:
        _, contents = messages_to_gemini(
            [
                {
                    "role": "assistant",
                    "content": "",
                    "tool_calls": [
                        {"id": "c1", "function": {"name": "list_files", "arguments": "{}"}},
                        {"id": "c2", "function": {"name": "count_items", "arguments": "{}"}},
                    ],
                    "gemini_thought_signatures": {"__idx_0": "sig-0", "c2": "sig-2"},
                },
                {"role": "tool", "name": "list_files", "tool_call_id": "c1", "content": '["/article.html"]'},
                {"role": "tool", "name": "count_items", "tool_call_id": "c2", "content": "42"},
            ]
        )
        self.assertEqual(len(contents), 2)
        self.assertEqual(contents[0]["parts"][0]["thoughtSignature"], "sig-0")
        self.assertEqual(contents[0]["parts"][1]["thoughtSignature"], "sig-2")
        self.assertEqual(contents[1]["role"], "user")
        self.assertEqual(len(contents[1]["parts"]), 2)
        self.assertEqual(contents[1]["parts"][0]["functionResponse"]["response"], {"result": ["/article.html"]})
        self.assertEqual(contents[1]["parts"][1]["functionResponse"]["response"], {"result": 42})

    def test_usage_metadata_parses_cached_tokens_and_missing_candidates_count(self) -> None:
        parsed = _usage_metadata(
            {
                "promptTokenCount": 9754,
                "cachedContentTokenCount": 7689,
                "candidatesTokenCount": 19,
                "thoughtsTokenCount": 120,
                "totalTokenCount": 9893,
            }
        )
        self.assertEqual(
            parsed,
            {
                "input_tokens": 9754,
                "output_tokens": 19,
                "total_tokens": 9893,
                "input_token_details": {"cache_read": 7689},
                "output_token_details": {"reasoning": 120},
            },
        )
        thoughts_only = _usage_metadata({"promptTokenCount": 500, "thoughtsTokenCount": 8})
        self.assertEqual(thoughts_only["output_tokens"], 0)
        self.assertEqual(thoughts_only["total_tokens"], 508)
        self.assertIsNone(_usage_metadata({"promptTokenCount": True}))

    def test_astream_emits_cumulative_usage_only_once_and_preserves_empty_trailing_frame(self) -> None:
        sse_lines: list[str] = []
        for idx in range(1, 12):
            frame = {
                "candidates": [{"content": {"parts": [{"text": f"tok{idx} "}]}}],
                "usageMetadata": {
                    "promptTokenCount": 9754,
                    "cachedContentTokenCount": 7689,
                    "candidatesTokenCount": idx,
                    "thoughtsTokenCount": 12,
                    "totalTokenCount": 9754 + idx + 12,
                },
            }
            sse_lines.append(f"data: {json.dumps(frame)}")
        # Final trailing frame has empty text part, updated candidatesTokenCount, and finishReason.
        sse_lines.append(
            "data: "
            + json.dumps(
                {
                    "candidates": [{"content": {"parts": [{"text": ""}]}, "finishReason": "STOP"}],
                    "usageMetadata": {
                        "promptTokenCount": 9754,
                        "cachedContentTokenCount": 7689,
                        "candidatesTokenCount": 19,
                        "thoughtsTokenCount": 12,
                        "totalTokenCount": 9785,
                    },
                }
            )
        )
        recorded_urls: list[str] = []
        fake_response = _FakeHttpxStreamResponse(sse_lines)
        model = GeminiNativeChatModel(model="gemini-4-neon", api_key="key", base_url="https://gateway.example.com")

        async def _collect():
            chunks: list[AIMessageChunk] = []
            with patch(
                "app.services.gemini_native_chat_model.httpx.AsyncClient",
                return_value=_FakeHttpxAsyncClient(fake_response, recorded_urls),
            ):
                async for gen in model._astream([HumanMessage(content="hello")]):
                    chunks.append(gen.message)
            return chunks

        chunks = asyncio.run(_collect())
        self.assertEqual(
            recorded_urls,
            ["https://gateway.example.com/v1beta/models/gemini-4-neon:streamGenerateContent?alt=sse"],
        )
        # Intermediate chunks must not carry cumulative usage_metadata.
        self.assertTrue(all(chunk.usage_metadata is None for chunk in chunks[:-1]))
        self.assertEqual(chunks[-1].chunk_position, "last")
        merged = chunks[0]
        for chunk in chunks[1:]:
            merged = merged + chunk
        parsed = usage_from_message(merged)
        self.assertIsNotNone(parsed)
        assert parsed is not None
        self.assertEqual(parsed.input_tokens, 9754)
        self.assertEqual(parsed.output_tokens, 19)
        self.assertEqual(parsed.cache_read_tokens, 7689)
        self.assertEqual(parsed.reasoning_tokens, 12)
        self.assertEqual(merged.response_metadata.get("finish_reason"), "STOP")

    def test_astream_reads_error_body_before_raising(self) -> None:
        fake_response = _FakeHttpxStreamResponse([], status_code=400, body=b'{"error":"bad param"}')
        model = GeminiNativeChatModel(model="gemini-4-neon", api_key="key", base_url="https://gateway.example.com")

        async def _consume():
            with patch(
                "app.services.gemini_native_chat_model.httpx.AsyncClient",
                return_value=_FakeHttpxAsyncClient(fake_response),
            ):
                async for _ in model._astream([HumanMessage(content="hello")]):
                    pass

        with self.assertRaises(httpx.HTTPStatusError) as ctx:
            asyncio.run(_consume())
        self.assertTrue(fake_response.aread_called)
        self.assertIn("bad param", ctx.exception.response.text)

    def test_generation_config_normalizes_flat_and_legacy_reasoning_effort(self) -> None:
        self.assertEqual(
            normalize_gemini_generation_config({"thinkingBudget": 1024, "includeThoughts": True}, model_name="gemini-2.5-flash"),
            {"thinkingConfig": {"includeThoughts": True, "thinkingBudget": 1024}},
        )
        self.assertEqual(
            normalize_gemini_generation_config({"reasoning_effort": "xhigh"}, model_name="gemini-4-neon"),
            {"thinkingConfig": {"includeThoughts": True, "thinkingLevel": "xhigh"}},
        )
        self.assertEqual(
            normalize_gemini_generation_config({"reasoning_effort": "max"}, model_name="gemini-3-flash-preview"),
            {"thinkingConfig": {"includeThoughts": True, "thinkingLevel": "high"}},
        )
        self.assertEqual(
            normalize_gemini_generation_config({"reasoning_effort": "medium"}, model_name="gemini-2.5-pro"),
            {"thinkingConfig": {"includeThoughts": True, "thinkingBudget": 4096}},
        )
        mapped = normalize_gemini_thinking_config_map(
            {
                "enabled": {"thinkingLevel": "high"},
                "disabled": {"reasoning_effort": "none"},
                "efforts": {"max": {"reasoning_effort": "max"}},
            },
            model_name="gemini-4-neon",
        )
        self.assertEqual(mapped["enabled"], {"thinkingConfig": {"thinkingLevel": "high"}})
        self.assertEqual(mapped["disabled"], {"thinkingConfig": {"includeThoughts": False, "thinkingLevel": "low"}})
        self.assertEqual(mapped["efforts"]["max"], {"thinkingConfig": {"includeThoughts": True, "thinkingLevel": "max"}})


if __name__ == "__main__":
    unittest.main()
