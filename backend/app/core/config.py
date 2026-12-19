"""应用配置：统一从环境变量 / .env 文件读取，全部提供合理默认值以便本机零配置启动。"""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List, Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent  # backend/
DATA_DIR = BASE_DIR / "data"
SEARXNG_ENV_FILE = BASE_DIR.parent / "deploy" / "searxng" / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(BASE_DIR / ".env"), str(SEARXNG_ENV_FILE)),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "微信公众号 AI 排版系统"
    APP_ENV: str = "development"
    CHAT_AGENT_TOOL_PROTOCOL: Literal["v1", "v2"] = "v2"
    CHAT_IMAGE_URL_PROVIDER_HOSTS: str = ""
    INSTANCE_ID: str = ""

    SECRET_KEY: str = "change-this-to-a-random-secret-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    # The short-lived access token is renewed from an HttpOnly refresh cookie
    # while the user stays active.
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    ENCRYPTION_KEY: str = ""

    # MySQL 5.7+ / 8.0+，必须在 backend/.env 中替换用户、密码、主机和库名。
    DATABASE_URL: str = "mysql+pymysql://yibanpaiban:change-me@127.0.0.1:3306/yibanpaiban?charset=utf8mb4"
    DATABASE_POOL_SIZE: int = Field(default=10, ge=1, le=32)
    DATABASE_MAX_OVERFLOW: int = Field(default=6, ge=0, le=32)
    DATABASE_POOL_TIMEOUT_SECONDS: float = Field(default=15, gt=0)

    DEFAULT_ADMIN_USERNAME: str = "admin"
    DEFAULT_ADMIN_PASSWORD: str = "admin123"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    # Only these direct peers may supply a client address through X-Forwarded-For.
    # Client real IP resolution mode (mirrors SecurityRequest in xuankenew):
    # - "proxy": behind SafeLine WAF / Nginx reverse proxy (default).
    # - "cdn": direct CDN origin pull; accepts ONLY authoritative CDN headers.
    CLIENT_IP_MODE: Literal["proxy", "cdn"] = "proxy"
    # Direct reverse-proxy peers trusted in "proxy" mode (default: local Nginx loopback).
    TRUSTED_PROXY_CIDRS: str = "127.0.0.1/32,::1/128"
    # Comma-separated priority list of authoritative client IP headers.
    # Defaults to Ali-CDN-Real-IP,CF-Connecting-IP (honored ONLY after source verification).
    # Avoid putting X-Real-IP first unless your proxy preserves the real visitor IP instead of $remote_addr.
    TRUSTED_CLIENT_IP_HEADERS: str = "Ali-CDN-Real-IP,CF-Connecting-IP"
    # Additional upstream CDN hops to skip from right to left in X-Forwarded-For after skipping
    # TRUSTED_PROXY_CIDRS (e.g. set to 1 for Aliyun DCDN -> SafeLine WAF -> Nginx -> Uvicorn).
    TRUSTED_PROXY_HOPS: int = Field(default=0, ge=0, le=10)
    # X-Forwarded-For fallback strategy in "proxy" mode when no authoritative header is present:
    # - "right_untrusted": walk right-to-left skipping TRUSTED_PROXY_CIDRS + TRUSTED_PROXY_HOPS (spoof-resistant).
    # - "leftmost": return the leftmost valid IP from a verified proxy (same as xuankenew SecurityRequest).
    CLIENT_IP_XFF_FALLBACK: Literal["right_untrusted", "leftmost"] = "right_untrusted"
    # Direct CDN origin CIDR ranges (used when CLIENT_IP_MODE=cdn).
    TRUSTED_CDN_PROXIES: str = ""
    # Optional static shared secret set in DCDN origin request header "X-CDN-Origin-Verify".
    # Allows verifying Aliyun DCDN requests without maintaining dynamic origin CIDRs (and even
    # when Uvicorn's --proxy-headers rewrites client.host to the DCDN node IP).
    CDN_ORIGIN_VERIFY_TOKEN: str = ""
    DOCUMENT_SHARE_IMAGE_URL_EXPIRE_SECONDS: int = 3600

    # SearXNG is an optional, separately deployed image-search service. HTTP
    # is accepted only for loopback addresses by the image-search adapter.
    SEARXNG_HOST_PORT: int = 8088
    SEARXNG_BASE_URL: str = ""
    SEARXNG_TIMEOUT_SECONDS: float = Field(default=4.0, gt=0)
    SEARXNG_SEARCH_CACHE_SECONDS: float = 300.0
    SEARXNG_SECRET: str = ""

    # AI 模板/主题生成是非流式的，复杂组件可能需要数分钟才能完成；
    # 应用层超时必须略高于此值，以便模型请求有机会正常收尾。
    TEMPLATE_GENERATION_TIMEOUT_SECONDS: float = 600.0

    # 没有任何模型/工具流事件时的保护，以及一轮 Agent 的总运行上限。
    # 不设工具调用步数上限：复杂排版、历史版本翻页等任务本就需要几十步，
    # 真正的护栏是下面的空闲超时与总运行时长。总时限留出足够空间给
    # 速度较慢的模型和多轮排版，同时仍避免异常循环无限占用执行槽。
    CHAT_AGENT_EVENT_IDLE_TIMEOUT_SECONDS: int = 600
    CHAT_AGENT_MAX_RUNTIME_SECONDS: int = 3600
    CHAT_AGENT_TOOL_ARGUMENT_HEARTBEAT_SECONDS: float = 6.0
    # A single model turn is supervised by the application. Keeping these
    # limits explicit avoids an SDK retry/backoff cycle leaving the UI in a
    # misleading "running" state for several minutes.
    # A provider can announce a tool name before it streams a large JSON
    # argument payload. Keep the HTTP request alive past that separate phase.
    CHAT_AGENT_MODEL_REQUEST_TIMEOUT_SECONDS: float = 1260.0
    CHAT_AGENT_MODEL_FIRST_PROGRESS_TIMEOUT_SECONDS: float = 300.0
    CHAT_AGENT_MODEL_PROGRESS_IDLE_TIMEOUT_SECONDS: float = 300.0
    CHAT_AGENT_MODEL_TOOL_ARGUMENT_IDLE_TIMEOUT_SECONDS: float = 1200.0
    CHAT_AGENT_MODEL_STREAM_CLEANUP_GRACE_SECONDS: float = 10.0
    CHAT_AGENT_MODEL_RETRY_MAX_ATTEMPTS: int = 3
    CHAT_AGENT_MODEL_RETRY_BASE_SECONDS: float = 1.5
    CHAT_AGENT_MODEL_RETRY_MAX_DELAY_SECONDS: float = 60.0
    CHAT_AGENT_MODEL_RETRY_MAX_ELAPSED_SECONDS: float = 600.0
    # 模型已结束 token 输出后的消息转换和图收尾不应无限等待。
    CHAT_AGENT_TURN_FINALIZATION_TIMEOUT_SECONDS: float = 30.0
    CHAT_AGENT_MODEL_MESSAGE_CONVERSION_TIMEOUT_SECONDS: float = 30.0
    # WeChat compliance runs the full vendored official browser bundle inside
    # the user's own browser when connected via SSE, and falls back to a
    # pure-Python static rule subset when no client is online (no server-side
    # Chromium/Playwright). Legacy WECHAT_COMPLIANCE_BROWSER_* variables are
    # safely ignored via extra="ignore".
    WECHAT_COMPLIANCE_CLIENT_TIMEOUT_SECONDS: float = Field(default=15.0, gt=0)
    WECHAT_COMPLIANCE_CLIENT_RECONNECT_GRACE_SECONDS: float = Field(default=1.5, ge=0)
    CHAT_AGENT_MODEL_STREAM_IDLE_TIMEOUT_SECONDS: float = 300.0
    # 向 OpenAI Chat Completions 兼容服务请求流式 token 用量（stream_options.include_usage）。
    # 官方 API 与主流兼容厂商都支持，用量真实值比估算更适合作压缩判据；
    # 少数自建网关会拒绝该参数，遇到时可置 false 退回估算。
    # Anthropic 侧由 SDK 默认开启，不受此开关影响。
    CHAT_AGENT_REQUEST_STREAM_USAGE: bool = True
    # Anthropic prompt cache defaults to five minutes when ttl is omitted.
    # One hour avoids a cold cache in longer editing runs. Gateways that do
    # not yet accept the ttl field are retried once with the legacy form.
    CHAT_AGENT_ANTHROPIC_CACHE_TTL: Literal["5m", "1h"] = "1h"
    # Oversized tool results are kept outside the provider transcript. The
    # preview remains in the audit log indefinitely; the full payload expires.
    CHAT_TOOL_OUTPUT_RETENTION_DAYS: int = 7
    CHAT_TOOL_OUTPUT_MAX_BYTES: int = 50 * 1024 * 1024
    CHAT_TOOL_OUTPUT_CLEANUP_INTERVAL_SECONDS: int = 3600
    # Provider argument streams and terminal persistence can legitimately
    # exceed thirty seconds. The control watcher renews this lease while the
    # local worker is active; keep enough margin for a slow database roundtrip.
    CHAT_AGENT_RUN_LEASE_SECONDS: int = 120
    CHAT_AGENT_RUN_LEASE_RENEW_INTERVAL_SECONDS: float = Field(default=10.0, ge=1.0)
    CHAT_AGENT_RUN_EVENT_RETENTION_SECONDS: int = 3600
    CHAT_AGENT_RUN_LOCAL_EVENT_LIMIT: int = 128
    # Token streams are batched before they reach MySQL. This preserves a
    # responsive UI without turning each provider fragment into a transaction.
    CHAT_AGENT_EVENT_FLUSH_INTERVAL_SECONDS: float = 0.25
    CHAT_AGENT_EVENT_FLUSH_MAX_BYTES: int = 4 * 1024
    CHAT_AGENT_EVENT_PENDING_MAX_BYTES: int = 512 * 1024
    CHAT_AGENT_RUN_LOCAL_TTL_SECONDS: int = 300
    CHAT_AGENT_LEASE_RECOVERY_INTERVAL_SECONDS: int = 15
    CHAT_AGENT_CONTEXT_STATS_STREAM_INTERVAL_SECONDS: float = 2.0
    CHAT_AGENT_MAX_CONCURRENT_RUNS: int = 10
    CHAT_AGENT_MAX_CONCURRENT_RUNS_PER_USER: int = 3
    CHAT_AGENT_STARTS_PER_MINUTE: int = 12
    # A paused ask_user call does not consume an execution slot. It is
    # automatically answered with ``no_response`` after this much completely
    # inactive time so the original Agent run can finish on its own.
    CHAT_USER_QUESTION_INACTIVITY_SECONDS: int = 120
    LAYOUT_REFERENCE_CACHE_MAX_ENTRIES: int = Field(default=16, ge=1)
    LAYOUT_REFERENCE_CACHE_MAX_BYTES: int = Field(default=32 * 1024 * 1024, ge=1024 * 1024)
    MAX_JSON_BODY_BYTES: int = 2 * 1024 * 1024
    MAX_CHAT_MESSAGE_CHARS: int = 20_000
    MAX_DOCUMENT_HTML_BYTES: int = 10 * 1024 * 1024
    HEALTH_READINESS_TIMEOUT_SECONDS: float = 3.0
    SCHEMA_MIGRATION_LOCK_TIMEOUT_SECONDS: int = 60
    # 正常重启时若 schema_migrations 已命中当前版本与模型指纹会自动跳过全量扫库；
    # 仅在手工修库或怀疑历史库缺少字段/索引时临时设为 true 强制完整重跑。
    FORCE_SCHEMA_MIGRATION: bool = False

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.strip().lower() in {"prod", "production"}

    def validate_runtime_security(self) -> None:
        """Fail fast instead of silently publishing known development secrets."""
        if not self.is_production:
            return
        errors: list[str] = []
        if self.SECRET_KEY == "change-this-to-a-random-secret-in-production" or len(self.SECRET_KEY) < 32:
            errors.append("SECRET_KEY 必须是至少 32 字符的随机生产密钥")
        if not self.ENCRYPTION_KEY:
            errors.append("生产环境必须显式配置 ENCRYPTION_KEY")
        if self.DEFAULT_ADMIN_USERNAME == "admin" and self.DEFAULT_ADMIN_PASSWORD == "admin123":
            errors.append("DEFAULT_ADMIN_USERNAME/DEFAULT_ADMIN_PASSWORD 不能使用默认凭据")
        if errors:
            raise RuntimeError("生产配置不安全：" + "；".join(errors))

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def trusted_proxy_cidrs_list(self) -> List[str]:
        return [item.strip() for item in self.TRUSTED_PROXY_CIDRS.split(",") if item.strip()]

    @property
    def trusted_client_ip_headers_list(self) -> List[str]:
        return [item.strip().lower() for item in self.TRUSTED_CLIENT_IP_HEADERS.split(",") if item.strip()]

    @property
    def trusted_cdn_proxies_list(self) -> List[str]:
        return [item.strip() for item in self.TRUSTED_CDN_PROXIES.split(",") if item.strip()]


@lru_cache
def get_settings() -> Settings:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    return Settings()
