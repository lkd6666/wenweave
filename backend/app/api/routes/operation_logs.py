from __future__ import annotations

import json
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.config import get_settings
from app.core.crypto import encrypt_secret
from app.db.datetime import database_clock_to_utc, utc_to_database_clock
from app.db.session import get_db
from app.models.client_ip_settings import ClientIpSettings
from app.models.operation_log import OperationLog, OperationLogStatus
from app.models.user import User
from app.schemas.operation_log import (
    ClientIpDiagnosticsRead,
    ClientIpSettingsRead,
    ClientIpSettingsUpdate,
    OperationLogListRead,
    OperationLogRead,
)
from app.services.operation_logs import (
    diagnose_client_ip,
    get_client_ip_settings_row,
    refresh_client_ip_policy,
    parse_trusted_client_ip_headers,
    parse_trusted_proxy_cidrs,
)


router = APIRouter(prefix="/api/operation-logs", tags=["operation-logs"])


def _to_read(item: OperationLog, db: Session) -> OperationLogRead:
    try:
        details = json.loads(item.details_json or "{}")
    except json.JSONDecodeError:
        details = {}
    return OperationLogRead(
        id=item.id,
        actor_user_id=item.actor_user_id,
        actor_username=item.actor_username,
        actor_display_name=item.actor_display_name,
        action=item.action,
        resource_type=item.resource_type,
        resource_id=item.resource_id,
        resource_name=item.resource_name,
        document_id=item.document_id,
        session_id=item.session_id,
        status=item.status,
        summary=item.summary,
        error_summary=item.error_summary,
        details=details if isinstance(details, dict) else {},
        request_id=item.request_id,
        client_ip=item.client_ip,
        user_agent=item.user_agent,
        created_at=database_clock_to_utc(item.created_at, db),
    )


