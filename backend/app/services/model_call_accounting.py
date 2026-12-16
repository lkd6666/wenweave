"""Durable, provider-reported model-call accounting shared by all workflows."""
from __future__ import annotations

import asyncio
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime, timezone
from time import perf_counter
from typing import Any

from langchain_core.messages import BaseMessage

from app.db.session import SessionLocal
from app.models.model_call_record import ModelCallRecord, ModelCallSource, ModelCallStatus
from app.services.ip_region import get_cached_ip_region


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


@dataclass(frozen=True)
class ModelUsage:
    input_tokens: int
    output_tokens: int
    cache_read_tokens: int
    cache_write_tokens: int
    reasoning_tokens: int = 0


def infer_chat_endpoint(
    provider_type: str | None,
    *,
    model_name: str = "",
    is_stream: bool = False,
) -> str:
    normalized = str(getattr(provider_type, "value", provider_type) or "").strip().lower()
    if normalized == "openai_responses":
        return "/v1/responses"
    if normalized == "anthropic":
        return "/v1/messages"
    if normalized == "gemini_native":
        action = "streamGenerateContent" if is_stream else "generateContent"
        target = model_name.strip() or "{model}"
        return f"/v1beta/models/{target}:{action}"
    if normalized == "openai_compatible":
        return "/v1/chat/completions"
    return ""


def infer_image_endpoint(
    protocol: str | None,
    *,
    operation: str = "generate",
    model_name: str = "",
) -> str:
    normalized = str(protocol or "").strip().lower()
    op = str(getattr(operation, "value", operation) or "generate").strip().lower()
    if normalized in {"openai_images", "volcengine_ark", "siliconflow_images", "zhipu_images"}:
        return "/v1/images/edits" if op == "edit" else "/v1/images/generations"
    if normalized == "dashscope_images":
        return "/api/v1/services/aigc/multimodal-generation/generation"
    if normalized == "gemini_native":
        target = model_name.strip() or "{model}"
        return f"/v1beta/models/{target}:generateContent"
    if normalized:
        return f"/{normalized}/{op}"
    return "/v1/images/edits" if op == "edit" else "/v1/images/generations"


def normalize_reasoning_effort(value: str | None) -> str:
    text = str(value or "").strip().lower()
    if not text:
        return ""
    if text in {"disabled", "none", "false", "0"}:
        return "off"
    if text in {"enabled", "default"}:
        return "auto"
    return text[:24]


def extract_http_status(exc: BaseException | None) -> int | None:
    seen: set[int] = set()
    current: BaseException | None = exc
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        for attr in ("status_code", "http_status"):
            val = getattr(current, attr, None)
            if isinstance(val, int) and not isinstance(val, bool) and 100 <= val <= 599:
                return val
        response = getattr(current, "response", None)
        if response is not None:
            val = getattr(response, "status_code", None)
            if isinstance(val, int) and not isinstance(val, bool) and 100 <= val <= 599:
                return val
        code = getattr(current, "code", None)
        if isinstance(code, int) and not isinstance(code, bool) and 100 <= code <= 599:
            return code
        current = current.__cause__ or current.__context__
    return None


def _usage_mapping(value: object) -> Mapping[str, object] | None:
    return value if isinstance(value, Mapping) else None


def _token_count(value: object) -> int | None:
    # ``bool`` is an ``int`` subclass, but is never a meaningful token count.
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else None


def _first_token(usage: Mapping[str, object], *names: str) -> int | None:
    for name in names:
        value = _token_count(usage.get(name))
        if value is not None:
            return value
    return None


def _usage_candidates(message: BaseMessage | object) -> list[Mapping[str, object]]:
    candidates: list[Mapping[str, object]] = []
    if isinstance(message, Mapping):
        candidates.append(message)
        for key in ("token_usage", "usage"):
            nested = _usage_mapping(message.get(key))
            if nested is not None:
                candidates.append(nested)
        return candidates
    for value in (
        getattr(message, "usage_metadata", None),
        getattr(message, "response_metadata", None),
        getattr(message, "additional_kwargs", None),
    ):
        mapping = _usage_mapping(value)
        if mapping is None:
            continue
        candidates.append(mapping)
        for key in ("token_usage", "usage"):
            nested = _usage_mapping(mapping.get(key))
            if nested is not None:
                candidates.append(nested)
    return candidates


