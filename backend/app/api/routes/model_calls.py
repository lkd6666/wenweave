from __future__ import annotations

import csv
import io
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Query as SqlQuery
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.db.datetime import BEIJING, as_utc
from app.db.session import get_db
from app.models.ai_image_model import AIImageModel
from app.models.ai_model import AIModel
from app.models.ai_provider import AIProvider
from app.models.model_call_record import ModelCallRecord, ModelCallSource, ModelCallStatus
from app.models.user import User
from app.schemas.model_call import (
    CleanupStaleModelCallsResponse,
    ModelCallFilterOption,
    ModelCallFilterOptionsRead,
    ModelCallListRead,
    ModelCallRecordRead,
    ModelCallSummaryRead,
    ResolveRegionsRequest,
    ResolveRegionsResponse,
)
from app.services.ip_region import is_public_ip, local_ip_region_label, normalize_ip, resolve_ip_regions_batch

router = APIRouter(prefix="/api/model-calls", tags=["model-calls"])

_MAX_EXPORT_ROWS = 10_000
_CSV_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")

SortField = Literal[
    "started_at",
    "model_name",
    "duration_ms",
    "first_token_ms",
    "input_tokens",
    "output_tokens",
    "output_tps",
]
SortOrder = Literal["asc", "desc"]

_SOURCE_LABELS: dict[str, str] = {
    ModelCallSource.AGENT.value: "AI 对话",
    ModelCallSource.AGENT_CONTEXT_COMPACTION.value: "上下文压缩",
    ModelCallSource.AGENT_RUNTIME_COMPACTION.value: "运行时压缩",
    ModelCallSource.THEME_GENERATION.value: "主题生成",
    ModelCallSource.TEMPLATE_GENERATION.value: "组件生成",
    ModelCallSource.IMAGE_GENERATION.value: "AI 生图",
    ModelCallSource.IMAGE_EDIT.value: "AI 改图",
    ModelCallSource.CONNECTION_TEST.value: "连通性测试",
}

_STATUS_LABELS: dict[str, str] = {
    ModelCallStatus.RUNNING.value: "运行中",
    ModelCallStatus.COMPLETED.value: "成功",
    ModelCallStatus.FAILED.value: "失败",
    ModelCallStatus.CANCELLED.value: "已取消",
    ModelCallStatus.ABANDONED.value: "已中断",
}


def _csv_safe(value: object) -> str:
    if value is None:
        return ""
    text = str(value)
    if text and text[0] in _CSV_FORMULA_PREFIXES:
        return f"'{text}"
    return text


def _apply_filters(
    query: SqlQuery,
    *,
    status: ModelCallStatus | None = None,
    source: ModelCallSource | None = None,
    model_kind: str | None = None,
    provider_id: int | None = None,
    model_name: str | None = None,
    model_id: int | None = None,
    user_id: int | None = None,
    is_stream: bool | None = None,
    reasoning_effort: str | None = None,
    client_ip: str | None = None,
    document_id: int | None = None,
    started_at: datetime | None = None,
    ended_at: datetime | None = None,
    keyword: str | None = None,
) -> SqlQuery:
    if status is not None:
        query = query.filter(ModelCallRecord.status == status)
    if source is not None:
        query = query.filter(ModelCallRecord.source == source)
    if model_kind and model_kind.strip() in {"chat", "image"}:
        query = query.filter(ModelCallRecord.model_kind == model_kind.strip())
    if provider_id is not None:
        query = query.filter(ModelCallRecord.provider_id == provider_id)
    if model_id is not None:
        query = query.filter(ModelCallRecord.model_id == model_id)
    if model_name and model_name.strip():
        query = query.filter(ModelCallRecord.model_name == model_name.strip())
    if user_id is not None:
        query = query.filter(ModelCallRecord.user_id == user_id)
    if is_stream is not None:
        query = query.filter(ModelCallRecord.is_stream.is_(is_stream))
    if reasoning_effort and reasoning_effort.strip():
        query = query.filter(ModelCallRecord.reasoning_effort == reasoning_effort.strip().lower())
    if client_ip and client_ip.strip():
        query = query.filter(ModelCallRecord.client_ip == client_ip.strip())
    if document_id is not None:
        query = query.filter(ModelCallRecord.document_id == document_id)
    if started_at is not None:
        query = query.filter(ModelCallRecord.started_at >= as_utc(started_at).replace(tzinfo=None))
    if ended_at is not None:
        query = query.filter(ModelCallRecord.started_at <= as_utc(ended_at).replace(tzinfo=None))
    if keyword and keyword.strip():
        escaped = keyword.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{escaped}%"
        query = query.filter(
            or_(
                ModelCallRecord.model_name.ilike(pattern, escape="\\"),
                ModelCallRecord.model_display_name.ilike(pattern, escape="\\"),
                ModelCallRecord.provider_name.ilike(pattern, escape="\\"),
                ModelCallRecord.username.ilike(pattern, escape="\\"),
                ModelCallRecord.user_display_name.ilike(pattern, escape="\\"),
                ModelCallRecord.document_title.ilike(pattern, escape="\\"),
                ModelCallRecord.endpoint.ilike(pattern, escape="\\"),
                ModelCallRecord.client_ip.ilike(pattern, escape="\\"),
                ModelCallRecord.ip_region.ilike(pattern, escape="\\"),
                ModelCallRecord.source_id.ilike(pattern, escape="\\"),
                ModelCallRecord.request_id.ilike(pattern, escape="\\"),
                ModelCallRecord.error_message.ilike(pattern, escape="\\"),
            )
        )
    return query


