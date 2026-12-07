from typing import Any, Literal

from pydantic import BaseModel, Field


class ComplianceCheckRequest(BaseModel):
    html: str


class ComplianceEngineRead(BaseModel):
    version: str
    commit: str
    repository: str
    available: bool
    detail: str
    mode: Literal["browser", "static"] | None = None
    skippedRules: list[str] = Field(default_factory=list)


class ComplianceViolationItemRead(BaseModel):
    paragraphIndex: int | str | None = None
    outerHTML: str
    rules: str
    measurements: dict[str, Any]


class ComplianceViolationRead(BaseModel):
    key: str
    message: str
    items: list[ComplianceViolationItemRead]


class ComplianceReportRead(BaseModel):
    engine: ComplianceEngineRead
    isValid: bool | None
    violations: list[ComplianceViolationRead]
    warnMsgs: list[str]
    gzhStrict: dict[str, Any] | None = None


class ComplianceClientSubmitRequest(BaseModel):
    html_sha256: str = Field(..., min_length=16, max_length=128)
    available: bool = True
    detail: str = Field(default="", max_length=500)
    engine_version: str = Field(default="", max_length=64)
    engine_commit: str = Field(default="", max_length=64)
    raw_result: dict[str, Any] | None = None


class ComplianceClientSubmitResponse(BaseModel):
    accepted: bool
    reason: str = ""
