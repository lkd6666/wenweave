"""Shared, privacy-safe operation auditing helpers."""
from __future__ import annotations

import hmac
import ipaddress
import json
import logging
import re
import threading
import time
from contextlib import closing
from contextvars import ContextVar, Token
from dataclasses import dataclass, replace
from typing import Any, Iterable
from urllib.parse import parse_qs

from fastapi import Request
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.config import get_settings
from app.core.crypto import decrypt_secret
from app.core.security import decode_bearer_token, decode_refresh_token
from app.db.session import SessionLocal
from app.models.ai_model import AIModel
from app.models.ai_provider import AIProvider
from app.models.chat_session import ChatSession
from app.models.client_ip_settings import ClientIpSettings
from app.models.document import Document
from app.models.document_group import DocumentGroup
from app.models.gzh_theme import GzhTheme
from app.models.operation_log import OperationLog, OperationLogStatus
from app.models.template_library import TemplateCategory, TemplateLibraryItem
from app.models.user import User
from app.models.user_group import UserGroup
from app.models.wechat_account import WeChatAccount


logger = logging.getLogger(__name__)

_operation_request_id: ContextVar[str] = ContextVar("operation_request_id", default="")

MAX_DETAIL_LENGTH = 256
MAX_SUMMARY_LENGTH = 1024
MAX_CLIENT_IP_LENGTH = 45
MAX_USER_AGENT_LENGTH = 512
SENSITIVE_KEY_PARTS = ("password", "secret", "token", "api_key", "html", "prompt", "message", "content")


@dataclass(frozen=True)
class AuditRoute:
    action: str
    resource_type: str
    document_id: int | None = None
    session_id: int | None = None
    resource_id: str = ""
    deferred_terminal: bool = False


@dataclass(frozen=True)
class OperationRequestMetadata:
    client_ip: str = ""
    user_agent: str = ""


@dataclass(frozen=True)
class AuditRequestContext:
    route: AuditRoute
    actor_user_id: int | None
    actor_username: str
    actor_display_name: str
    resource_name: str
    request_id: str
    details: dict[str, Any]
    client_ip: str
    user_agent: str


@dataclass(frozen=True)
class AuditActorSnapshot:
    user_id: int
    username: str
    display_name: str


_operation_request_metadata: ContextVar[OperationRequestMetadata] = ContextVar(
    "operation_request_metadata", default=OperationRequestMetadata()
)


def _normal_path(path: str) -> str:
    return path.rstrip("/") or "/"


def _document_id(path: str) -> int | None:
    match = re.match(r"^/api/documents/(\d+)(?:/|$)", path)
    return int(match.group(1)) if match else None


def _session_id(path: str) -> int | None:
    match = re.search(r"/chat-sessions/(\d+)(?:/|$)", path)
    return int(match.group(1)) if match else None


def _parse_ip(value: str | None) -> str:
    candidate = str(value or "").strip().strip('"')
    if not candidate or candidate.lower() == "unknown" or candidate.startswith("_"):
        return ""
    if candidate.startswith("[") and "]" in candidate:
        candidate = candidate[1:candidate.index("]")]
    elif candidate.count(":") == 1:
        host, port = candidate.rsplit(":", 1)
        if port.isdigit():
            candidate = host
    try:
        parsed = ipaddress.ip_address(candidate)
    except ValueError:
        return ""
    if isinstance(parsed, ipaddress.IPv6Address) and parsed.ipv4_mapped:
        return str(parsed.ipv4_mapped)
    return str(parsed)


_CLIENT_IP_POLICY_TTL_SECONDS = 10.0
_VALID_HEADER_NAME_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
_DISALLOWED_IP_HEADERS = frozenset({
    "host",
    "authorization",
    "cookie",
    "user-agent",
    "content-type",
    "content-length",
    "x-cdn-origin-verify",
})
_CDN_ORIGIN_VERIFY_HEADER = "x-cdn-origin-verify"
_DEFAULT_CDN_ONLY_HEADERS = ("ali-cdn-real-ip", "cf-connecting-ip")
_ALLOWED_CDN_ONLY_HEADERS = frozenset({
    "ali-cdn-real-ip",
    "cf-connecting-ip",
    "eo-connecting-ip",
    "true-client-ip",
})
_DIAGNOSTIC_IP_HEADERS = (
    "ali-cdn-real-ip",
    "cf-connecting-ip",
    "true-client-ip",
    "eo-connecting-ip",
    "x-real-ip",
    "x-forwarded-for",
    "x-original-forwarded-for",
)


@dataclass(frozen=True)
class _ClientIpPolicy:
    source: str
    mode: str
    proxy_cidrs: tuple[str, ...]
    cdn_cidrs: tuple[str, ...]
    headers: tuple[str, ...]
    hops: int
    xff_fallback: str
    verify_token: str


_client_ip_policy_lock = threading.Lock()
_client_ip_refresh_lock = threading.Lock()
# Cache only the DB override row (None when override is disabled or table unavailable)
# so runtime mutations to Settings (e.g. tests patching TRUSTED_PROXY_CIDRS) apply immediately.
_client_ip_policy_cache: tuple[float, _ClientIpPolicy | None] | None = None


def invalidate_client_ip_settings_cache() -> None:
    global _client_ip_policy_cache
    with _client_ip_refresh_lock, _client_ip_policy_lock:
        _client_ip_policy_cache = None


def parse_trusted_proxy_cidrs(raw: str, *, strict: bool = False) -> list[str]:
    result: list[str] = []
    seen: set[str] = set()
    for part in re.split(r"[,;\s]+", raw or ""):
        item = part.strip()
        if not item:
            continue
        try:
            network = ipaddress.ip_network(item, strict=False)
        except ValueError as exc:
            if strict:
                raise ValueError(f"无效的代理 IP/CIDR：{item}") from exc
            logger.warning("Ignoring invalid TRUSTED_PROXY_CIDRS entry: %s", item)
            continue
        if strict and network.prefixlen == 0:
            raise ValueError(f"出于安全原因，禁止将全网段 {item} 加入受信任代理")
        normalized = str(network)
        if normalized not in seen:
            seen.add(normalized)
            result.append(normalized)
    return result