def _cache_tokens(usage: Mapping[str, object], *, write: bool) -> int | None:
    details = [
        mapping for key in ("input_token_details", "input_tokens_details", "prompt_tokens_details")
        if (mapping := _usage_mapping(usage.get(key))) is not None
    ]
    names = (
        ("cache_creation", "cache_creation_tokens", "cache_creation_input_tokens", "cache_write_tokens")
        if write else
        ("cache_read", "cache_read_tokens", "cache_read_input_tokens", "cached_tokens", "cached_input_tokens", "prompt_cache_hit_tokens")
    )
    for mapping in [*details, usage]:
        value = _first_token(mapping, *names)
        if value is not None:
            return value
    for mapping in [*details, usage]:
        # Tier counters are aliases of the aggregate, not additional tokens.
        tiers = [_first_token(mapping, f"{tier}_{'cache_creation' if write else 'cache_read'}")
                 for tier in ("priority", "flex")]
        if any(value is not None for value in tiers):
            return sum(value or 0 for value in tiers)
    return None


def _reasoning_tokens(usage: Mapping[str, object]) -> int | None:
    details = [
        mapping for key in ("output_token_details", "output_tokens_details", "completion_tokens_details")
        if (mapping := _usage_mapping(usage.get(key))) is not None
    ]
    names = ("reasoning", "reasoning_tokens", "thoughts_token_count", "thinking_tokens")
    for mapping in [*details, usage]:
        value = _first_token(mapping, *names)
        if value is not None:
            return value
    return None


def _usage_fields(
    usage: Mapping[str, object],
) -> tuple[int | None, int | None, int | None, int | None, int | None]:
    # LangChain normalizes OpenAI and Anthropic usage into ``input_tokens`` /
    # ``output_tokens``. Some compatible gateways preserve their native
    # response in ``response_metadata`` instead, where OpenAI calls them
    # ``prompt_tokens`` / ``completion_tokens``.
    input_tokens = _first_token(usage, "input_tokens", "prompt_tokens", "prompt_token_count")
    output_tokens = _first_token(
        usage,
        "output_tokens",
        "completion_tokens",
        "candidates_token_count",
        "completion_token_count",
    )
    cache_read = _cache_tokens(usage, write=False)
    cache_write = _cache_tokens(usage, write=True)
    reasoning = _reasoning_tokens(usage)
    # Anthropic native input_tokens counts only uncached input. LangChain's
    # input_token_details representation already includes reads and writes.
    if input_tokens is not None and _usage_mapping(usage.get("input_token_details")) is None:
        native_read = _first_token(usage, "cache_read_input_tokens")
        native_write = _first_token(usage, "cache_creation_input_tokens")
        if native_read is not None or native_write is not None:
            input_tokens += (native_read or 0) + (native_write or 0)
    return input_tokens, output_tokens, cache_read, cache_write, reasoning


def _usage_from_mapping(usage: Mapping[str, object]) -> ModelUsage | None:
    input_tokens, output_tokens, cache_read, cache_write, reasoning = _usage_fields(usage)
    if input_tokens is None or output_tokens is None or input_tokens <= 0:
        return None
    return ModelUsage(
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        cache_read_tokens=cache_read or 0,
        cache_write_tokens=cache_write or 0,
        reasoning_tokens=reasoning or 0,
    )


def usage_from_message(message: BaseMessage | object) -> ModelUsage | None:
    """Read provider-reported usage without replacing missing values by estimates."""
    fields: list[int | None] = [None, None, None, None, None]
    for usage in _usage_candidates(message):
        for index, value in enumerate(_usage_fields(usage)):
            if fields[index] is None and value is not None:
                fields[index] = value
    input_tokens, output_tokens, cache_read, cache_write, reasoning = fields
    if input_tokens is None or output_tokens is None or input_tokens <= 0:
        return None
    return ModelUsage(input_tokens, output_tokens, cache_read or 0, cache_write or 0, reasoning or 0)


