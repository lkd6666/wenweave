from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, Float, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.types import ID_TYPE


class ModelCallSource(str, enum.Enum):
    AGENT = "agent"
    AGENT_CONTEXT_COMPACTION = "agent_context_compaction"
    AGENT_RUNTIME_COMPACTION = "agent_runtime_compaction"
    THEME_GENERATION = "theme_generation"
    TEMPLATE_GENERATION = "template_generation"
    IMAGE_GENERATION = "image_generation"
    IMAGE_EDIT = "image_edit"
    CONNECTION_TEST = "connection_test"


class ModelCallStatus(str, enum.Enum):
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"
    ABANDONED = "abandoned"


class ModelCallRecord(Base):
    """Append-only accounting row for one request sent to a model provider."""

    __tablename__ = "model_call_records"
    __table_args__ = (
        Index("ix_model_call_records_source_id_source", "source_id", "source"),
        Index("ix_model_call_records_kind_source_started", "model_kind", "source", "started_at"),
        Index("ix_model_call_records_name_display", "model_name", "model_display_name"),
        Index("ix_model_call_records_started_at", "started_at"),
        Index("ix_model_call_records_status_started", "status", "started_at"),
        Index("ix_model_call_records_model_started", "model_id", "started_at"),
        Index("ix_model_call_records_user_started", "user_id", "started_at"),
        Index("ix_model_call_records_source_started", "source", "started_at"),
        Index("ix_model_call_records_provider_started", "provider_id", "started_at"),
        Index("ix_model_call_records_document_started", "document_id", "started_at"),
        Index("ix_model_call_records_client_ip", "client_ip"),
        {
            "mysql_engine": "InnoDB",
            "mysql_charset": "utf8mb4",
            "mysql_collate": "utf8mb4_unicode_ci",
        },
    )

    # References intentionally remain logical IDs. Historical accounting must
    # survive model/provider/user/document cleanup; snapshot columns preserve
    # readable metadata even after entities are renamed or deleted.
    id: Mapped[int] = mapped_column(ID_TYPE, primary_key=True, autoincrement=True)
    model_id: Mapped[int] = mapped_column(ID_TYPE, nullable=False)
    model_kind: Mapped[str] = mapped_column(String(16), nullable=False, default="chat", server_default="chat")
    provider_id: Mapped[int | None] = mapped_column(ID_TYPE, nullable=True)
    provider_name: Mapped[str] = mapped_column(String(128), nullable=False, default="", server_default="")
    provider_type: Mapped[str] = mapped_column(String(48), nullable=False, default="", server_default="")
    model_name: Mapped[str] = mapped_column(String(256), nullable=False, default="", server_default="")
    model_display_name: Mapped[str] = mapped_column(String(256), nullable=False, default="", server_default="")
    user_id: Mapped[int | None] = mapped_column(ID_TYPE, nullable=True)
    username: Mapped[str] = mapped_column(String(64), nullable=False, default="", server_default="")
    user_display_name: Mapped[str] = mapped_column(String(64), nullable=False, default="", server_default="")
    document_id: Mapped[int | None] = mapped_column(ID_TYPE, nullable=True)
    document_title: Mapped[str] = mapped_column(String(256), nullable=False, default="", server_default="")
    source: Mapped[ModelCallSource] = mapped_column(
        Enum(ModelCallSource, values_callable=lambda values: [item.value for item in values]), nullable=False
    )
    source_id: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    reasoning_effort: Mapped[str] = mapped_column(String(24), nullable=False, default="", server_default="")
    endpoint: Mapped[str] = mapped_column(String(256), nullable=False, default="", server_default="")
    is_stream: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default="0")
    client_ip: Mapped[str] = mapped_column(String(45), nullable=False, default="", server_default="")
    ip_region: Mapped[str] = mapped_column(String(128), nullable=False, default="", server_default="")
    status: Mapped[ModelCallStatus] = mapped_column(
        Enum(ModelCallStatus, values_callable=lambda values: [item.value for item in values]), nullable=False
    )
    http_status: Mapped[int | None] = mapped_column(Integer, nullable=True)
    usage_reported: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    input_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    output_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cache_read_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cache_write_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    reasoning_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    first_token_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    duration_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    output_tps: Mapped[float | None] = mapped_column(Float, nullable=True)
    attempt: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default="1")
    turn: Mapped[int | None] = mapped_column(Integer, nullable=True)
    request_id: Mapped[str] = mapped_column(String(128), nullable=False, default="", server_default="")
    error_message: Mapped[str] = mapped_column(String(2048), nullable=False, default="")
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
