from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field

from app.models.model_call_record import ModelCallSource, ModelCallStatus


class ModelCallRecordRead(BaseModel):
    id: int
    model_id: int
    model_kind: str
    provider_id: int | None = None
    provider_name: str = ""
    provider_type: str = ""
    model_name: str = ""
    model_display_name: str = ""
    user_id: int | None = None
    username: str = ""
    user_display_name: str = ""
    document_id: int | None = None
    document_title: str = ""
    source: ModelCallSource
    source_id: str = ""
    reasoning_effort: str = ""
    endpoint: str = ""
    is_stream: bool = False
    client_ip: str = ""
    ip_region: str = ""
    status: ModelCallStatus
    http_status: int | None = None
    usage_reported: bool = False
    input_tokens: int | None = None
    output_tokens: int | None = None
    cache_read_tokens: int | None = None
    cache_write_tokens: int | None = None
    reasoning_tokens: int | None = None
    first_token_ms: int | None = None
    duration_ms: int | None = None
    output_tps: float | None = None
    attempt: int = 1
    turn: int | None = None
    request_id: str = ""
    error_message: str = ""
    started_at: datetime
    finished_at: datetime | None = None


class ModelCallSummaryRead(BaseModel):
    total_calls: int = 0
    completed_calls: int = 0
    failed_calls: int = 0
    running_calls: int = 0
    cancelled_calls: int = 0
    success_rate: float | None = None
    input_tokens: int = 0
    output_tokens: int = 0
    cache_read_tokens: int = 0
    cache_write_tokens: int = 0
    reasoning_tokens: int = 0
    cache_hit_rate: float | None = None
    avg_first_token_ms: int | None = None
    avg_duration_ms: int | None = None
    avg_output_tps: float | None = None


class ModelCallListRead(BaseModel):
    items: list[ModelCallRecordRead]
    total: int
    page: int
    page_size: int
    summary: ModelCallSummaryRead
    pending_region_ip_count: int = 0


class ModelCallFilterOption(BaseModel):
    value: str
    label: str
    extra: str = ""


class ModelCallFilterOptionsRead(BaseModel):
    providers: list[ModelCallFilterOption] = Field(default_factory=list)
    models: list[ModelCallFilterOption] = Field(default_factory=list)
    users: list[ModelCallFilterOption] = Field(default_factory=list)


class ResolveRegionsRequest(BaseModel):
    ips: list[str] = Field(default_factory=list, max_length=30)


class ResolveRegionsResponse(BaseModel):
    resolved: dict[str, str] = Field(default_factory=dict)
    updated_records: int = 0
    remaining_pending_ips: int = 0


class CleanupStaleModelCallsResponse(BaseModel):
    recovered_count: int = 0
    completed_count: int = 0
    abandoned_count: int = 0
    remaining_running_count: int = 0