def parse_trusted_client_ip_headers(raw: str, *, strict: bool = False) -> list[str]:
    result: list[str] = []
    seen: set[str] = set()
    for part in re.split(r"[,;\s]+", raw or ""):
        item = part.strip().lower()
        if not item:
            continue
        if not _VALID_HEADER_NAME_RE.fullmatch(item) or item in _DISALLOWED_IP_HEADERS:
            if strict:
                raise ValueError(f"无效的请求头名称：{part.strip()}")
            logger.warning("Ignoring invalid TRUSTED_CLIENT_IP_HEADERS entry: %s", part.strip())
            continue
        if item not in seen:
            seen.add(item)
            result.append(item)
    return result


def get_client_ip_settings_row(db: Session) -> ClientIpSettings | None:
    return db.get(ClientIpSettings, 1)


def _normalise_client_ip_mode(raw: str | None) -> str:
    return "cdn" if str(raw or "").strip().lower() == "cdn" else "proxy"


def _normalise_xff_fallback(raw: str | None) -> str:
    return "leftmost" if str(raw or "").strip().lower() == "leftmost" else "right_untrusted"


def _decrypt_optional_token(encrypted: str | None) -> str:
    raw = str(encrypted or "").strip()
    if not raw:
        return ""
    try:
        return str(decrypt_secret(raw) or "").strip()
    except Exception:
        logger.warning("Failed to decrypt stored CDN origin verify token")
        return ""


def _authoritative_cdn_headers(headers: Iterable[str]) -> tuple[str, ...]:
    selected = tuple(h for h in headers if h in _ALLOWED_CDN_ONLY_HEADERS)
    return selected or _DEFAULT_CDN_ONLY_HEADERS


def _env_client_ip_policy() -> _ClientIpPolicy:
    settings = get_settings()
    mode = _normalise_client_ip_mode(getattr(settings, "CLIENT_IP_MODE", "proxy"))
    proxy_cidrs = tuple(settings.trusted_proxy_cidrs_list)
    cdn_cidrs = tuple(parse_trusted_proxy_cidrs(str(getattr(settings, "TRUSTED_CDN_PROXIES", "") or ""), strict=False))
    headers = tuple(parse_trusted_client_ip_headers(settings.TRUSTED_CLIENT_IP_HEADERS, strict=False))
    hops = max(0, min(10, int(getattr(settings, "TRUSTED_PROXY_HOPS", 0) or 0)))
    xff_fallback = _normalise_xff_fallback(getattr(settings, "CLIENT_IP_XFF_FALLBACK", "right_untrusted"))
    verify_token = str(getattr(settings, "CDN_ORIGIN_VERIFY_TOKEN", "") or "").strip()
    return _ClientIpPolicy(
        source="env",
        mode=mode,
        proxy_cidrs=proxy_cidrs,
        cdn_cidrs=cdn_cidrs,
        headers=headers,
        hops=hops,
        xff_fallback=xff_fallback,
        verify_token=verify_token,
    )


def refresh_client_ip_policy(*, force: bool = False) -> None:
    """Refresh the process snapshot from a worker thread or a synchronous route."""
    global _client_ip_policy_cache
    with _client_ip_refresh_lock:
        with _client_ip_policy_lock:
            cached = _client_ip_policy_cache
        if not force and cached is not None and cached[0] > time.monotonic():
            return
        override = cached[1] if cached is not None else None
        try:
            with SessionLocal() as db:
                row = db.get(ClientIpSettings, 1)
                override = (
                    _ClientIpPolicy(
                        source="database",
                        mode=_normalise_client_ip_mode(getattr(row, "client_ip_mode", "proxy")),
                        proxy_cidrs=tuple(parse_trusted_proxy_cidrs(row.trusted_proxy_cidrs, strict=False)),
                        cdn_cidrs=tuple(parse_trusted_proxy_cidrs(getattr(row, "trusted_cdn_proxies", "") or "", strict=False)),
                        headers=tuple(parse_trusted_client_ip_headers(row.trusted_client_ip_headers, strict=False)),
                        hops=max(0, min(10, int(row.trusted_proxy_hops or 0))),
                        xff_fallback=_normalise_xff_fallback(getattr(row, "xff_fallback", "right_untrusted")),
                        verify_token=_decrypt_optional_token(getattr(row, "cdn_origin_verify_token_encrypted", "")),
                    )
                    if row is not None and row.override_enabled else None
                )
        except Exception:
            logger.warning("client_ip_policy_refresh_failed", exc_info=True)
        with _client_ip_policy_lock:
            _client_ip_policy_cache = (time.monotonic() + _CLIENT_IP_POLICY_TTL_SECONDS, override)


def _cached_client_ip_policy() -> _ClientIpPolicy:
    with _client_ip_policy_lock:
        cached = _client_ip_policy_cache
    return (cached[1] if cached else None) or _env_client_ip_policy()


def _trusted_proxy_networks(cidrs: Iterable[str] | None = None) -> tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...]:
    networks: list[ipaddress.IPv4Network | ipaddress.IPv6Network] = []
    for cidr in cidrs if cidrs is not None else get_settings().trusted_proxy_cidrs_list:
        try:
            networks.append(ipaddress.ip_network(cidr, strict=False))
        except ValueError:
            logger.warning("Ignoring invalid TRUSTED_PROXY_CIDRS entry: %s", cidr)
    return tuple(networks)


