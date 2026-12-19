"""Serialize ORM timestamps supplied by database CURRENT_TIMESTAMP defaults."""
from datetime import datetime
from typing import ClassVar

from pydantic import BaseModel, model_validator
from sqlalchemy import inspect
from sqlalchemy.orm import InstanceState

from app.db.datetime import database_clock_to_utc


class DatabaseClockRead(BaseModel):
    database_clock_fields: ClassVar[tuple[str, ...]] = ("created_at", "updated_at")

    @model_validator(mode="wrap")
    @classmethod
    def qualify_database_timestamps(cls, source, handler):
        result = handler(source)
        state = inspect(source, raiseerr=False)
        if isinstance(state, InstanceState) and state.session is not None:
            for field in cls.database_clock_fields:
                value = getattr(result, field, None)
                if isinstance(value, datetime) and value.tzinfo is None:
                    setattr(result, field, database_clock_to_utc(value, state.session))
        return result