def _sort_clause(sort_by: SortField, sort_order: SortOrder) -> list[object]:
    column_map = {
        "started_at": ModelCallRecord.started_at,
        "model_name": ModelCallRecord.model_name,
        "duration_ms": ModelCallRecord.duration_ms,
        "first_token_ms": ModelCallRecord.first_token_ms,
        "input_tokens": ModelCallRecord.input_tokens,
        "output_tokens": ModelCallRecord.output_tokens,
        "output_tps": ModelCallRecord.output_tps,
    }
    column = column_map[sort_by]
    primary = column.asc() if sort_order == "asc" else column.desc()
    if sort_by == "started_at":
        secondary = ModelCallRecord.id.asc() if sort_order == "asc" else ModelCallRecord.id.desc()
        return [primary, secondary]
    return [primary, ModelCallRecord.started_at.desc(), ModelCallRecord.id.desc()]


def _fallback_maps(db: Session, rows: list[ModelCallRecord]) -> tuple[
    dict[int, tuple[str, str, int | None, str, str]],
    dict[int, tuple[str, str, int | None, str, str]],
    dict[int, tuple[str, str]],
]:
    """Backfill display names on read for legacy rows written before snapshot columns existed."""
    missing_chat_ids = {
        int(row.model_id)
        for row in rows
        if (row.model_kind or "chat") == "chat" and row.model_id > 0 and (not row.model_name or not row.provider_name)
    }
    missing_image_ids = {
        int(row.model_id)
        for row in rows
        if row.model_kind == "image" and row.model_id > 0 and (not row.model_name or not row.provider_name)
    }
    missing_user_ids = {
        int(row.user_id) for row in rows if row.user_id is not None and not row.username
    }
    chat_map: dict[int, tuple[str, str, int | None, str, str]] = {}
    if missing_chat_ids:
        for mid, mname, dname, pid, pname, ptype in (
            db.query(
                AIModel.id,
                AIModel.model_name,
                AIModel.display_name,
                AIModel.provider_id,
                AIProvider.name,
                AIProvider.provider_type,
            )
            .outerjoin(AIProvider, AIProvider.id == AIModel.provider_id)
            .filter(AIModel.id.in_(missing_chat_ids))
            .all()
        ):
            chat_map[int(mid)] = (
                str(mname or ""),
                str(dname or mname or ""),
                int(pid) if pid is not None else None,
                str(pname or ""),
                str(getattr(ptype, "value", ptype) or ""),
            )
    image_map: dict[int, tuple[str, str, int | None, str, str]] = {}
    if missing_image_ids:
        for mid, mname, dname, pid, pname, iproto in (
            db.query(
                AIImageModel.id,
                AIImageModel.model_name,
                AIImageModel.display_name,
                AIImageModel.provider_id,
                AIProvider.name,
                AIProvider.image_protocol,
            )
            .outerjoin(AIProvider, AIProvider.id == AIImageModel.provider_id)
            .filter(AIImageModel.id.in_(missing_image_ids))
            .all()
        ):
            image_map[int(mid)] = (
                str(mname or ""),
                str(dname or mname or ""),
                int(pid) if pid is not None else None,
                str(pname or ""),
                str(iproto or ""),
            )
    user_map: dict[int, tuple[str, str]] = {}
    if missing_user_ids:
        for uid, uname, dname in (
            db.query(User.id, User.username, User.display_name).filter(User.id.in_(missing_user_ids)).all()
        ):
            user_map[int(uid)] = (str(uname or ""), str(dname or uname or ""))
    return chat_map, image_map, user_map


