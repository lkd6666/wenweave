from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.types import ID_TYPE

DEFAULT_USER_PRIORITY = 50
DEFAULT_HIGH_PRIORITY_THRESHOLD = 80
MIN_PRIORITY = 1
MAX_PRIORITY = 100

_MYSQL_TABLE_OPTIONS = {
    "mysql_engine": "InnoDB",
    "mysql_charset": "utf8mb4",
    "mysql_collate": "utf8mb4_unicode_ci",
}


class ConcurrencySettings(Base):
    """Singleton global concurrency and priority policy configured online."""

    __tablename__ = "concurrency_settings"
    __table_args__ = _MYSQL_TABLE_OPTIONS

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    global_max_concurrent_runs: Mapped[int] = mapped_column(Integer, nullable=False, default=10, server_default="10")
    default_user_max_concurrent_runs: Mapped[int] = mapped_column(Integer, nullable=False, default=3, server_default="3")
    default_user_starts_per_minute: Mapped[int] = mapped_column(Integer, nullable=False, default=12, server_default="12")
    global_max_concurrent_image_generations: Mapped[int] = mapped_column(
        Integer, nullable=False, default=10, server_default="10"
    )
    default_user_max_concurrent_image_generations: Mapped[int] = mapped_column(
        Integer, nullable=False, default=3, server_default="3"
    )
    # Number of global agent execution slots reserved exclusively for users whose
    # effective priority >= high_priority_threshold.
    high_priority_reserved_slots: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    high_priority_threshold: Mapped[int] = mapped_column(
        Integer, nullable=False, default=DEFAULT_HIGH_PRIORITY_THRESHOLD, server_default=str(DEFAULT_HIGH_PRIORITY_THRESHOLD)
    )
    default_user_priority: Mapped[int] = mapped_column(
        Integer, nullable=False, default=DEFAULT_USER_PRIORITY, server_default=str(DEFAULT_USER_PRIORITY)
    )
    updated_by_id: Mapped[int | None] = mapped_column(
        ID_TYPE, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )


class GroupConcurrencyRule(Base):
    """Per-user-group concurrency caps and member default overrides."""

    __tablename__ = "group_concurrency_rules"
    __table_args__ = _MYSQL_TABLE_OPTIONS

    group_id: Mapped[int] = mapped_column(
        ID_TYPE, ForeignKey("user_groups.id", ondelete="CASCADE"), primary_key=True
    )
    group_max_concurrent_runs: Mapped[int | None] = mapped_column(Integer, nullable=True)
    member_max_concurrent_runs: Mapped[int | None] = mapped_column(Integer, nullable=True)
    member_starts_per_minute: Mapped[int | None] = mapped_column(Integer, nullable=True)
    group_max_concurrent_image_generations: Mapped[int | None] = mapped_column(Integer, nullable=True)
    member_max_concurrent_image_generations: Mapped[int | None] = mapped_column(Integer, nullable=True)
    priority: Mapped[int | None] = mapped_column(Integer, nullable=True)
    note: Mapped[str] = mapped_column(String(256), nullable=False, default="", server_default="")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )


class UserConcurrencyRule(Base):
    """Per-user concurrency and priority overrides (takes precedence over group/global)."""

    __tablename__ = "user_concurrency_rules"
    __table_args__ = _MYSQL_TABLE_OPTIONS

    user_id: Mapped[int] = mapped_column(
        ID_TYPE, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    max_concurrent_runs: Mapped[int | None] = mapped_column(Integer, nullable=True)
    starts_per_minute: Mapped[int | None] = mapped_column(Integer, nullable=True)
    max_concurrent_image_generations: Mapped[int | None] = mapped_column(Integer, nullable=True)
    priority: Mapped[int | None] = mapped_column(Integer, nullable=True)
    note: Mapped[str] = mapped_column(String(256), nullable=False, default="", server_default="")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
