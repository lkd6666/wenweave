from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.models.concurrency_settings import MAX_PRIORITY, MIN_PRIORITY

PolicySource = Literal["user", "group", "global"]


class ConcurrencyEnvDefaults(BaseModel):
    global_max_concurrent_runs: int
    default_user_max_concurrent_runs: int
    default_user_starts_per_minute: int


class ConcurrencyGlobalSettingsRead(BaseModel):
    global_max_concurrent_runs: int
    default_user_max_concurrent_runs: int
    default_user_starts_per_minute: int
    global_max_concurrent_image_generations: int
    default_user_max_concurrent_image_generations: int
    high_priority_reserved_slots: int
    high_priority_threshold: int
    default_user_priority: int
    updated_at: datetime | None = None
    env_defaults: ConcurrencyEnvDefaults


class ConcurrencyGlobalSettingsUpdate(BaseModel):
    global_max_concurrent_runs: int = Field(ge=1, le=500)
    default_user_max_concurrent_runs: int = Field(ge=1, le=100)
    default_user_starts_per_minute: int = Field(ge=1, le=600)
    global_max_concurrent_image_generations: int = Field(ge=1, le=500)
    default_user_max_concurrent_image_generations: int = Field(ge=1, le=100)
    high_priority_reserved_slots: int = Field(default=0, ge=0, le=499)
    high_priority_threshold: int = Field(default=80, ge=MIN_PRIORITY, le=MAX_PRIORITY)
    default_user_priority: int = Field(default=50, ge=MIN_PRIORITY, le=MAX_PRIORITY)

    @model_validator(mode="after")
    def _validate_bounds(self) -> "ConcurrencyGlobalSettingsUpdate":
        if self.high_priority_reserved_slots >= self.global_max_concurrent_runs:
            raise ValueError("高优先级预留槽位必须小于全局 AI 对话最大并发数")
        return self


class GroupConcurrencyRuleRead(BaseModel):
    group_id: int
    group_name: str
    member_count: int
    has_rule: bool
    group_max_concurrent_runs: int | None = None
    member_max_concurrent_runs: int | None = None
    member_starts_per_minute: int | None = None
    group_max_concurrent_image_generations: int | None = None
    member_max_concurrent_image_generations: int | None = None
    priority: int | None = None
    note: str = ""
    updated_at: datetime | None = None


class GroupConcurrencyRuleUpsert(BaseModel):
    group_max_concurrent_runs: int | None = Field(default=None, ge=1, le=500)
    member_max_concurrent_runs: int | None = Field(default=None, ge=1, le=100)
    member_starts_per_minute: int | None = Field(default=None, ge=1, le=600)
    group_max_concurrent_image_generations: int | None = Field(default=None, ge=1, le=500)
    member_max_concurrent_image_generations: int | None = Field(default=None, ge=1, le=100)
    priority: int | None = Field(default=None, ge=MIN_PRIORITY, le=MAX_PRIORITY)
    note: str = Field(default="", max_length=256)


class UserConcurrencyRuleRead(BaseModel):
    user_id: int
    username: str
    display_name: str
    role: str
    is_active: bool
    group_ids: list[int] = Field(default_factory=list)
    group_names: list[str] = Field(default_factory=list)
    has_rule: bool
    max_concurrent_runs: int | None = None
    starts_per_minute: int | None = None
    max_concurrent_image_generations: int | None = None
    priority: int | None = None
    note: str = ""
    updated_at: datetime | None = None
    effective_max_concurrent_runs: int
    effective_max_concurrent_runs_source: PolicySource
    effective_starts_per_minute: int
    effective_starts_per_minute_source: PolicySource
    effective_max_concurrent_image_generations: int
    effective_max_concurrent_image_generations_source: PolicySource
    effective_priority: int
    effective_priority_source: PolicySource
    is_high_priority: bool