def _to_read(
    row: ModelCallRecord,
    chat_map: dict[int, tuple[str, str, int | None, str, str]],
    image_map: dict[int, tuple[str, str, int | None, str, str]],
    user_map: dict[int, tuple[str, str]],
) -> ModelCallRecordRead:
    kind = row.model_kind or "chat"
    fb_model = (image_map if kind == "image" else chat_map).get(int(row.model_id))
    fb_user = user_map.get(int(row.user_id)) if row.user_id is not None else None
    duration_ms = row.duration_ms
    if duration_ms is None and row.finished_at is not None and row.started_at is not None:
        try:
            delta = (as_utc(row.finished_at) - as_utc(row.started_at)).total_seconds()
            if delta >= 0:
                duration_ms = int(round(delta * 1000))
        except TypeError:
            pass
    output_tps = row.output_tps
    if output_tps is None and row.output_tokens and row.output_tokens > 0 and duration_ms and duration_ms > 0:
        output_tps = round(row.output_tokens / (duration_ms / 1000.0), 1)
    ip_region = row.ip_region or (local_ip_region_label(row.client_ip) if row.client_ip else "")
    return ModelCallRecordRead(
        id=int(row.id),
        model_id=int(row.model_id),
        model_kind=kind,
        provider_id=row.provider_id if row.provider_id is not None else (fb_model[2] if fb_model else None),
        provider_name=row.provider_name or (fb_model[3] if fb_model else ""),
        provider_type=row.provider_type or (fb_model[4] if fb_model else ""),
        model_name=row.model_name or (fb_model[0] if fb_model else ""),
        model_display_name=row.model_display_name or (fb_model[1] if fb_model else ""),
        user_id=int(row.user_id) if row.user_id is not None else None,
        username=row.username or (fb_user[0] if fb_user else ""),
        user_display_name=row.user_display_name or (fb_user[1] if fb_user else ""),
        document_id=int(row.document_id) if row.document_id is not None else None,
        document_title=row.document_title or "",
        source=row.source,
        source_id=row.source_id or "",
        reasoning_effort=row.reasoning_effort or "",
        endpoint=row.endpoint or "",
        is_stream=bool(row.is_stream),
        client_ip=row.client_ip or "",
        ip_region=ip_region,
        status=row.status,
        http_status=row.http_status,
        usage_reported=bool(row.usage_reported),
        input_tokens=row.input_tokens,
        output_tokens=row.output_tokens,
        cache_read_tokens=row.cache_read_tokens,
        cache_write_tokens=row.cache_write_tokens,
        reasoning_tokens=row.reasoning_tokens,
        first_token_ms=row.first_token_ms,
        duration_ms=duration_ms,
        output_tps=output_tps,
        attempt=int(row.attempt or 1),
        turn=row.turn,
        request_id=row.request_id or "",
        error_message=row.error_message or "",
        started_at=as_utc(row.started_at),
        finished_at=as_utc(row.finished_at) if row.finished_at is not None else None,
    )


def _count_pending_region_ips(query: SqlQuery) -> int:
    rows = (
        query.filter(ModelCallRecord.client_ip != "", ModelCallRecord.ip_region == "")
        .with_entities(ModelCallRecord.client_ip)
        .distinct()
        .limit(500)
        .all()
    )
    return sum(1 for (ip,) in rows if is_public_ip(str(ip or "")))


