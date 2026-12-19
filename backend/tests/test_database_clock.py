from datetime import datetime, timezone
from unittest.mock import patch

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

import app.models  # noqa: F401
from app.api.routes.model_calls import _apply_filters
from app.api.routes.operation_logs import get_operation_log, list_operation_logs
from app.db.base import Base
from app.db.datetime import BEIJING
from app.models.model_call_record import ModelCallRecord, ModelCallSource, ModelCallStatus
from app.models.operation_log import OperationLog, OperationLogStatus
from app.models.user import User, UserRole
from app.schemas.user import UserRead


def test_application_and_database_clock_agree_on_one_instant():
    utc_time = datetime(2026, 12, 16, 16, 15, tzinfo=timezone.utc)
    beijing_time = utc_time.astimezone(BEIJING)
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    try:
        with Session(engine) as db:
            # Emulate MySQL DATETIME columns populated by UTC+8 CURRENT_TIMESTAMP.
            call = ModelCallRecord(
                model_id=1, source=ModelCallSource.AGENT, status=ModelCallStatus.COMPLETED, started_at=utc_time,
            )
            operation = OperationLog(
                action="document.create", resource_type="document", status=OperationLogStatus.SUCCEEDED,
                created_at=beijing_time.replace(tzinfo=None),
            )
            user = User(
                username="tester", display_name="Tester", role=UserRole.ADMIN, password_hash="unused",
                created_at=beijing_time.replace(tzinfo=None),
            )
            db.add_all([call, operation, user])
            db.commit()

            assert _apply_filters(db.query(ModelCallRecord), started_at=beijing_time, ended_at=beijing_time).one() == call
            with patch("app.db.datetime.database_clock_timezone", return_value=BEIJING):
                result = list_operation_logs(
                    page=1, page_size=20, actor_user_id=None, action=None, resource_type=None, document_id=None,
                    status=None, client_ip=None, started_at=utc_time, ended_at=beijing_time, keyword=None, db=db,
                )
                assert result.items[0].created_at == utc_time
                assert get_operation_log(operation.id, db).created_at == utc_time
                assert UserRead.model_validate(user).created_at == utc_time
    finally:
        engine.dispose()
