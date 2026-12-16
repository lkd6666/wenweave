from __future__ import annotations

import enum
from datetime import datetime
from typing import TYPE_CHECKING, List

from sqlalchemy import DateTime, Enum, ForeignKey, String, func, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.db.base import Base
from app.db.types import ID_TYPE, LONG_TEXT
from app.models.document_visibility import (
    VisibilityMode,
    document_visible_user_groups,
    document_visible_users,
)

if TYPE_CHECKING:
    from app.models.wechat_account import WeChatDraft


class DocumentSourceType(str, enum.Enum):
    BLANK = "blank"
    PDF = "pdf"
    WORD = "word"
    MARKDOWN = "markdown"
    WEB = "web"


class DocumentImageGrant(Base):
    __tablename__ = "document_image_grants"

    document_id: Mapped[int] = mapped_column(
        ID_TYPE, ForeignKey("documents.id", ondelete="CASCADE"), primary_key=True
    )
    object_key: Mapped[str] = mapped_column(String(512), primary_key=True)


class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (
        Index("ix_documents_group_updated_id", "group_id", "updated_at", "id"),
        Index("ix_documents_updated_id", "updated_at", "id"),
        Index("ix_documents_created_author", "created_at", "created_by_id"),
    )

    id: Mapped[int] = mapped_column(ID_TYPE, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(ID_TYPE, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    group_id: Mapped[int | None] = mapped_column(
        ID_TYPE, ForeignKey("document_groups.id", ondelete="SET NULL"), nullable=True
    )
    created_by_id: Mapped[int | None] = mapped_column(
        ID_TYPE, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    last_modified_by_id: Mapped[int | None] = mapped_column(
        ID_TYPE, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(256), nullable=False, default="未命名排版")
    current_html: Mapped[str] = mapped_column(LONG_TEXT, nullable=False, default="")
    source_type: Mapped[DocumentSourceType] = mapped_column(
        Enum(DocumentSourceType), default=DocumentSourceType.BLANK, nullable=False
    )
    source_object_key: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    source_filename: Mapped[str | None] = mapped_column(String(512), nullable=True)
    source_content_type: Mapped[str | None] = mapped_column(String(128), nullable=True)
    source_size: Mapped[int | None] = mapped_column(nullable=True)
    wechat_title: Mapped[str] = mapped_column(String(256), nullable=False, default="")
    wechat_author: Mapped[str] = mapped_column(String(16), nullable=False, default="")
    wechat_digest: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    wechat_content_source_url: Mapped[str] = mapped_column(String(1024), nullable=False, default="")
    wechat_cover_url: Mapped[str] = mapped_column(String(2048), nullable=False, default="")
    wechat_pic_crop_235_1: Mapped[str] = mapped_column(String(128), nullable=False, default="")
    wechat_pic_crop_1_1: Mapped[str] = mapped_column(String(128), nullable=False, default="")
    wechat_need_open_comment: Mapped[bool] = mapped_column(default=False, nullable=False)
    wechat_only_fans_can_comment: Mapped[bool] = mapped_column(default=False, nullable=False)
    visibility_mode: Mapped[VisibilityMode] = mapped_column(
        Enum(VisibilityMode, values_callable=lambda enum_class: [item.value for item in enum_class]),
        default=VisibilityMode.ALL,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    messages: Mapped[List["ChatMessage"]] = relationship(
        "ChatMessage", back_populates="document", cascade="all, delete-orphan", order_by="ChatMessage.id"
    )
    versions: Mapped[List["DocumentVersion"]] = relationship(
        "DocumentVersion", back_populates="document", cascade="all, delete-orphan", order_by="DocumentVersion.version_number"
    )
    group: Mapped["DocumentGroup | None"] = relationship("DocumentGroup", back_populates="documents")
    created_by: Mapped["User | None"] = relationship("User", foreign_keys=[created_by_id])
    last_modified_by: Mapped["User | None"] = relationship("User", foreign_keys=[last_modified_by_id])
    allowed_users: Mapped[List["User"]] = relationship("User", secondary=document_visible_users)
    allowed_groups: Mapped[List["UserGroup"]] = relationship("UserGroup", secondary=document_visible_user_groups)
    wechat_drafts: Mapped[List["WeChatDraft"]] = relationship(
        "WeChatDraft", back_populates="document", cascade="all, delete-orphan"
    )

    @property
    def allowed_user_ids(self) -> list[int]:
        return [user.id for user in self.allowed_users]

    @property
    def allowed_group_ids(self) -> list[int]:
        return [group.id for group in self.allowed_groups]

    @property
    def has_source_file(self) -> bool:
        return bool(self.source_object_key and self.source_filename and self.source_content_type and self.source_size)

    @property
    def is_ai_editing(self) -> bool:
        return bool(getattr(self, "_is_ai_editing", False))

    @is_ai_editing.setter
    def is_ai_editing(self, value: bool) -> None:
        self._is_ai_editing = bool(value)

    @validates("title")
    def synchronize_wechat_title(self, _key: str, value: str) -> str:
        """Retain the legacy metadata field, but let the article title own its value."""
        self.wechat_title = value
        return value

    @property
    def wechat_metadata(self) -> dict[str, str | bool]:
        return {
            "title": self.title,
            "author": self.wechat_author,
            "digest": self.wechat_digest,
            "content_source_url": self.wechat_content_source_url,
            "cover_url": self.wechat_cover_url,
            "pic_crop_235_1": self.wechat_pic_crop_235_1,
            "pic_crop_1_1": self.wechat_pic_crop_1_1,
            "need_open_comment": self.wechat_need_open_comment,
            "only_fans_can_comment": self.wechat_only_fans_can_comment,
        }