@router.get("", response_model=OperationLogListRead, dependencies=[Depends(require_admin)])
def list_operation_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    actor_user_id: int | None = Query(default=None),
    action: str | None = Query(default=None, max_length=128),
    resource_type: str | None = Query(default=None, max_length=64),
    document_id: int | None = Query(default=None),
    status: OperationLogStatus | None = Query(default=None),
    client_ip: str | None = Query(default=None, max_length=45),
    started_at: datetime | None = Query(default=None),
    ended_at: datetime | None = Query(default=None),
    keyword: str | None = Query(default=None, max_length=128),
    db: Session = Depends(get_db),
) -> OperationLogListRead:
    query = db.query(OperationLog)
    if actor_user_id is not None:
        query = query.filter(OperationLog.actor_user_id == actor_user_id)
    if action:
        query = query.filter(OperationLog.action == action.strip())
    if resource_type:
        query = query.filter(OperationLog.resource_type == resource_type.strip())
    if document_id is not None:
        query = query.filter(OperationLog.document_id == document_id)
    if status is not None:
        query = query.filter(OperationLog.status == status)
    if client_ip and client_ip.strip():
        query = query.filter(OperationLog.client_ip == client_ip.strip())
    if started_at is not None:
        query = query.filter(OperationLog.created_at >= utc_to_database_clock(started_at, db))
    if ended_at is not None:
        query = query.filter(OperationLog.created_at <= utc_to_database_clock(ended_at, db))
    if keyword and keyword.strip():
        escaped = keyword.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{escaped}%"
        query = query.filter(
            or_(
                OperationLog.actor_username.ilike(pattern, escape="\\"),
                OperationLog.actor_display_name.ilike(pattern, escape="\\"),
                OperationLog.resource_name.ilike(pattern, escape="\\"),
                OperationLog.summary.ilike(pattern, escape="\\"),
            )
        )
    total = query.count()
    items = (
        query.order_by(OperationLog.created_at.desc(), OperationLog.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return OperationLogListRead(items=[_to_read(item, db) for item in items], total=total, page=page, page_size=page_size)


def _ip_settings_read(row: ClientIpSettings | None, db: Session) -> ClientIpSettingsRead:
    env = get_settings()
    override_enabled = bool(row.override_enabled) if row is not None else False
    db_mode = "cdn" if (row is not None and str(getattr(row, "client_ip_mode", "proxy") or "").strip().lower() == "cdn") else "proxy"
    db_cidrs = row.trusted_proxy_cidrs if row is not None else ""
    db_cdn_cidrs = str(getattr(row, "trusted_cdn_proxies", "") or "") if row is not None else ""
    db_headers = row.trusted_client_ip_headers if row is not None else ""
    db_hops = int(row.trusted_proxy_hops or 0) if row is not None else 0
    db_xff = (
        "leftmost"
        if (row is not None and str(getattr(row, "xff_fallback", "right_untrusted") or "").strip().lower() == "leftmost")
        else "right_untrusted"
    )
    db_token_configured = bool(row is not None and str(getattr(row, "cdn_origin_verify_token_encrypted", "") or "").strip())
    env_mode = "cdn" if str(getattr(env, "CLIENT_IP_MODE", "proxy") or "").strip().lower() == "cdn" else "proxy"
    env_cdn_cidrs = str(getattr(env, "TRUSTED_CDN_PROXIES", "") or "")
    env_xff = (
        "leftmost"
        if str(getattr(env, "CLIENT_IP_XFF_FALLBACK", "right_untrusted") or "").strip().lower() == "leftmost"
        else "right_untrusted"
    )
    env_token_configured = bool(str(getattr(env, "CDN_ORIGIN_VERIFY_TOKEN", "") or "").strip())
    if override_enabled:
        eff_source = "database"
        eff_mode = db_mode
        eff_cidrs = parse_trusted_proxy_cidrs(db_cidrs, strict=False)
        eff_cdn_cidrs = parse_trusted_proxy_cidrs(db_cdn_cidrs, strict=False)
        eff_headers = parse_trusted_client_ip_headers(db_headers, strict=False)
        eff_hops = max(0, min(10, db_hops))
        eff_xff = db_xff
        eff_token_configured = db_token_configured
    else:
        eff_source = "env"
        eff_mode = env_mode
        eff_cidrs = env.trusted_proxy_cidrs_list
        eff_cdn_cidrs = parse_trusted_proxy_cidrs(env_cdn_cidrs, strict=False)
        eff_headers = parse_trusted_client_ip_headers(env.TRUSTED_CLIENT_IP_HEADERS, strict=False)
        eff_hops = max(0, min(10, int(env.TRUSTED_PROXY_HOPS or 0)))
        eff_xff = env_xff
        eff_token_configured = env_token_configured
    return ClientIpSettingsRead(
        override_enabled=override_enabled,
        client_ip_mode=db_mode,
        trusted_proxy_cidrs=db_cidrs,
        trusted_client_ip_headers=db_headers,
        trusted_proxy_hops=db_hops,
        xff_fallback=db_xff,
        trusted_cdn_proxies=db_cdn_cidrs,
        cdn_origin_verify_configured=db_token_configured,
        env_client_ip_mode=env_mode,
        env_trusted_proxy_cidrs=env.TRUSTED_PROXY_CIDRS,
        env_trusted_client_ip_headers=env.TRUSTED_CLIENT_IP_HEADERS,
        env_trusted_proxy_hops=int(env.TRUSTED_PROXY_HOPS or 0),
        env_xff_fallback=env_xff,
        env_trusted_cdn_proxies=env_cdn_cidrs,
        env_cdn_origin_verify_configured=env_token_configured,
        effective_source=eff_source,
        effective_client_ip_mode=eff_mode,
        effective_trusted_proxy_cidrs=eff_cidrs,
        effective_trusted_client_ip_headers=eff_headers,
        effective_trusted_proxy_hops=eff_hops,
        effective_xff_fallback=eff_xff,
        effective_trusted_cdn_proxies=eff_cdn_cidrs,
        effective_cdn_origin_verify_configured=eff_token_configured,
        updated_at=database_clock_to_utc(row.updated_at, db) if row is not None and row.updated_at is not None else None,
    )


@router.get("/ip-settings", response_model=ClientIpSettingsRead, dependencies=[Depends(require_admin)])
def get_client_ip_settings(db: Session = Depends(get_db)) -> ClientIpSettingsRead:
    return _ip_settings_read(get_client_ip_settings_row(db), db)


@router.put("/ip-settings", response_model=ClientIpSettingsRead)
def update_client_ip_settings(
    payload: ClientIpSettingsUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ClientIpSettingsRead:
    try:
        cidrs = parse_trusted_proxy_cidrs(payload.trusted_proxy_cidrs, strict=True)
        cdn_cidrs = parse_trusted_proxy_cidrs(payload.trusted_cdn_proxies, strict=True)
        headers = parse_trusted_client_ip_headers(payload.trusted_client_ip_headers, strict=True)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    new_token = (payload.cdn_origin_verify_token or "").strip() if payload.cdn_origin_verify_token is not None else ""
    if new_token and len(new_token) < 16:
        raise HTTPException(status_code=422, detail="私有回源验证密钥长度至少需要 16 个字符（建议 32 位以上随机值）")
    row = get_client_ip_settings_row(db)
    if row is None:
        row = ClientIpSettings(id=1)
        db.add(row)
    row.override_enabled = bool(payload.override_enabled)
    row.client_ip_mode = "cdn" if payload.client_ip_mode == "cdn" else "proxy"
    row.trusted_proxy_cidrs = ",".join(cidrs)
    row.trusted_cdn_proxies = ",".join(cdn_cidrs)
    row.trusted_client_ip_headers = ",".join(headers)
    row.trusted_proxy_hops = int(payload.trusted_proxy_hops)
    row.xff_fallback = "leftmost" if payload.xff_fallback == "leftmost" else "right_untrusted"
    if payload.clear_cdn_origin_verify_token:
        row.cdn_origin_verify_token_encrypted = ""
    elif new_token:
        row.cdn_origin_verify_token_encrypted = encrypt_secret(new_token)
    row.updated_by_id = admin.id
    db.commit()
    db.refresh(row)
    result = _ip_settings_read(row, db)
    refresh_client_ip_policy(force=True)
    return result


@router.get("/ip-diagnostics", response_model=ClientIpDiagnosticsRead, dependencies=[Depends(require_admin)])
def get_client_ip_diagnostics(request: Request) -> ClientIpDiagnosticsRead:
    return ClientIpDiagnosticsRead(**diagnose_client_ip(request, cached_only=True))


@router.get("/{log_id}", response_model=OperationLogRead, dependencies=[Depends(require_admin)])
def get_operation_log(log_id: int, db: Session = Depends(get_db)) -> OperationLogRead:
    item = db.get(OperationLog, log_id)
    if not item:
        raise HTTPException(status_code=404, detail="操作日志不存在")
    return _to_read(item, db)