def _current_request_context() -> tuple[str, str]:
    try:
        from app.services.operation_logs import get_operation_request_id, get_operation_request_metadata

        meta = get_operation_request_metadata()
        req_id = get_operation_request_id()
        return (str(getattr(meta, "client_ip", "") or "")[:45], str(req_id or "")[:128])
    except Exception:
        return ("", "")


class ModelCallTracker:
    """Persist a model attempt at start and update its eventual terminal state."""

    def __init__(
        self,
        *,
        model_id: int,
        user_id: int | None,
        source: ModelCallSource,
        source_id: str = "",
        model_kind: str = "chat",
        provider_id: int | None = None,
        provider_name: str = "",
        provider_type: str = "",
        model_name: str = "",
        model_display_name: str = "",
        username: str = "",
        user_display_name: str = "",
        document_id: int | None = None,
        document_title: str = "",
        reasoning_effort: str = "",
        endpoint: str = "",
        is_stream: bool = False,
        client_ip: str = "",
        attempt: int = 1,
        turn: int | None = None,
        request_id: str = "",
    ) -> None:
        ctx_ip, ctx_req_id = _current_request_context()
        self.model_id = int(model_id)
        self.model_kind = (model_kind or "chat")[:16]
        self.provider_id = int(provider_id) if provider_id is not None else None
        self.provider_name = str(provider_name or "")[:128]
        self.provider_type = str(getattr(provider_type, "value", provider_type) or "")[:48]
        self.model_name = str(model_name or "")[:256]
        self.model_display_name = str(model_display_name or "")[:256]
        self.user_id = int(user_id) if user_id is not None else None
        self.username = str(username or "")[:64]
        self.user_display_name = str(user_display_name or "")[:64]
        self.document_id = int(document_id) if document_id is not None else None
        self.document_title = str(document_title or "")[:256]
        self.source = source
        self.source_id = str(source_id or "")[:64]
        self.reasoning_effort = normalize_reasoning_effort(reasoning_effort)
        self.endpoint = str(endpoint or "")[:256]
        self.is_stream = bool(is_stream)
        self.client_ip = str(client_ip or ctx_ip or "")[:45]
        self.ip_region = get_cached_ip_region(self.client_ip)[:128] if self.client_ip else ""
        self.attempt = max(1, int(attempt or 1))
        self.turn = int(turn) if turn is not None else None
        self.request_id = str(request_id or ctx_req_id or "")[:128]
        self.started_at = utcnow()
        self._started_perf = perf_counter()
        self.first_token_ms: int | None = None
        self._finished = False
        self.record_id: int | None = None
        self._start()

    def mark_first_token(self) -> None:
        if self.first_token_ms is None:
            self.first_token_ms = max(0, int(round((perf_counter() - self._started_perf) * 1000)))

    def set_attempt(self, attempt: int, *, turn: int | None = None) -> None:
        self.attempt = max(1, int(attempt or 1))
        if turn is not None:
            self.turn = int(turn)

    def complete(
        self,
        response: BaseMessage | object | None = None,
        *,
        http_status: int | None = 200,
    ) -> None:
        self._finish(ModelCallStatus.COMPLETED, response=response, http_status=http_status)

    def fail(
        self,
        exc: BaseException,
        *,
        http_status: int | None = None,
    ) -> None:
        is_cancelled = isinstance(exc, asyncio.CancelledError)
        status = ModelCallStatus.CANCELLED if is_cancelled else ModelCallStatus.FAILED
        resolved_status = http_status if http_status is not None else (None if is_cancelled else extract_http_status(exc))
        self._finish(status, error_message=str(exc)[:2048], http_status=resolved_status)

    def _hydrate_snapshots(self, db: Any) -> None:
        """Best-effort fill of readable snapshots when callers omit redundant labels."""
        try:
            if (not self.model_name or not self.provider_name or not self.provider_type or self.provider_id is None) and self.model_id > 0:
                from app.models.ai_provider import AIProvider

                if self.model_kind == "image":
                    from app.models.ai_image_model import AIImageModel

                    img_model = db.get(AIImageModel, self.model_id)
                    if img_model is not None:
                        self.model_name = self.model_name or str(img_model.model_name or "")[:256]
                        self.model_display_name = self.model_display_name or str(img_model.display_name or img_model.model_name or "")[:256]
                        self.provider_id = self.provider_id if self.provider_id is not None else int(img_model.provider_id)
                        provider = db.get(AIProvider, img_model.provider_id)
                        if provider is not None:
                            self.provider_name = self.provider_name or str(provider.name or "")[:128]
                            self.provider_type = self.provider_type or str(provider.image_protocol or provider.provider_type.value or "")[:48]
                else:
                    from app.models.ai_model import AIModel

                    chat_model = db.get(AIModel, self.model_id)
                    if chat_model is not None:
                        self.model_name = self.model_name or str(chat_model.model_name or "")[:256]
                        self.model_display_name = self.model_display_name or str(chat_model.display_name or chat_model.model_name or "")[:256]
                        self.provider_id = self.provider_id if self.provider_id is not None else int(chat_model.provider_id)
                        provider = db.get(AIProvider, chat_model.provider_id)
                        if provider is not None:
                            self.provider_name = self.provider_name or str(provider.name or "")[:128]
                            self.provider_type = self.provider_type or str(provider.provider_type.value or "")[:48]
            elif self.provider_id is not None and (not self.provider_name or not self.provider_type):
                from app.models.ai_provider import AIProvider

                provider = db.get(AIProvider, self.provider_id)
                if provider is not None:
                    self.provider_name = self.provider_name or str(provider.name or "")[:128]
                    self.provider_type = self.provider_type or str(provider.provider_type.value or "")[:48]

            if self.user_id is not None and (not self.username or not self.user_display_name):
                from app.models.user import User

                user = db.get(User, self.user_id)
                if user is not None:
                    self.username = self.username or str(user.username or "")[:64]
                    self.user_display_name = self.user_display_name or str(user.display_name or user.username or "")[:64]

            if self.document_id is not None and not self.document_title:
                from app.models.document import Document

                doc = db.get(Document, self.document_id)
                if doc is not None:
                    self.document_title = str(doc.title or "")[:256]

            if not self.endpoint:
                if self.model_kind == "image":
                    op = "edit" if self.source == ModelCallSource.IMAGE_EDIT else "generate"
                    self.endpoint = infer_image_endpoint(self.provider_type, operation=op, model_name=self.model_name)[:256]
                elif self.provider_type:
                    self.endpoint = infer_chat_endpoint(
                        self.provider_type, model_name=self.model_name, is_stream=self.is_stream
                    )[:256]
        except Exception:
            # Snapshot hydration must never fail accounting writes.
            pass

    def _build_record(self, status: ModelCallStatus) -> ModelCallRecord:
        return ModelCallRecord(
            model_id=self.model_id,
            model_kind=self.model_kind,
            provider_id=self.provider_id,
            provider_name=self.provider_name,
            provider_type=self.provider_type,
            model_name=self.model_name,
            model_display_name=self.model_display_name,
            user_id=self.user_id,
            username=self.username,
            user_display_name=self.user_display_name,
            document_id=self.document_id,
            document_title=self.document_title,
            source=self.source,
            source_id=self.source_id,
            reasoning_effort=self.reasoning_effort,
            endpoint=self.endpoint,
            is_stream=self.is_stream,
            client_ip=self.client_ip,
            ip_region=self.ip_region,
            status=status,
            usage_reported=False,
            attempt=self.attempt,
            turn=self.turn,
            request_id=self.request_id,
            error_message="",
            started_at=self.started_at,
            finished_at=None,
        )

    def _start(self) -> None:
        """Record an in-flight request before the provider can outlive this worker."""
        db = SessionLocal()
        try:
            self._hydrate_snapshots(db)
            record = self._build_record(ModelCallStatus.RUNNING)
            db.add(record)
            db.commit()
            self.record_id = int(record.id)
        except Exception:
            # Model accounting remains non-critical. A failed accounting write
            # must not prevent the user request from reaching its provider.
            db.rollback()
        finally:
            db.close()

    def _finish(
        self,
        status: ModelCallStatus,
        *,
        response: BaseMessage | object | None = None,
        error_message: str = "",
        http_status: int | None = None,
    ) -> None:
        if self._finished:
            return
        self._finished = True
        finished_at = utcnow()
        duration_ms = max(0, int(round((perf_counter() - self._started_perf) * 1000)))
        usage = usage_from_message(response) if response is not None else None
        output_tps: float | None = None
        if usage is not None and usage.output_tokens > 0 and duration_ms > 0:
            output_tps = round(usage.output_tokens / (duration_ms / 1000.0), 1)
        db = SessionLocal()
        try:
            record = db.get(ModelCallRecord, self.record_id) if self.record_id is not None else None
            if record is None:
                self._hydrate_snapshots(db)
                record = self._build_record(status)
                db.add(record)
            record.status = status
            record.http_status = http_status
            record.usage_reported = usage is not None
            record.input_tokens = usage.input_tokens if usage else None
            record.output_tokens = usage.output_tokens if usage else None
            record.cache_read_tokens = usage.cache_read_tokens if usage else None
            record.cache_write_tokens = usage.cache_write_tokens if usage else None
            record.reasoning_tokens = (
                usage.reasoning_tokens if (usage and usage.reasoning_tokens > 0) else (0 if usage else None)
            )
            record.first_token_ms = self.first_token_ms
            record.duration_ms = duration_ms
            record.output_tps = output_tps
            record.attempt = self.attempt
            record.turn = self.turn
            record.error_message = str(error_message or "")[:2048]
            record.finished_at = finished_at
            db.commit()
        except Exception:
            # Accounting must never turn a successful provider response into a
            # failed user workflow. The next request can still be recorded.
            db.rollback()
        finally:
            db.close()


