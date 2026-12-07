from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.compliance import ComplianceCheckRequest, ComplianceReportRead
from app.services.wechat_compliance import run_compliance_check

router = APIRouter(prefix="/api/compliance", tags=["compliance"])


@router.post("/check", response_model=ComplianceReportRead)
def check_compliance(payload: ComplianceCheckRequest, current_user: User = Depends(get_current_user)) -> dict:
    """Run the server-side static compliance subset without launching a browser.

    Online editor sessions execute the full official browser bundle directly
    inside an isolated sandboxed iframe; this endpoint serves only as a
    lightweight static fallback.
    """
    del current_user
    report = run_compliance_check(payload.html, reason="已调用服务端静态合规检测接口")
    return report.to_dict()