def _is_trusted_proxy(address: str, networks: Iterable[ipaddress.IPv4Network | ipaddress.IPv6Network]) -> bool:
    try:
        parsed = ipaddress.ip_address(address)
    except ValueError:
        return False
    return any(parsed.version == network.version and parsed in network for network in networks)


def _extract_header_ip(raw_value: str) -> str:
    for item in (raw_value or "").split(","):
        parsed = _parse_ip(item)
        if parsed:
            return parsed
    return ""


def _proxy_chain_client(
    addresses: list[str],
    peer: str,
    networks: Iterable[ipaddress.IPv4Network | ipaddress.IPv6Network],
    extra_hops: int = 0,
) -> tuple[str, str]:
    chain = [*addresses, peer]
    last_untrusted_index = -1
    for index in range(len(chain) - 1, -1, -1):
        if not _is_trusted_proxy(chain[index], networks):
            last_untrusted_index = index
            break
    if last_untrusted_index < 0:
        return peer, "peer(all_trusted)"
    remaining = chain[: last_untrusted_index + 1]
    hops = max(0, int(extra_hops or 0))
    if hops > 0 and len(remaining) > 1:
        skipped = min(hops, len(remaining) - 1)
        return remaining[len(remaining) - 1 - skipped], f"x-forwarded-for(hops={skipped})"
    if last_untrusted_index == len(chain) - 1:
        return peer, "peer"
    return remaining[-1], "x-forwarded-for"


def _resolve_client_ip_detail(
    request: Request,
    trusted_proxy_cidrs: Iterable[str] | None = None,
    *,
    trusted_client_ip_headers: Iterable[str] | None = None,
    trusted_proxy_hops: int | None = None,
    client_ip_mode: str | None = None,
    trusted_cdn_proxies: Iterable[str] | None = None,
    cdn_origin_verify_token: str | None = None,
    xff_fallback: str | None = None,
    cached_only: bool = False,
) -> dict[str, Any]:
    explicit = (
        trusted_proxy_cidrs is not None
        or trusted_client_ip_headers is not None
        or trusted_proxy_hops is not None
        or client_ip_mode is not None
        or trusted_cdn_proxies is not None
        or cdn_origin_verify_token is not None
        or xff_fallback is not None
    )
    if explicit:
        policy = _ClientIpPolicy(
            source="explicit",
            mode=_normalise_client_ip_mode(client_ip_mode),
            proxy_cidrs=tuple(item.strip() for item in (trusted_proxy_cidrs or ()) if str(item).strip()),
            cdn_cidrs=tuple(item.strip() for item in (trusted_cdn_proxies or ()) if str(item).strip()),
            headers=tuple(
                parse_trusted_client_ip_headers(
                    ",".join(str(item) for item in (trusted_client_ip_headers or ())),
                    strict=False,
                )
            ),
            hops=max(0, min(10, int(trusted_proxy_hops or 0))),
            xff_fallback=_normalise_xff_fallback(xff_fallback),
            verify_token=str(cdn_origin_verify_token or "").strip(),
        )
    else:
        if not cached_only:
            refresh_client_ip_policy()
        policy = _cached_client_ip_policy()

    provided_verify = request.headers.get(_CDN_ORIGIN_VERIFY_HEADER, "").strip()
    verify_present = bool(provided_verify)
    verify_matched = bool(
        policy.verify_token and provided_verify and hmac.compare_digest(policy.verify_token, provided_verify)
    )
    base_detail: dict[str, Any] = {
        "effective_source": policy.source,
        "effective_client_ip_mode": policy.mode,
        "effective_trusted_proxy_cidrs": list(policy.proxy_cidrs),
        "effective_trusted_cdn_proxies": list(policy.cdn_cidrs),
        "effective_trusted_client_ip_headers": list(
            _authoritative_cdn_headers(policy.headers) if policy.mode == "cdn" else policy.headers
        ),
        "effective_trusted_proxy_hops": policy.hops,
        "effective_xff_fallback": policy.xff_fallback,
        "effective_cdn_origin_verify_configured": bool(policy.verify_token),
        "cdn_origin_verify_present": verify_present,
        "cdn_origin_verify_matched": verify_matched,
    }

    peer = _parse_ip(request.client.host if request.client else "")
    if not peer:
        return {**base_detail, "peer_ip": "", "peer_trusted": False, "resolved_ip": "", "matched_source": "empty"}

    # Direct-CDN mode (mirrors xuankenew SecurityRequest CLIENT_IP_MODE=cdn):
    # verify via official CDN origin CIDRs or static X-CDN-Origin-Verify header,
    # and accept ONLY authoritative CDN client IP headers (never generic X-Real-IP / XFF).
    if policy.mode == "cdn":
        cdn_networks = _trusted_proxy_networks(policy.cdn_cidrs)
        cdn_trusted = bool((cdn_networks and _is_trusted_proxy(peer, cdn_networks)) or verify_matched)
        if not cdn_trusted:
            return {
                **base_detail,
                "peer_ip": peer,
                "peer_trusted": False,
                "resolved_ip": peer,
                "matched_source": "peer(untrusted_cdn)",
            }
        for header_name in _authoritative_cdn_headers(policy.headers):
            candidate = _extract_header_ip(request.headers.get(header_name, ""))
            if candidate:
                suffix = "(origin_verify)" if verify_matched else "(cdn_cidr)"
                return {
                    **base_detail,
                    "peer_ip": peer,
                    "peer_trusted": True,
                    "resolved_ip": candidate,
                    "matched_source": f"header:{header_name}{suffix}",
                }
        return {
            **base_detail,
            "peer_ip": peer,
            "peer_trusted": True,
            "resolved_ip": peer,
            "matched_source": "peer(cdn_header_missing)",
        }

    # Reverse-proxy mode (default, e.g. DCDN -> SafeLine WAF -> Nginx -> Uvicorn).
    proxy_networks = _trusted_proxy_networks(policy.proxy_cidrs)
    proxy_trusted = bool(proxy_networks and _is_trusted_proxy(peer, proxy_networks))
    if not proxy_trusted:
        # Even when peer is outside TRUSTED_PROXY_CIDRS (e.g. DCDN direct pull or
        # Uvicorn --proxy-headers rewriting client.host to the DCDN node IP), a
        # matching static X-CDN-Origin-Verify secret authorizes authoritative CDN headers.
        if verify_matched:
            for header_name in _authoritative_cdn_headers(policy.headers):
                candidate = _extract_header_ip(request.headers.get(header_name, ""))
                if candidate:
                    return {
                        **base_detail,
                        "peer_ip": peer,
                        "peer_trusted": True,
                        "resolved_ip": candidate,
                        "matched_source": f"header:{header_name}(origin_verify)",
                    }
            return {
                **base_detail,
                "peer_ip": peer,
                "peer_trusted": True,
                "resolved_ip": peer,
                "matched_source": "peer(cdn_header_missing)",
            }
        return {
            **base_detail,
            "peer_ip": peer,
            "peer_trusted": False,
            "resolved_ip": peer,
            "matched_source": "peer(untrusted)",
        }

    for header_name in policy.headers:
        candidate = _extract_header_ip(request.headers.get(header_name, ""))
        if candidate:
            return {
                **base_detail,
                "peer_ip": peer,
                "peer_trusted": True,
                "resolved_ip": candidate,
                "matched_source": f"header:{header_name}",
            }

    forwarded_for = [_parse_ip(item) for item in request.headers.get("x-forwarded-for", "").split(",")]
    forwarded_for = [item for item in forwarded_for if item]
    if policy.xff_fallback == "leftmost" and forwarded_for:
        return {
            **base_detail,
            "peer_ip": peer,
            "peer_trusted": True,
            "resolved_ip": forwarded_for[0],
            "matched_source": "x-forwarded-for(leftmost)",
        }
    resolved, matched_source = _proxy_chain_client(forwarded_for, peer, proxy_networks, extra_hops=policy.hops)
    return {
        **base_detail,
        "peer_ip": peer,
        "peer_trusted": True,
        "resolved_ip": resolved,
        "matched_source": matched_source,
    }