@router.get("/filters", response_model=ModelCallFilterOptionsRead, dependencies=[Depends(require_admin)])
def list_model_call_filters(db: Session = Depends(get_db)) -> ModelCallFilterOptionsRead:
    providers: dict[str, ModelCallFilterOption] = {}
    for p in db.query(AIProvider).order_by(AIProvider.name.asc()).all():
        providers[str(p.id)] = ModelCallFilterOption(value=str(p.id), label=p.name, extra=p.provider_type.value)
    for pid, pname, ptype in (
        db.query(ModelCallRecord.provider_id, ModelCallRecord.provider_name, ModelCallRecord.provider_type)
        .filter(ModelCallRecord.provider_id.is_not(None), ModelCallRecord.provider_name != "")
        .distinct()
        .all()
    ):
        key = str(pid)
        if key not in providers:
            providers[key] = ModelCallFilterOption(value=key, label=f"{pname}（历史）", extra=str(ptype or ""))

    models: dict[str, ModelCallFilterOption] = {}
    for m in db.query(AIModel).order_by(AIModel.model_name.asc()).all():
        models[m.model_name] = ModelCallFilterOption(
            value=m.model_name,
            label=m.display_name or m.model_name,
            extra=m.model_name,
        )
    for m in db.query(AIImageModel).order_by(AIImageModel.model_name.asc()).all():
        if m.model_name not in models:
            models[m.model_name] = ModelCallFilterOption(
                value=m.model_name,
                label=f"{m.display_name or m.model_name}（生图）",
                extra=m.model_name,
            )
    for mname, dname in (
        db.query(ModelCallRecord.model_name, ModelCallRecord.model_display_name)
        .filter(ModelCallRecord.model_name != "")
        .distinct()
        .all()
    ):
        if mname and mname not in models:
            models[mname] = ModelCallFilterOption(value=mname, label=dname or mname, extra=mname)

    users = [
        ModelCallFilterOption(
            value=str(u.id),
            label=f"{u.display_name or u.username} ({u.username})",
            extra=u.username,
        )
        for u in db.query(User).order_by(User.id.asc()).all()
    ]
    return ModelCallFilterOptionsRead(
        providers=sorted(providers.values(), key=lambda item: item.label.lower()),
        models=sorted(models.values(), key=lambda item: item.value.lower()),
        users=users,
    )