class UserConcurrencyRuleUpsert(BaseModel):
    max_concurrent_runs: int | None = Field(default=None, ge=1, le=100)
    starts_per_minute: int | None = Field(default=None, ge=1, le=600)
    max_concurrent_image_generations: int | None = Field(default=None, ge=1, le=100)
    priority: int | None = Field(default=None, ge=MIN_PRIORITY, le=MAX_PRIORITY)
    note: str = Field(default="", max_length=256)


class ConcurrencyConfigRead(BaseModel):
    settings: ConcurrencyGlobalSettingsRead
    group_rules: list[GroupConcurrencyRuleRead]
    user_rules: list[UserConcurrencyRuleRead]


class RuntimeAgentRunItem(BaseModel):
    run_id: str
    document_id: int
    document_title: str
    session_id: int
    user_id: int
    username: str
    display_name: str
    group_names: list[str] = Field(default_factory=list)
    priority: int
    is_high_priority: bool
    model_id: int | None = None
    model_display_name: str = ""
    provider_name: str = ""
    status: str
    last_phase: str = ""
    origin_client_ip: str = ""
    owner_id: str = ""
    created_at: datetime | None = None
    heartbeat_at: datetime | None = None
    last_progress_at: datetime | None = None
    elapsed_seconds: int = 0


class RuntimeImageGenerationItem(BaseModel):
    id: str
    document_id: int
    document_title: str
    user_id: int
    username: str
    display_name: str
    model_id: int
    model_name: str = ""
    provider_name: str = ""
    operation: str
    purpose: str
    quantity: int
    status: str
    created_at: datetime | None = None
    elapsed_seconds: int = 0


class RuntimeBackgroundGenerationItem(BaseModel):
    id: str
    kind: Literal["theme", "template"]
    title: str
    user_id: int
    username: str
    display_name: str
    model_id: int
    model_name: str = ""
    status: str
    progress_message: str = ""
    created_at: datetime | None = None
    elapsed_seconds: int = 0


class RuntimeActiveModelCallItem(BaseModel):
    id: int
    source: str
    source_id: str
    model_kind: str
    model_id: int
    model_name: str
    model_display_name: str
    provider_name: str
    endpoint: str
    is_stream: bool
    user_id: int | None = None
    username: str = ""
    user_display_name: str = ""
    document_id: int | None = None
    document_title: str = ""
    client_ip: str = ""
    attempt: int = 1
    turn: int | None = None
    started_at: datetime | None = None
    elapsed_seconds: int = 0


class RuntimeUserUsageItem(BaseModel):
    user_id: int
    username: str
    display_name: str
    group_names: list[str] = Field(default_factory=list)
    effective_priority: int
    is_high_priority: bool
    active_runs: int
    waiting_runs: int
    max_concurrent_runs: int
    starts_last_minute: int
    starts_per_minute: int
    active_image_generations: int
    max_concurrent_image_generations: int


class RuntimeGroupUsageItem(BaseModel):
    group_id: int
    group_name: str
    member_count: int
    active_runs: int
    group_max_concurrent_runs: int | None = None
    active_image_generations: int
    group_max_concurrent_image_generations: int | None = None
    priority: int | None = None


class RuntimeSummaryRead(BaseModel):
    executing_runs: int
    waiting_for_input_runs: int
    global_max_concurrent_runs: int
    normal_available_slots: int
    high_priority_reserved_slots: int
    high_priority_threshold: int
    executing_high_priority_runs: int
    executing_normal_runs: int
    active_image_generations: int
    global_max_concurrent_image_generations: int
    active_theme_generations: int
    active_template_generations: int
    active_model_calls: int
    starts_last_minute_total: int


class RuntimeOverviewRead(BaseModel):
    captured_at: datetime
    summary: RuntimeSummaryRead
    active_agent_runs: list[RuntimeAgentRunItem]
    active_image_generations: list[RuntimeImageGenerationItem]
    active_background_generations: list[RuntimeBackgroundGenerationItem]
    active_model_calls: list[RuntimeActiveModelCallItem]
    user_usages: list[RuntimeUserUsageItem]
    group_usages: list[RuntimeGroupUsageItem]