def resolve_client_ip(
    request: Request,
    trusted_proxy_cidrs: Iterable[str] | None = None,
    *,
    trusted_client_ip_headers: Iterable[str] | None = None,
    trusted_proxy_hops: int | None = None,
    client_ip_mode: str | None = None,
    trusted_cdn_proxies: Iterable[str] | None = None,
    cdn_origin_verify_token: str | None = None,
    xff_fallback: str | None = None,
    cached_only: bool = False,
) -> str:
    """Resolve the user IP without trusting attacker-controlled proxy headers."""
    return str(
        _resolve_client_ip_detail(
            request,
            trusted_proxy_cidrs,
            trusted_client_ip_headers=trusted_client_ip_headers,
            trusted_proxy_hops=trusted_proxy_hops,
            client_ip_mode=client_ip_mode,
            trusted_cdn_proxies=trusted_cdn_proxies,
            cdn_origin_verify_token=cdn_origin_verify_token,
            xff_fallback=xff_fallback,
            cached_only=cached_only,
        )["resolved_ip"]
    )


def diagnose_client_ip(request: Request, *, cached_only: bool = False) -> dict[str, Any]:
    """Inspect proxy headers seen by the server for live administrator troubleshooting."""
    detail = _resolve_client_ip_detail(request, cached_only=cached_only)
    headers = {name: request.headers.get(name, "").strip() for name in _DIAGNOSTIC_IP_HEADERS}
    suggestions: list[str] = []
    peer_ip = detail["peer_ip"]
    resolved_ip = detail["resolved_ip"]
    xff_ips = [item for item in (_parse_ip(part) for part in headers.get("x-forwarded-for", "").split(",")) if item]
    public_xff = []
    for item in xff_ips:
        try:
            if ipaddress.ip_address(item).is_global:
                public_xff.append(item)
        except ValueError:
            pass
    peer_is_public = False
    if peer_ip:
        try:
            peer_is_public = ipaddress.ip_address(peer_ip).is_global
        except ValueError:
            peer_is_public = False

    if detail["cdn_origin_verify_present"] and not detail["cdn_origin_verify_matched"]:
        suggestions.append(
            "请求携带了 X-CDN-Origin-Verify 头，但与当前配置的 CDN_ORIGIN_VERIFY_TOKEN 不一致（或后端尚未配置该密钥），请核对 DCDN 回源请求头设置。"
        )

    if peer_ip and not detail["peer_trusted"]:
        if detail["effective_client_ip_mode"] == "cdn":
            suggestions.append(
                f"当前为 CDN 直连模式，但来源 IP（{peer_ip}）未命中 TRUSTED_CDN_PROXIES 且未通过 X-CDN-Origin-Verify 校验。建议配置 32 位以上随机密钥到 CDN_ORIGIN_VERIFY_TOKEN 并在 DCDN 添加回源头 X-CDN-Origin-Verify（免维护 CIDR）。"
            )
        elif peer_is_public and (not public_xff or public_xff[-1] == peer_ip):
            suggestions.append(
                f"直连来源 IP 是公网地址（{peer_ip}），很可能是 Uvicorn 启动命令缺少 --no-proxy-headers（导致 Uvicorn 把 127.0.0.1 改写成了 DCDN 节点 IP），或 DCDN 直接回源。请给 Uvicorn 加上 --no-proxy-headers；或配置私有回源头 X-CDN-Origin-Verify / 切换为 cdn 模式。"
            )
        else:
            suggestions.append(
                f"当前直连来源 IP（{peer_ip}）未命中受信任代理网段，后端已忽略所有转发头。请将 Nginx/雷池所在地址或网段（如 127.0.0.1/32,172.16.0.0/12）加入受信任代理。"
            )

    ali_ip = _extract_header_ip(headers.get("ali-cdn-real-ip", ""))
    cf_ip = _extract_header_ip(headers.get("cf-connecting-ip", ""))
    if ali_ip and ali_ip != resolved_ip:
        suggestions.append(
            f"检测到阿里云 DCDN 请求头 Ali-CDN-Real-IP = {ali_ip}（与当前解析结果 {resolved_ip or '空'} 不同），请确保来源已通过信任校验并将 Ali-CDN-Real-IP 置于受信任真实 IP 头首位。"
        )
    elif cf_ip and cf_ip != resolved_ip:
        suggestions.append(
            f"检测到 Cloudflare 请求头 CF-Connecting-IP = {cf_ip}（与当前解析结果 {resolved_ip or '空'} 不同），建议将 CF-Connecting-IP 加入受信任真实 IP 头。"
        )

    if detail["effective_client_ip_mode"] == "cdn" and detail["peer_trusted"] and not ali_ip and not cf_ip:
        suggestions.append(
            "CDN 直连模式已验证来源，但未收到 Ali-CDN-Real-IP / CF-Connecting-IP。请检查 Nginx 是否透传 proxy_set_header Ali-CDN-Real-IP $http_ali_cdn_real_ip; 及雷池是否保留该头。"
        )
    elif len(public_xff) >= 2 and detail["effective_trusted_proxy_hops"] == 0 and detail["effective_xff_fallback"] != "leftmost" and not ali_ip:
        suggestions.append(
            f"X-Forwarded-For 含多个公网 IP（{', '.join(public_xff)}）且未收到 Ali-CDN-Real-IP。若最右侧为 DCDN 回源节点，可将「额外跳过 CDN 跳数」设为 1，或将 XFF 回退策略设为「最左侧有效 IP」。"
        )
    elif detail["peer_trusted"] and not ali_ip and len(public_xff) <= 1 and headers.get("x-forwarded-for"):
        suggestions.append(
            "当前未收到 Ali-CDN-Real-IP 且 X-Forwarded-For 仅含单个公网 IP。若该 IP 仍为 DCDN 节点，请检查宝塔 Nginx 是否透传 Ali-CDN-Real-IP 以及雷池 WAF「源 IP 获取方式」（需从 Header 读取并透传，勿覆盖）。"
        )
    if not suggestions:
        suggestions.append("当前代理头解析链路正常；请确认源站防火墙/雷池已限制仅允许 DCDN 回源，避免绕过 CDN 伪造请求头。")
    return {
        **detail,
        "headers": headers,
        "suggestions": suggestions,
    }


