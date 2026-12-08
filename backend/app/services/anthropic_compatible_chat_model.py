"""Anthropic Messages API compatibility wrapper for LangChain's ChatAnthropic.

Handles three real-world protocol / gateway edge cases without changing the
standard Messages API wire format:
1. Beta ``context_management`` returned as a plain ``dict`` on ``message_delta``.
2. Gateways (and classic Anthropic SSE streams) that send ``input_tokens`` and
   prompt-cache counters only in ``message_start.message.usage`` while leaving
   them omitted/zero in ``message_delta.usage``.
3. Interleaved/concurrent content blocks where LangChain's single tracked
   ``block_start_event`` no longer points at the matching ``tool_use`` block
   when an ``input_json_delta`` arrives.
4. Bearer-token authentication (``auth_style="bearer"``) required by domestic
   Claude-Code-compatible gateways (e.g. DashScope / Zhipu / Kimi).
"""
from __future__ import annotations

from functools import cached_property
from typing import Any, AsyncIterator

import anthropic
from langchain_anthropic import ChatAnthropic
from langchain_anthropic.chat_models import (
    _compact_in_params,
    _documents_in_params,
    _handle_anthropic_bad_request,
    _thinking_in_params,
    _tools_in_params,
)
from langchain_core.callbacks import AsyncCallbackManagerForLLMRun
from langchain_core.messages import BaseMessage
from langchain_core.outputs import ChatGenerationChunk
from pydantic import RootModel


def _positive_int(value: Any) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) and value > 0 else None


def _non_negative_int(value: Any) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else None


def _merge_anthropic_stream_usage(delta_usage: Any, start_usage: Any) -> Any:
    """Backfill input / prompt-cache counters from ``message_start`` when absent in ``message_delta``."""
    if delta_usage is None or start_usage is None or not hasattr(delta_usage, "model_copy"):
        return delta_usage

    updates: dict[str, Any] = {}
    for field in ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"):
        delta_val = _non_negative_int(getattr(delta_usage, field, None))
        start_val = _positive_int(getattr(start_usage, field, None))
        if (delta_val is None or delta_val == 0) and start_val is not None:
            updates[field] = start_val

    delta_cc = getattr(delta_usage, "cache_creation", None)
    start_cc = getattr(start_usage, "cache_creation", None)
    if delta_cc is None and start_cc is not None:
        updates["cache_creation"] = start_cc

    if not updates:
        return delta_usage
    try:
        return delta_usage.model_copy(update=updates)
    except Exception:
        return delta_usage


class AnthropicCompatibleChatModel(ChatAnthropic):
    auth_style: str = "x-api-key"
    request_user_id: str | None = None

    def _get_request_payload(
        self,
        input_: Any,
        *,
        stop: list[str] | None = None,
        **kwargs: Any,
    ) -> dict[str, Any]:
        payload = super()._get_request_payload(input_, stop=stop, **kwargs)
        if self.request_user_id:
            existing = payload.get("metadata")
            meta = dict(existing) if isinstance(existing, dict) else {}
            meta.setdefault("user_id", self.request_user_id)
            payload["metadata"] = meta
        return payload

    @cached_property
    def _client_params(self) -> dict[str, Any]:
        params = dict(super()._client_params)
        if self.auth_style == "bearer":
            token = params.pop("api_key", None)
            if token:
                params["auth_token"] = token
                params["api_key"] = None
        return params

    def _make_message_chunk_from_anthropic_event(
        self,
        event: Any,
        *,
        stream_usage: bool = True,
        coerce_content_to_string: bool,
        block_start_event: Any = None,
        start_usage: Any = None,
        tool_start_events: dict[int, Any] | None = None,
    ):
        event_type = getattr(event, "type", None)
        event_index = getattr(event, "index", None)

        if (
            event_type == "content_block_start"
            and tool_start_events is not None
            and isinstance(event_index, int)
            and getattr(getattr(event, "content_block", None), "type", None) == "tool_use"
        ):
            tool_start_events[event_index] = event

        effective_block_start = block_start_event
        if (
            event_type == "content_block_delta"
            and getattr(getattr(event, "delta", None), "type", None) == "input_json_delta"
            and tool_start_events is not None
            and isinstance(event_index, int)
        ):
            matched_start = tool_start_events.get(event_index)
            if matched_start is not None:
                effective_block_start = matched_start

        if event_type == "message_delta":
            updates: dict[str, Any] = {}
            context_management = getattr(event, "context_management", None)
            if isinstance(context_management, dict):
                # Standard SDK events retain this beta field as a dict, while
                # LangChain expects an object exposing model_dump().
                updates["context_management"] = RootModel[dict[str, Any]](context_management)
            if stream_usage and start_usage is not None:
                merged_usage = _merge_anthropic_stream_usage(getattr(event, "usage", None), start_usage)
                if merged_usage is not getattr(event, "usage", None):
                    updates["usage"] = merged_usage
            if updates:
                event = event.model_copy(update=updates)

        return super()._make_message_chunk_from_anthropic_event(
            event,
            stream_usage=stream_usage,
            coerce_content_to_string=coerce_content_to_string,
            block_start_event=effective_block_start,
        )

    async def _astream(
        self,
        messages: list[BaseMessage],
        stop: list[str] | None = None,
        run_manager: AsyncCallbackManagerForLLMRun | None = None,
        *,
        stream_usage: bool | None = None,
        **kwargs: Any,
    ) -> AsyncIterator[ChatGenerationChunk]:
        if stream_usage is None:
            stream_usage = self.stream_usage
        kwargs["stream"] = True
        payload = self._get_request_payload(messages, stop=stop, **kwargs)
        try:
            stream = await self._acreate(payload)
            coerce_content_to_string = (
                not _tools_in_params(payload)
                and not _documents_in_params(payload)
                and not _thinking_in_params(payload)
                and not _compact_in_params(payload)
            )
            block_start_event = None
            start_usage: Any = None
            tool_start_events: dict[int, Any] = {}
            async for event in stream:
                if getattr(event, "type", None) == "message_start":
                    message_obj = getattr(event, "message", None)
                    candidate_usage = getattr(message_obj, "usage", None) if message_obj is not None else None
                    if candidate_usage is not None:
                        start_usage = candidate_usage
                msg, block_start_event = self._make_message_chunk_from_anthropic_event(
                    event,
                    stream_usage=stream_usage,
                    coerce_content_to_string=coerce_content_to_string,
                    block_start_event=block_start_event,
                    start_usage=start_usage,
                    tool_start_events=tool_start_events,
                )
                if msg is not None:
                    chunk = ChatGenerationChunk(message=msg)
                    if run_manager and isinstance(msg.content, str):
                        await run_manager.on_llm_new_token(msg.content, chunk=chunk)
                    yield chunk
        except anthropic.BadRequestError as e:
            _handle_anthropic_bad_request(e)
