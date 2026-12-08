from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from app.models.operation_log import OperationLogStatus


class OperationLogRead(BaseModel):
    id: int
    actor_user_id: int | None
    actor_username: str
    actor_display_name: str
    action: str
    resource_type: str
    resource_id: str
    resource_name: str
    document_id: int | None
    session_id: int | None
    status: OperationLogStatus
    summary: str
    error_summary: str
    details: dict[str, Any] = Field(default_factory=dict)
    request_id: str
    client_ip: str
    user_agent: str
    created_at: datetime


class OperationLogListRead(BaseModel):
    items: list[OperationLogRead]
    total: int
    page: int
    page_size: int


class ClientIpSettingsRead(BaseModel):
    override_enabled: bool
    client_ip_mode: str = "proxy"
    trusted_proxy_cidrs: str
    trusted_client_ip_headers: str
    trusted_proxy_hops: int
    xff_fallback: str = "right_untrusted"
    trusted_cdn_proxies: str = ""
    cdn_origin_verify_configured: bool = False
    env_client_ip_mode: str = "proxy"
    env_trusted_proxy_cidrs: str
    env_trusted_client_ip_headers: str
    env_trusted_proxy_hops: int
    env_xff_fallback: str = "right_untrusted"
    env_trusted_cdn_proxies: str = ""
    env_cdn_origin_verify_configured: bool = False
    effective_source: str
    effective_client_ip_mode: str = "proxy"
    effective_trusted_proxy_cidrs: list[str]
    effective_trusted_client_ip_headers: list[str]
    effective_trusted_proxy_hops: int
    effective_xff_fallback: str = "right_untrusted"
    effective_trusted_cdn_proxies: list[str] = Field(default_factory=list)
    effective_cdn_origin_verify_configured: bool = False
    updated_at: datetime | None = None


class ClientIpSettingsUpdate(BaseModel):
    override_enabled: bool = True
    client_ip_mode: str = Field(default="proxy", pattern="^(proxy|cdn)$")
    trusted_proxy_cidrs: str = Field(default="", max_length=2048)
    trusted_client_ip_headers: str = Field(default="", max_length=512)
    trusted_proxy_hops: int = Field(default=0, ge=0, le=10)
    xff_fallback: str = Field(default="right_untrusted", pattern="^(right_untrusted|leftmost)$")
    trusted_cdn_proxies: str = Field(default="", max_length=2048)
    cdn_origin_verify_token: str | None = Field(default=None, max_length=512)
    clear_cdn_origin_verify_token: bool = False


class ClientIpDiagnosticsRead(BaseModel):
    peer_ip: str
    peer_trusted: bool
    resolved_ip: str
    matched_source: str
    effective_source: str
    effective_client_ip_mode: str = "proxy"
    effective_trusted_proxy_cidrs: list[str]
    effective_trusted_client_ip_headers: list[str]
    effective_trusted_proxy_hops: int
    effective_xff_fallback: str = "right_untrusted"
    effective_trusted_cdn_proxies: list[str] = Field(default_factory=list)
    effective_cdn_origin_verify_configured: bool = False
    cdn_origin_verify_present: bool = False
    cdn_origin_verify_matched: bool = False
    headers: dict[str, str]
    suggestions: list[str] = Field(default_factory=list)
