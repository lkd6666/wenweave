"""Interpret timestamps written by the application and by the database clock."""
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

BEIJING = timezone(timedelta(hours=8))


def as_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def database_clock_timezone(db: Session) -> timezone:
    if db.get_bind().dialect.name not in {"mysql", "mariadb"}:
        return timezone.utc
    connection = db.connection()
    offset = connection.info.get("database_clock_offset")
    if offset is None:
        offset = int(connection.exec_driver_sql(
            "SELECT TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), CURRENT_TIMESTAMP())"
        ).scalar_one())
        connection.info["database_clock_offset"] = offset
    return timezone(timedelta(seconds=offset))


def database_clock_to_utc(value: datetime, db: Session) -> datetime:
    if value.tzinfo is None:
        value = value.replace(tzinfo=database_clock_timezone(db))
    return value.astimezone(timezone.utc)


def utc_to_database_clock(value: datetime, db: Session) -> datetime:
    return as_utc(value).astimezone(database_clock_timezone(db)).replace(tzinfo=None)