def request_metadata(request: Request) -> OperationRequestMetadata:
    user_agent = re.sub(r"\s+", " ", request.headers.get("user-agent", "")).strip()
    return OperationRequestMetadata(
        client_ip=resolve_client_ip(request, cached_only=True),
        user_agent=_safe_text(user_agent, MAX_USER_AGENT_LENGTH),
    )


def classify_operation(method: str, raw_path: str) -> AuditRoute | None:
    """Translate mutating routes into stable audit action codes.

    The fallback intentionally covers newly-added business mutation endpoints,
    while known read-only POST helpers are excluded below.
    """
    if method not in {"POST", "PUT", "PATCH", "DELETE"}:
        return None
    path = _normal_path(raw_path)
    if (
        path in {"/api/compliance/check", "/api/layout-references/preview"}
        or path.endswith("/chat-context/preview")
        or "/compliance-checks/" in path
    ):
        return None
    document_id = _document_id(path)
    session_id = _session_id(path)
    # These operations persist one final result themselves. The middleware
    # records only their rejected/failed requests so a 4xx is not invisible.
    if document_id is not None and re.match(r"^/api/documents/\d+/chat$", path):
        return AuditRoute("chat.run", "chat_run", document_id, resource_id=str(document_id), deferred_terminal=True)
    if document_id is not None and re.match(r"^/api/documents/\d+/wechat-drafts(?:/stream)?$", path):
        return AuditRoute("wechat.draft.push", "wechat_draft", document_id, resource_id=str(document_id), deferred_terminal=True)
    if document_id is not None and re.match(r"^/api/documents/\d+/chat-runs/[^/]+/cancel$", path):
        run_id = path.split("/")[-2]
        return AuditRoute("chat.run.cancel_request", "chat_run", document_id, resource_id=run_id, deferred_terminal=True)
    if path == "/api/model-calls/resolve-regions":
        return None
    if path == "/api/operation-logs/ip-settings":
        return AuditRoute("network.client_ip_settings.update", "system_settings")
    if path == "/api/concurrency/settings":
        return AuditRoute("concurrency.settings.update", "concurrency")
    if re.match(r"^/api/concurrency/groups/\d+$", path):
        return AuditRoute(
            "concurrency.group_rule.delete" if method == "DELETE" else "concurrency.group_rule.update",
            "user_group",
            resource_id=path.rsplit("/", 1)[-1],
        )
    if re.match(r"^/api/concurrency/users/\d+$", path):
        return AuditRoute(
            "concurrency.user_rule.delete" if method == "DELETE" else "concurrency.user_rule.update",
            "user",
            resource_id=path.rsplit("/", 1)[-1],
        )
    if re.match(r"^/api/concurrency/runtime/agent-runs/[^/]+/cancel$", path):
        return AuditRoute("concurrency.agent_run.cancel", "chat_run", resource_id=path.split("/")[-2])
    if re.match(r"^/api/concurrency/runtime/image-generations/[^/]+/cancel$", path):
        return AuditRoute("concurrency.image_generation.cancel", "image_generation", resource_id=path.split("/")[-2])
    if path == "/api/auth/login":
        return AuditRoute("auth.login", "account")
    if path == "/api/auth/refresh":
        return AuditRoute("auth.refresh", "account")
    if path == "/api/documents":
        return AuditRoute("document.create", "document")
    if path.startswith("/api/documents/link-imports"):
        path_parts = path.strip("/").split("/")
        resource_id = path_parts[3] if len(path_parts) > 3 else ""
        if path.endswith("/preview"):
            return AuditRoute("document.link_import.preview", "document_import")
        if path == "/api/documents/link-imports/capture-sessions":
            return AuditRoute("document.link_import.capture.create", "document_import")
        if re.match(r"^/api/documents/link-imports/capture-sessions/[^/]+/complete$", path):
            return AuditRoute(
                "document.link_import.capture.complete",
                "document_import",
                resource_id=path_parts[4],
            )
        if path.endswith("/complete"):
            return AuditRoute("document.link_import.complete", "document_import", resource_id=resource_id)
        return AuditRoute(
            "document.link_import.delete" if method == "DELETE" else "document.link_import.create",
            "document_import",
            resource_id=resource_id,
        )
    if path.startswith("/api/documents/imports"):
        action = "document.import.complete" if path.endswith("/complete") else "document.import.upload"
        return AuditRoute(action, "document_import", resource_id=path.rsplit("/", 1)[-1])
    if document_id is not None:
        if path.endswith("/shares"):
            action = "document.share.create"
        elif "/shares/" in path and path.endswith("/revoke"):
            action = "document.share.revoke"
        elif "/shares/" in path:
            action = "document.share.update"
        elif path.endswith("/content"):
            action = "document.content.update"
        elif path.endswith("/images"):
            action = "document.image.upload"
        elif path.endswith("/wechat-cover"):
            action = "document.wechat_cover.upload"
        elif path.endswith("/revert-last-ai-change"):
            action = "document.ai.revert"
        elif path.endswith("/revert-to-message"):
            action = "document.message.restore"
        elif "/versions/" in path and path.endswith("/restore"):
            action = "document.version.restore"
        elif "/versions/" in path and path.endswith("/copy"):
            action = "document.version.copy"
        elif "/chat-images" in path:
            action = "chat.image.delete" if method == "DELETE" else "chat.image.upload"
        elif "/chat-sessions/" in path:
            suffix = path.rsplit("/", 1)[-1]
            action = {
                "archive": "chat.session.archive",
                "restore": "chat.session.restore",
                "truncate": "chat.context.truncate",
                "restore-context": "chat.context.restore",
                "layout-reference": "chat.layout_reference.clear",
            }.get(suffix, "chat.session.update" if method == "PATCH" else "chat.session.create")
        elif path.endswith("/chat-sessions"):
            action = "chat.session.create"
        elif "/chat-context/compact" in path:
            action = "chat.context.compact"
        elif "/chat-runs/" in path and path.endswith("/cancel"):
            action = "chat.run.cancel_request"
        elif "/gzh-theme-proposals" in path:
            action = "theme.proposal.approve" if path.endswith("/approve") else "theme.proposal.create"
        elif method == "DELETE":
            action = "document.delete"
        elif method == "PATCH":
            action = "document.update"
        else:
            action = "document.update"
        return AuditRoute(action, "chat_session" if session_id else "document", document_id, session_id, str(session_id or document_id))

    if path == "/api/gzh-theme-assets":
        return AuditRoute("theme.reference_asset.upload", "theme_reference_asset")
    if path.startswith("/api/gzh-theme-generations"):
        resource_id = path.split("/")[3] if path.count("/") >= 3 else ""
        suffix = path.rsplit("/", 1)[-1]
        action = "theme.generation.create" if path == "/api/gzh-theme-generations" else {
            "cancel": "theme.generation.cancel",
            "save": "theme.generation.save",
        }.get(suffix, "theme.generation.update")
        return AuditRoute(action, "theme_generation", resource_id=resource_id)
    if path.startswith("/api/gzh-theme-versions"):
        resource_id = path.split("/")[3] if path.count("/") >= 3 else ""
        return AuditRoute("theme.version.publish" if path.endswith("/publish") else "theme.version.update", "theme_version", resource_id=resource_id)

    if path.startswith("/api/ai-providers/models/"):
        resource_id = path.rsplit("/", 1)[-1]
        verb = "delete" if method == "DELETE" else "update"
        return AuditRoute(f"ai_model.{verb}", "ai_model", resource_id=resource_id)
    if re.match(r"^/api/ai-providers/\d+/models(?:/bulk)?$", path):
        provider_id = path.split("/")[3]
        return AuditRoute("ai_model.bulk_create" if path.endswith("/bulk") else "ai_model.create", "ai_provider", resource_id=provider_id)

    if path == "/api/branding":
        return AuditRoute("branding.update", "branding")
    if path in {"/api/branding/logo", "/api/branding/favicon"}:
        asset = path.rsplit("/", 1)[-1]
        return AuditRoute(f"branding.{asset}.upload", "branding", resource_id=asset)
    if path in {"/api/branding/assets/logo", "/api/branding/assets/favicon"}:
        asset = path.rsplit("/", 1)[-1]
        return AuditRoute(f"branding.{asset}.delete", "branding", resource_id=asset)
    if path == "/api/article-typography-settings":
        return AuditRoute("typography_settings.update", "article_typography_settings", resource_id="1")

    mappings = (
        ("/api/document-groups", "document_group"),
        ("/api/users", "user"),
        ("/api/user-groups", "user_group"),
        ("/api/wechat-accounts", "wechat_account"),
        ("/api/ai-providers", "ai_provider"),
        ("/api/storage", "storage"),
        ("/api/gzh-themes", "theme"),
        ("/api/gzh-theme", "theme"),
        ("/api/template-library", "template"),
    )
    for prefix, resource_type in mappings:
        if path == prefix or path.startswith(prefix + "/"):
            verb = {"POST": "create", "PUT": "update", "PATCH": "update", "DELETE": "delete"}[method]
            if path.endswith("/test"):
                verb = "test"
            elif path.endswith("/discover-models"):
                verb = "discover"
            elif path.endswith("/publish"):
                verb = "publish"
            elif path.endswith("/archive"):
                verb = "archive"
            elif path.endswith("/cancel"):
                verb = "cancel"
            resource_id = path.rsplit("/", 1)[-1] if path != prefix else ""
            if resource_type == "user" and path.endswith("/change-password"):
                return AuditRoute("account.password.change", "account")
            return AuditRoute(f"{resource_type}.{verb}", resource_type, resource_id=resource_id)
    # Do not allow future business mutation routes to silently skip auditing.
    # Read-only POST helpers must be explicitly added to the exclusions above.
    return AuditRoute(f"api.{method.lower()}", "api_route", resource_id=path)