@router.get("", response_model=ModelCallListRead, dependencies=[Depends(require_admin)])
def list_model_calls(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    status: ModelCallStatus | None = Query(default=None),
    source: ModelCallSource | None = Query(default=None),
    model_kind: str | None = Query(default=None, max_length=16),
    provider_id: int | None = Query(default=None),
    model_id: int | None = Query(default=None),
    model_name: str | None = Query(default=None, max_length=256),
    user_id: int | None = Query(default=None),
    is_stream: bool | None = Query(default=None),
    reasoning_effort: str | None = Query(default=None, max_length=24),
    client_ip: str | None = Query(default=None, max_length=45),
    document_id: int | None = Query(default=None),
    started_at: datetime | None = Query(default=None),
    ended_at: datetime | None = Query(default=None),
    keyword: str | None = Query(default=None, max_length=128),
    sort_by: SortField = Query(default="started_at"),
    sort_order: SortOrder = Query(default="desc"),
    db: Session = Depends(get_db),
) -> ModelCallListRead:
    base_query = _apply_filters(
        db.query(ModelCallRecord),
        status=status,
        source=source,
        model_kind=model_kind,
        provider_id=provider_id,
        model_id=model_id,
        model_name=model_name,
        user_id=user_id,
        is_stream=is_stream,
        reasoning_effort=reasoning_effort,
        client_ip=client_ip,
        document_id=document_id,
        started_at=started_at,
        ended_at=ended_at,
        keyword=keyword,
    )

    agg = base_query.with_entities(
        func.count(ModelCallRecord.id).label("total"),
        func.coalesce(func.sum(case((ModelCallRecord.status == ModelCallStatus.COMPLETED, 1), else_=0)), 0).label("completed"),
        func.coalesce(func.sum(case((ModelCallRecord.status.in_((ModelCallStatus.FAILED, ModelCallStatus.ABANDONED)), 1), else_=0)), 0).label("failed"),
        func.coalesce(func.sum(case((ModelCallRecord.status == ModelCallStatus.RUNNING, 1), else_=0)), 0).label("running"),
        func.coalesce(func.sum(case((ModelCallRecord.status == ModelCallStatus.CANCELLED, 1), else_=0)), 0).label("cancelled"),
        func.coalesce(func.sum(ModelCallRecord.input_tokens), 0).label("input_tokens"),
        func.coalesce(func.sum(ModelCallRecord.output_tokens), 0).label("output_tokens"),
        func.coalesce(func.sum(ModelCallRecord.cache_read_tokens), 0).label("cache_read_tokens"),
        func.coalesce(func.sum(ModelCallRecord.cache_write_tokens), 0).label("cache_write_tokens"),
        func.coalesce(func.sum(ModelCallRecord.reasoning_tokens), 0).label("reasoning_tokens"),
        func.avg(ModelCallRecord.first_token_ms).label("avg_first_token_ms"),
        func.avg(ModelCallRecord.duration_ms).label("avg_duration_ms"),
        func.avg(ModelCallRecord.output_tps).label("avg_output_tps"),
    ).one()

    total = int(agg.total or 0)
    completed = int(agg.completed or 0)
    failed = int(agg.failed or 0)
    running = int(agg.running or 0)
    cancelled = int(agg.cancelled or 0)
    terminal = completed + failed
    in_tok = int(agg.input_tokens or 0)
    cache_read = int(agg.cache_read_tokens or 0)

    summary = ModelCallSummaryRead(
        total_calls=total,
        completed_calls=completed,
        failed_calls=failed,
        running_calls=running,
        cancelled_calls=cancelled,
        success_rate=round(completed * 100.0 / terminal, 1) if terminal > 0 else None,
        input_tokens=in_tok,
        output_tokens=int(agg.output_tokens or 0),
        cache_read_tokens=cache_read,
        cache_write_tokens=int(agg.cache_write_tokens or 0),
        reasoning_tokens=int(agg.reasoning_tokens or 0),
        cache_hit_rate=round(cache_read * 100.0 / in_tok, 1) if in_tok > 0 else None,
        avg_first_token_ms=int(round(float(agg.avg_first_token_ms))) if agg.avg_first_token_ms is not None else None,
        avg_duration_ms=int(round(float(agg.avg_duration_ms))) if agg.avg_duration_ms is not None else None,
        avg_output_tps=round(float(agg.avg_output_tps), 1) if agg.avg_output_tps is not None else None,
    )

    rows = (
        base_query.order_by(*_sort_clause(sort_by, sort_order))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    chat_map, image_map, user_map = _fallback_maps(db, rows)
    items = [_to_read(row, chat_map, image_map, user_map) for row in rows]
    pending_region_ip_count = _count_pending_region_ips(base_query)
    return ModelCallListRead(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        summary=summary,
        pending_region_ip_count=pending_region_ip_count,
    )


@router.get("/export", dependencies=[Depends(require_admin)])
def export_model_calls_csv(
    status: ModelCallStatus | None = Query(default=None),
    source: ModelCallSource | None = Query(default=None),
    model_kind: str | None = Query(default=None, max_length=16),
    provider_id: int | None = Query(default=None),
    model_id: int | None = Query(default=None),
    model_name: str | None = Query(default=None, max_length=256),
    user_id: int | None = Query(default=None),
    is_stream: bool | None = Query(default=None),
    reasoning_effort: str | None = Query(default=None, max_length=24),
    client_ip: str | None = Query(default=None, max_length=45),
    document_id: int | None = Query(default=None),
    started_at: datetime | None = Query(default=None),
    ended_at: datetime | None = Query(default=None),
    keyword: str | None = Query(default=None, max_length=128),
    sort_by: SortField = Query(default="started_at"),
    sort_order: SortOrder = Query(default="desc"),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    query = _apply_filters(
        db.query(ModelCallRecord),
        status=status,
        source=source,
        model_kind=model_kind,
        provider_id=provider_id,
        model_id=model_id,
        model_name=model_name,
        user_id=user_id,
        is_stream=is_stream,
        reasoning_effort=reasoning_effort,
        client_ip=client_ip,
        document_id=document_id,
        started_at=started_at,
        ended_at=ended_at,
        keyword=keyword,
    )
    rows = query.order_by(*_sort_clause(sort_by, sort_order)).limit(_MAX_EXPORT_ROWS).all()
    chat_map, image_map, user_map = _fallback_maps(db, rows)
    items = [_to_read(row, chat_map, image_map, user_map) for row in rows]

    buffer = io.StringIO()
    buffer.write("\ufeff")
    writer = csv.writer(buffer)
    writer.writerow([
        "ID",
        "开始时间（UTC+8）",
        "用户",
        "账号",
        "模型ID",
        "模型名称",
        "供应商",
        "模型类别",
        "推理强度",
        "业务来源",
        "请求端点",
        "请求方式",
        "状态",
        "HTTP状态码",
        "客户端IP",
        "IP地区",
        "输入Token",
        "输出Token",
        "缓存读取Token",
        "缓存写入Token",
        "思考Token",
        "首字延迟(ms)",
        "总耗时(ms)",
        "输出TPS(tok/s)",
        "重试次数",
        "轮次",
        "文档ID",
        "文档标题",
        "任务ID",
        "请求ID",
        "错误信息",
    ])
    for item in items:
        writer.writerow([
            item.id,
            _csv_safe(item.started_at.astimezone(BEIJING).isoformat(timespec="seconds")),
            _csv_safe(item.user_display_name or item.username),
            _csv_safe(item.username),
            _csv_safe(item.model_name),
            _csv_safe(item.model_display_name),
            _csv_safe(item.provider_name),
            "生图" if item.model_kind == "image" else "对话",
            _csv_safe(item.reasoning_effort),
            _csv_safe(_SOURCE_LABELS.get(item.source.value, item.source.value)),
            _csv_safe(item.endpoint),
            "流式" if item.is_stream else "非流式",
            _csv_safe(_STATUS_LABELS.get(item.status.value, item.status.value)),
            item.http_status if item.http_status is not None else "",
            _csv_safe(item.client_ip),
            _csv_safe(item.ip_region),
            item.input_tokens if item.input_tokens is not None else "",
            item.output_tokens if item.output_tokens is not None else "",
            item.cache_read_tokens if item.cache_read_tokens is not None else "",
            item.cache_write_tokens if item.cache_write_tokens is not None else "",
            item.reasoning_tokens if item.reasoning_tokens is not None else "",
            item.first_token_ms if item.first_token_ms is not None else "",
            item.duration_ms if item.duration_ms is not None else "",
            item.output_tps if item.output_tps is not None else "",
            item.attempt,
            item.turn if item.turn is not None else "",
            item.document_id if item.document_id is not None else "",
            _csv_safe(item.document_title),
            _csv_safe(item.source_id),
            _csv_safe(item.request_id),
            _csv_safe(item.error_message),
        ])

    filename = f"model-calls-{datetime.now(BEIJING):%Y%m%d-%H%M%S}.csv"
    data = buffer.getvalue().encode("utf-8")
    return StreamingResponse(
        iter([data]),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
        },
    )


@router.post("/cleanup-stale", response_model=CleanupStaleModelCallsResponse, dependencies=[Depends(require_admin)])
def cleanup_stale_model_calls(
    db: Session = Depends(get_db),
) -> CleanupStaleModelCallsResponse:
    """Reconcile stale RUNNING model call rows whose parent jobs finished or expired."""
    from app.services.model_call_accounting import recover_stale_model_call_records

    result = recover_stale_model_call_records(db, unleased_grace_seconds=60)
    return CleanupStaleModelCallsResponse(
        recovered_count=result.recovered_count,
        completed_count=result.completed_count,
        abandoned_count=result.abandoned_count,
        remaining_running_count=result.remaining_running_count,
    )


@router.post("/resolve-regions", response_model=ResolveRegionsResponse, dependencies=[Depends(require_admin)])
async def resolve_model_call_regions(
    payload: ResolveRegionsRequest | None = None,
    db: Session = Depends(get_db),
) -> ResolveRegionsResponse:
    requested = [normalize_ip(ip) for ip in (payload.ips if payload else [])]
    targets = [ip for ip in requested if ip]
    if not targets:
        pending_rows = (
            db.query(ModelCallRecord.client_ip)
            .filter(ModelCallRecord.client_ip != "", ModelCallRecord.ip_region == "")
            .order_by(ModelCallRecord.id.desc())
            .limit(300)
            .all()
        )
        seen: set[str] = set()
        for (raw_ip,) in pending_rows:
            norm = normalize_ip(str(raw_ip or ""))
            if norm and norm not in seen:
                seen.add(norm)
                targets.append(norm)
                if len(targets) >= 30:
                    break

    resolved = await resolve_ip_regions_batch(targets, limit=30)
    updated_records = 0
    if resolved:
        for ip, region in resolved.items():
            updated = (
                db.query(ModelCallRecord)
                .filter(ModelCallRecord.client_ip == ip, ModelCallRecord.ip_region == "")
                .update({"ip_region": region[:128]}, synchronize_session=False)
            )
            updated_records += int(updated or 0)
        db.commit()

    remaining = _count_pending_region_ips(db.query(ModelCallRecord))
    return ResolveRegionsResponse(
        resolved=resolved,
        updated_records=updated_records,
        remaining_pending_ips=remaining,
    )


@router.get("/{record_id}", response_model=ModelCallRecordRead, dependencies=[Depends(require_admin)])
def get_model_call(record_id: int, db: Session = Depends(get_db)) -> ModelCallRecordRead:
    row = db.get(ModelCallRecord, record_id)
    if row is None:
        raise HTTPException(status_code=404, detail="请求记录不存在")
    chat_map, image_map, user_map = _fallback_maps(db, [row])
    return _to_read(row, chat_map, image_map, user_map)
