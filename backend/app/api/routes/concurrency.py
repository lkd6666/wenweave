from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.db.session import get_db
from app.models.agent_run import AgentRun, AgentRunStatus
from app.models.document import Document
from app.models.image_generation import ImageGeneration, ImageGenerationStatus
from app.models.user import User
from app.schemas.concurrency import (
    ConcurrencyConfigRead,
    ConcurrencyGlobalSettingsRead,
    ConcurrencyGlobalSettingsUpdate,
    GroupConcurrencyRuleRead,
    GroupConcurrencyRuleUpsert,
    RuntimeOverviewRead,
    UserConcurrencyRuleRead,
    UserConcurrencyRuleUpsert,
)
from app.services.concurrency import (
    delete_group_concurrency_rule,
    delete_user_concurrency_rule,
    get_concurrency_config,
    get_runtime_overview,
    update_global_concurrency_settings,
    upsert_group_concurrency_rule,
    upsert_user_concurrency_rule,
)

router = APIRouter(prefix="/api/concurrency", tags=["concurrency"])


@router.get("/settings", response_model=ConcurrencyConfigRead, dependencies=[Depends(require_admin)])
def read_concurrency_config(db: Session = Depends(get_db)) -> ConcurrencyConfigRead:
    return get_concurrency_config(db)


@router.put("/settings", response_model=ConcurrencyGlobalSettingsRead)
def write_concurrency_settings(
    payload: ConcurrencyGlobalSettingsUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ConcurrencyGlobalSettingsRead:
    return update_global_concurrency_settings(db, payload, actor_user_id=admin.id)


@router.put(
    "/groups/{group_id}",
    response_model=GroupConcurrencyRuleRead,
    dependencies=[Depends(require_admin)],
)
def write_group_rule(
    group_id: int,
    payload: GroupConcurrencyRuleUpsert,
    db: Session = Depends(get_db),
) -> GroupConcurrencyRuleRead:
    return upsert_group_concurrency_rule(db, group_id, payload)


@router.delete(
    "/groups/{group_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    dependencies=[Depends(require_admin)],
)
def remove_group_rule(group_id: int, db: Session = Depends(get_db)) -> Response:
    delete_group_concurrency_rule(db, group_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put(
    "/users/{user_id}",
    response_model=UserConcurrencyRuleRead,
    dependencies=[Depends(require_admin)],
)
def write_user_rule(
    user_id: int,
    payload: UserConcurrencyRuleUpsert,
    db: Session = Depends(get_db),
) -> UserConcurrencyRuleRead:
    return upsert_user_concurrency_rule(db, user_id, payload)


@router.delete(
    "/users/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    dependencies=[Depends(require_admin)],
)
def remove_user_rule(user_id: int, db: Session = Depends(get_db)) -> Response:
    delete_user_concurrency_rule(db, user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/runtime", response_model=RuntimeOverviewRead, dependencies=[Depends(require_admin)])
def read_runtime_overview(db: Session = Depends(get_db)) -> RuntimeOverviewRead:
    return get_runtime_overview(db)


@router.post(
    "/runtime/agent-runs/{run_id}/cancel",
    dependencies=[Depends(require_admin)],
)
async def admin_cancel_agent_run(run_id: str, db: Session = Depends(get_db)) -> dict[str, str]:
    from app.api.routes.chat import (
        _finish_waiting_user_question,
        _force_stuck_cancellation,
        agent_run_manager,
    )

    document_id = db.query(AgentRun.document_id).filter(AgentRun.id == run_id).scalar()
    if document_id is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="执行记录不存在")
    document = db.get(Document, document_id, with_for_update=True)
    run = db.query(AgentRun).filter(AgentRun.id == run_id).with_for_update().one_or_none()
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="执行记录不存在")
    if run.status in {AgentRunStatus.COMPLETED, AgentRunStatus.CANCELLED, AgentRunStatus.FAILED}:
        return {"run_id": run.id, "status": run.status.value}
    if run.status == AgentRunStatus.WAITING_FOR_INPUT and document is not None:
        finished = await _finish_waiting_user_question(db, run, document)
        return {"run_id": finished.id, "status": finished.status.value}
    run.status = AgentRunStatus.CANCELLING
    run.cancel_requested_at = datetime.now(timezone.utc)
    document_id = int(run.document_id)
    db.commit()
    agent_run_manager.request_cancel(run_id)
    asyncio.create_task(_force_stuck_cancellation(run_id, document_id))
    return {"run_id": run_id, "status": AgentRunStatus.CANCELLING.value}


@router.post(
    "/runtime/image-generations/{generation_id}/cancel",
    dependencies=[Depends(require_admin)],
)
def admin_cancel_image_generation(generation_id: str, db: Session = Depends(get_db)) -> dict[str, str]:
    generation = (
        db.query(ImageGeneration).filter(ImageGeneration.id == generation_id).with_for_update().one_or_none()
    )
    if generation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="图片任务不存在")
    if generation.status in {
        ImageGenerationStatus.SUCCEEDED,
        ImageGenerationStatus.FAILED,
        ImageGenerationStatus.CANCELLED,
    }:
        return {"id": generation.id, "status": generation.status.value}
    generation.cancel_requested = True
    if generation.status == ImageGenerationStatus.PENDING:
        generation.status = ImageGenerationStatus.CANCELLED
        generation.finished_at = datetime.now(timezone.utc)
    db.commit()
    return {"id": generation.id, "status": generation.status.value}