def _safe_text(value: object, limit: int = MAX_DETAIL_LENGTH) -> str:
    text = str(value or "").strip()
    return text[:limit]


def sanitize_details(value: Any) -> Any:
    if isinstance(value, dict):
        result: dict[str, Any] = {}
        for key, item in value.items():
            if any(part in key.lower() for part in SENSITIVE_KEY_PARTS):
                continue
            result[str(key)[:64]] = sanitize_details(item)
        return result
    if isinstance(value, list):
        return [sanitize_details(item) for item in value[:20]]
    if isinstance(value, (str, int, float, bool)) or value is None:
        return _safe_text(value) if isinstance(value, str) else value
    return _safe_text(value)


def _safe_request_details(request: Request) -> dict[str, Any]:
    """Use only short, explicit metadata fields; never retain request bodies."""
    content_type = request.headers.get("content-type", "").lower()
    content_length = request.headers.get("content-length", "0")
    try:
        if (
            "application/json" not in content_type
            and "application/x-www-form-urlencoded" not in content_type
        ) or int(content_length or 0) > 64 * 1024:
            return {}
    except ValueError:
        return {}
    raw_body = request._body if hasattr(request, "_body") else b""
    try:
        if "application/x-www-form-urlencoded" in content_type:
            payload = {key: values[0] for key, values in parse_qs(raw_body.decode("utf-8")).items() if values}
        else:
            payload = json.loads(raw_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return {}
    if not isinstance(payload, dict):
        return {}
    allowed = ("title", "name", "system_name", "username", "display_name", "filename", "model_name", "app_id", "sync_mode")
    return {key: _safe_text(payload[key]) for key in allowed if payload.get(key) not in (None, "")}


def _actor_snapshot(db: Session, authorization: str) -> tuple[int | None, str, str]:
    if not authorization.startswith("Bearer "):
        return None, "", ""
    try:
        payload = decode_bearer_token(authorization[7:].strip())
        user_id = int(payload.get("sub"))
    except Exception:  # noqa: BLE001 - invalid credentials must never break a request audit.
        return None, "", ""
    user = db.get(User, user_id)
    return (user.id, user.username, user.display_name) if user else (None, "", "")


def _target_snapshot(db: Session, route: AuditRoute) -> str:
    if not route.resource_id:
        return ""
    try:
        numeric_id = int(route.resource_id)
    except ValueError:
        return ""
    model_by_type = {
        "document": (Document, "title"),
        "chat_session": (ChatSession, "title"),
        "document_group": (DocumentGroup, "name"),
        "user": (User, "username"),
        "user_group": (UserGroup, "name"),
        "wechat_account": (WeChatAccount, "name"),
        "ai_provider": (AIProvider, "name"),
        "ai_model": (AIModel, "display_name"),
        "template": (TemplateLibraryItem, "name"),
        "template_category": (TemplateCategory, "name"),
        "theme": (GzhTheme, "name"),
    }
    entry = model_by_type.get(route.resource_type)
    if not entry:
        return ""
    model, column_name = entry
    value = db.query(getattr(model, column_name)).filter(model.id == numeric_id).scalar()
    return _safe_text(value, 256) if value is not None else ""


def _request_snapshots(
    route: AuditRoute, authorization: str, username: str, refresh_token: str,
) -> tuple[tuple[int | None, str, str], str]:
    actor: tuple[int | None, str, str] = (None, "", "")
    resource_name = ""
    try:
        with closing(SessionLocal()) as db:
            if route.action == "auth.login":
                if username:
                    user = db.query(User).filter(User.username == username).first()
                    actor = (user.id, user.username, user.display_name) if user else (None, username, "")
            elif route.action == "auth.refresh":
                if refresh_token:
                    try:
                        user_id = int(decode_refresh_token(refresh_token).get("sub"))
                    except Exception:  # Invalid refresh credentials are handled by the route.
                        user_id = None
                    user = db.get(User, user_id) if user_id is not None else None
                    if user and user.is_active:
                        actor = (user.id, user.username, user.display_name)
            else:
                actor = _actor_snapshot(db, authorization)
            resource_name = _target_snapshot(db, route)
    except Exception:
        logger.warning("operation_log_snapshot_failed action=%s", route.action, exc_info=True)
    return actor, resource_name


async def capture_request_context(
    request: Request, metadata: OperationRequestMetadata | None = None
) -> AuditRequestContext | None:
    route = classify_operation(request.method, request.url.path)
    if not route:
        return None
    # Starlette caches request.body(), so downstream FastAPI validation can read it normally.
    content_type = request.headers.get("content-type", "").lower()
    length = request.headers.get("content-length", "")
    if (
        length.isascii() and length.isdecimal() and len(length) <= 20 and int(length) <= 64 * 1024
        and content_type.startswith(("application/json", "application/x-www-form-urlencoded"))
    ):
        await request.body()
    details = _safe_request_details(request)
    # Pool checkout and synchronous SQL can wait. Let the event loop continue
    # running requests and dependency cleanup while these snapshots are read.
    (actor_user_id, actor_username, actor_display_name), resource_name = await run_in_threadpool(
        _request_snapshots, route, request.headers.get("authorization", ""),
        str(details.get("username", "")), request.cookies.get("refresh_token", ""),
    )
    if not resource_name:
        resource_name = _safe_text(
            details.get("title") or details.get("name") or details.get("display_name") or details.get("username")
        )
    metadata = metadata or request_metadata(request)
    return AuditRequestContext(
        route=route,
        actor_user_id=actor_user_id,
        actor_username=actor_username,
        actor_display_name=actor_display_name,
        resource_name=resource_name,
        request_id=str(getattr(request.state, "request_id", "") or request.headers.get("x-request-id", ""))[:128],
        details=details,
        client_ip=metadata.client_ip,
        user_agent=metadata.user_agent,
    )


def append_operation_log(
    db: Session,
    *,
    actor: User | None,
    action: str,
    resource_type: str,
    resource_id: str | int = "",
    resource_name: str = "",
    document_id: int | None = None,
    session_id: int | None = None,
    status: OperationLogStatus = OperationLogStatus.SUCCEEDED,
    summary: str = "",
    error_summary: str = "",
    details: dict[str, Any] | None = None,
    request_id: str = "",
    client_ip: str | None = None,
    user_agent: str | None = None,
) -> OperationLog:
    metadata = get_operation_request_metadata()
    item = OperationLog(
        actor_user_id=actor.id if actor else None,
        actor_username=_safe_text(actor.username if actor else "", 64),
        actor_display_name=_safe_text(actor.display_name if actor else "", 64),
        action=action[:128],
        resource_type=resource_type[:64],
        resource_id=_safe_text(resource_id, 128),
        resource_name=_safe_text(resource_name, 256),
        document_id=document_id,
        session_id=session_id,
        status=status,
        summary=_safe_text(summary, MAX_SUMMARY_LENGTH),
        error_summary=_safe_text(error_summary, MAX_SUMMARY_LENGTH),
        details_json=json.dumps(sanitize_details(details or {}), ensure_ascii=False, separators=(",", ":")),
        request_id=_safe_text(request_id, 128),
        client_ip=_safe_text(metadata.client_ip if client_ip is None else client_ip, MAX_CLIENT_IP_LENGTH),
        user_agent=_safe_text(metadata.user_agent if user_agent is None else user_agent, MAX_USER_AGENT_LENGTH),
    )
    db.add(item)
    return item


def persist_request_audit(context: AuditRequestContext, response_status: int, *, exception: bool = False) -> None:
    success = 200 <= response_status < 400
    is_server_failure = response_status >= 500 or exception
    status = OperationLogStatus.SUCCEEDED if success else OperationLogStatus.FAILED
    summary = "操作完成" if success else f"操作失败（HTTP {response_status}）"
    if context.route.action == "auth.login":
        summary = "登录成功" if success else "登录失败"
    db = SessionLocal()
    try:
        log = OperationLog(
            actor_user_id=context.actor_user_id,
            actor_username=context.actor_username,
            actor_display_name=context.actor_display_name,
            action=context.route.action,
            resource_type=context.route.resource_type,
            resource_id=context.route.resource_id,
            resource_name=context.resource_name,
            document_id=context.route.document_id,
            session_id=context.route.session_id,
            status=status,
            summary=summary,
            error_summary="服务器处理失败" if is_server_failure else "",
            details_json=json.dumps(sanitize_details(context.details), ensure_ascii=False, separators=(",", ":")),
            request_id=context.request_id,
            client_ip=context.client_ip,
            user_agent=context.user_agent,
        )
        db.add(log)
        db.commit()
    except Exception:  # noqa: BLE001 - auditing must not turn a success into a 500.
        db.rollback()
        logger.exception("operation_log_persist_failed action=%s", context.route.action)
    finally:
        db.close()


def with_request_id(context: AuditRequestContext, request_id: str) -> AuditRequestContext:
    return replace(context, request_id=_safe_text(request_id, 128)) if request_id else context


def set_request_audit_actor(request: Request, actor: User) -> None:
    """Attach an actor resolved from server-validated credentials inside a route."""
    request.state.operation_audit_actor = AuditActorSnapshot(
        user_id=actor.id,
        username=_safe_text(actor.username, 64),
        display_name=_safe_text(actor.display_name, 64),
    )


def with_request_audit_actor(context: AuditRequestContext, request: Request) -> AuditRequestContext:
    """Apply only the typed server-side actor override; request input is never consulted."""
    actor = getattr(request.state, "operation_audit_actor", None)
    if not isinstance(actor, AuditActorSnapshot):
        return context
    return replace(
        context,
        actor_user_id=actor.user_id,
        actor_username=actor.username,
        actor_display_name=actor.display_name,
    )


def set_operation_request_id(request_id: str) -> Token[str]:
    return _operation_request_id.set(_safe_text(request_id, 128))


def reset_operation_request_id(token: Token[str]) -> None:
    _operation_request_id.reset(token)


def get_operation_request_id() -> str:
    return _operation_request_id.get()


def set_operation_request_metadata(metadata: OperationRequestMetadata) -> Token[OperationRequestMetadata]:
    return _operation_request_metadata.set(metadata)


def reset_operation_request_metadata(token: Token[OperationRequestMetadata]) -> None:
    _operation_request_metadata.reset(token)


def get_operation_request_metadata() -> OperationRequestMetadata:
    return _operation_request_metadata.get()
