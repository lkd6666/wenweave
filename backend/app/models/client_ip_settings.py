from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.types import ID_TYPE


class ClientIpSettings(Base):
    """Singleton runtime configuration for resolving real client IPs behind proxies/CDNs."""

    __tablename__ = "client_ip_settings"
    __table_args__ = {
        "mysql_engine": "InnoDB",
        "mysql_charset": "utf8mb4",
        "mysql_collate": "utf8mb4_unicode_ci",
    }

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    # When false, environment variables (TRUSTED_PROXY_CIDRS / TRUSTED_CLIENT_IP_HEADERS /
    # TRUSTED_PROXY_HOPS) take effect. When true, the database fields override them live.
    override_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default="0")
    client_ip_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="proxy", server_default="proxy")
    trusted_proxy_cidrs: Mapped[str] = mapped_column(String(2048), nullable=False, default="", server_default="")
    trusted_client_ip_headers: Mapped[str] = mapped_column(String(512), nullable=False, default="", server_default="")
    trusted_proxy_hops: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    xff_fallback: Mapped[str] = mapped_column(
        String(24), nullable=False, default="right_untrusted", server_default="right_untrusted"
    )
    trusted_cdn_proxies: Mapped[str] = mapped_column(String(2048), nullable=False, default="", server_default="")
    cdn_origin_verify_token_encrypted: Mapped[str] = mapped_column(Text, nullable=False, default="")
    updated_by_id: Mapped[int | None] = mapped_column(
        ID_TYPE, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