async def invoke_with_accounting(
    awaitable: Any,
    *,
    model_id: int,
    user_id: int | None,
    source: ModelCallSource,
    source_id: str = "",
    **tracker_kwargs: Any,
) -> Any:
    tracker = await asyncio.to_thread(
        ModelCallTracker,
        model_id=model_id,
        user_id=user_id,
        source=source,
        source_id=source_id,
        **tracker_kwargs,
    )
    try:
        response = await awaitable
    except BaseException as exc:
        await asyncio.to_thread(tracker.fail, exc)
        raise
    await asyncio.to_thread(tracker.complete, response)
    return response


@dataclass(frozen=True)
class StaleModelCallRecoveryResult:
    recovered_count: int = 0
    completed_count: int = 0
    abandoned_count: int = 0
    remaining_running_count: int = 0


_AGENT_CALL_SOURCES = frozenset({
    ModelCallSource.AGENT,
    ModelCallSource.AGENT_CONTEXT_COMPACTION,
    ModelCallSource.AGENT_RUNTIME_COMPACTION,
})
_IMAGE_CALL_SOURCES = frozenset({
    ModelCallSource.IMAGE_GENERATION,
    ModelCallSource.IMAGE_EDIT,
})


def _as_utc_dt(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _finalise_stale_record(
    record: ModelCallRecord,
    *,
    status: ModelCallStatus,
    finished_at: datetime,
    reason: str,
) -> None:
    started_at = _as_utc_dt(record.started_at)
    effective_finish = finished_at
    if started_at is not None and effective_finish < started_at:
        effective_finish = started_at
    record.status = status
    record.finished_at = effective_finish
    if record.duration_ms is None and started_at is not None:
        elapsed_ms = int(round((effective_finish - started_at).total_seconds() * 1000))
        if elapsed_ms >= 0:
            record.duration_ms = elapsed_ms
    if status != ModelCallStatus.COMPLETED and not (record.error_message or "").strip():
        record.error_message = reason[:2048]


def recover_stale_model_call_records(
    db: Any,
    *,
    startup: bool = False,
    unleased_grace_seconds: int | None = None,
    limit: int = 1000,
) -> StaleModelCallRecoveryResult:
    """Reconcile orphaned ``RUNNING`` model call rows after restarts or lost terminations.

    Safe across single-worker restarts and multi-worker deployments: calls tied to
    an actively running ``AgentRun`` with a valid unexpired lease (or a fresh
    background/image job still within its timeout window) are left untouched.
    """
    from app.core.config import get_settings
    from app.models.agent_run import AgentRun, AgentRunStatus
    from app.models.image_generation import ImageGeneration, ImageGenerationStatus

    running_rows: list[ModelCallRecord] = (
        db.query(ModelCallRecord)
        .filter(ModelCallRecord.status == ModelCallStatus.RUNNING)
        .order_by(ModelCallRecord.id.asc())
        .limit(max(1, int(limit)))
        .all()
    )
    if not running_rows:
        return StaleModelCallRecoveryResult()

    now = datetime.now(timezone.utc)
    settings = get_settings()
    agent_timeout = max(300.0, float(getattr(settings, "CHAT_AGENT_MODEL_REQUEST_TIMEOUT_SECONDS", 1260.0) or 1260.0)) + 300.0
    template_timeout = max(600.0, float(getattr(settings, "TEMPLATE_GENERATION_TIMEOUT_SECONDS", 600.0) or 600.0)) + 120.0
    image_timeout = 900.0
    conn_test_timeout = 10.0 if startup else 120.0
    if unleased_grace_seconds is not None:
        grace = max(0.0, float(unleased_grace_seconds))
        conn_test_timeout = min(conn_test_timeout, grace)
        template_timeout = min(template_timeout, grace)

    agent_run_ids = {
        str(row.source_id or "").strip()
        for row in running_rows
        if row.source in _AGENT_CALL_SOURCES and str(row.source_id or "").strip()
    }
    agent_runs: dict[str, AgentRun] = {}
    if agent_run_ids:
        for run in db.query(AgentRun).filter(AgentRun.id.in_(agent_run_ids)).all():
            agent_runs[str(run.id)] = run

    # Within a single live AgentRun, only the latest RUNNING call per source can still be in flight.
    latest_live_agent_call_id: dict[tuple[str, str], int] = {}
    for row in running_rows:
        sid = str(row.source_id or "").strip()
        if row.source in _AGENT_CALL_SOURCES and sid:
            key = (sid, row.source.value)
            prev = latest_live_agent_call_id.get(key)
            if prev is None or int(row.id) > prev:
                latest_live_agent_call_id[key] = int(row.id)

    image_job_ids = {
        str(row.source_id or "").strip()
        for row in running_rows
        if row.source in _IMAGE_CALL_SOURCES and str(row.source_id or "").strip()
    }
    image_jobs: dict[str, ImageGeneration] = {}
    if image_job_ids:
        for job in db.query(ImageGeneration).filter(ImageGeneration.id.in_(image_job_ids)).all():
            image_jobs[str(job.id)] = job

    terminal_agent_statuses = {
        AgentRunStatus.COMPLETED,
        AgentRunStatus.FAILED,
        AgentRunStatus.CANCELLED,
        AgentRunStatus.WAITING_FOR_INPUT,
    }
    terminal_image_statuses = {
        ImageGenerationStatus.SUCCEEDED,
        ImageGenerationStatus.FAILED,
        ImageGenerationStatus.CANCELLED,
    }

    completed_count = 0
    abandoned_count = 0

    for row in running_rows:
        started_at = _as_utc_dt(row.started_at)
        elapsed = (now - started_at).total_seconds() if started_at is not None else float("inf")
        sid = str(row.source_id or "").strip()

        if row.source in _AGENT_CALL_SOURCES:
            if not sid:
                if startup or unleased_grace_seconds is not None or elapsed > agent_timeout:
                    _finalise_stale_record(
                        row,
                        status=ModelCallStatus.ABANDONED,
                        finished_at=now,
                        reason="未关联运行任务的遗留调用已自动回收（可能因历史服务重启中断）。",
                    )
                    abandoned_count += 1
                continue

            run = agent_runs.get(sid)
            if run is None:
                _finalise_stale_record(
                    row,
                    status=ModelCallStatus.ABANDONED,
                    finished_at=now,
                    reason="关联的 AI 对话任务记录已不存在，已自动标记为已中断。",
                )
                abandoned_count += 1
                continue

            if run.status in terminal_agent_statuses:
                finish_ts = _as_utc_dt(run.finished_at) or _as_utc_dt(run.last_progress_at) or now
                has_usage = bool(row.usage_reported and row.input_tokens is not None)
                if run.status == AgentRunStatus.COMPLETED and has_usage:
                    _finalise_stale_record(
                        row,
                        status=ModelCallStatus.COMPLETED,
                        finished_at=finish_ts,
                        reason="",
                    )
                    completed_count += 1
                else:
                    label = {
                        AgentRunStatus.COMPLETED: "已完成",
                        AgentRunStatus.FAILED: "已失败",
                        AgentRunStatus.CANCELLED: "已取消",
                        AgentRunStatus.WAITING_FOR_INPUT: "已暂停等待用户输入",
                    }.get(run.status, run.status.value)
                    _finalise_stale_record(
                        row,
                        status=ModelCallStatus.ABANDONED,
                        finished_at=finish_ts,
                        reason=f"关联 AI 对话任务{label}，该次上游调用未收到终止回报（可能因服务重启或连接中断），已自动回收。",
                    )
                    abandoned_count += 1
                continue

            lease_exp = _as_utc_dt(run.lease_expires_at)
            lease_expired = not (run.owner_id and lease_exp is not None and lease_exp > now)
            superseded = latest_live_agent_call_id.get((sid, row.source.value)) != int(row.id)
            if lease_expired or superseded or elapsed > agent_timeout:
                reason = (
                    "同任务已进入后续调用，前序未闭环记录已自动回收。"
                    if superseded
                    else (
                        "关联 AI 对话工作进程租约已过期，已自动标记为已中断。"
                        if lease_expired
                        else "上游模型调用超过最大超时阈值仍未结束，已自动回收。"
                    )
                )
                _finalise_stale_record(
                    row,
                    status=ModelCallStatus.ABANDONED,
                    finished_at=now,
                    reason=reason,
                )
                abandoned_count += 1
            continue

        if row.source in _IMAGE_CALL_SOURCES:
            job = image_jobs.get(sid) if sid else None
            if (sid and job is None) or (job is not None and job.status in terminal_image_statuses):
                finish_ts = _as_utc_dt(getattr(job, "finished_at", None)) if job is not None else None
                if job is not None and job.status == ImageGenerationStatus.SUCCEEDED and row.usage_reported:
                    _finalise_stale_record(
                        row,
                        status=ModelCallStatus.COMPLETED,
                        finished_at=finish_ts or now,
                        reason="",
                    )
                    completed_count += 1
                else:
                    _finalise_stale_record(
                        row,
                        status=ModelCallStatus.ABANDONED,
                        finished_at=finish_ts or now,
                        reason="关联图片生成任务已结束或不存在，未闭环调用已自动回收。",
                    )
                    abandoned_count += 1
                continue
            if elapsed > (60.0 if (startup and not sid) else image_timeout):
                _finalise_stale_record(
                    row,
                    status=ModelCallStatus.ABANDONED,
                    finished_at=now,
                    reason="图片生成上游调用超过最大超时时间仍未结束，已自动回收。",
                )
                abandoned_count += 1
            continue

        if row.source == ModelCallSource.CONNECTION_TEST:
            if elapsed > conn_test_timeout:
                _finalise_stale_record(
                    row,
                    status=ModelCallStatus.ABANDONED,
                    finished_at=now,
                    reason="连通性测试未正常结束（可能因服务重启或超时中断），已自动回收。",
                )
                abandoned_count += 1
            continue

        # THEME_GENERATION / TEMPLATE_GENERATION and any other unleased calls.
        threshold = 60.0 if startup else template_timeout
        if unleased_grace_seconds is not None:
            threshold = min(threshold, max(0.0, float(unleased_grace_seconds)))
        if elapsed > threshold:
            _finalise_stale_record(
                row,
                status=ModelCallStatus.ABANDONED,
                finished_at=now,
                reason="后台生成上游调用因服务重启或超时未正常闭环，已自动回收。",
            )
            abandoned_count += 1

    recovered = completed_count + abandoned_count
    if recovered:
        db.commit()
    remaining = int(
        db.query(ModelCallRecord)
        .filter(ModelCallRecord.status == ModelCallStatus.RUNNING)
        .count()
    )
    return StaleModelCallRecoveryResult(
        recovered_count=recovered,
        completed_count=completed_count,
        abandoned_count=abandoned_count,
        remaining_running_count=remaining,
    )
