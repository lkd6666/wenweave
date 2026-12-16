"""数据库引擎与会话管理。"""
from __future__ import annotations

from typing import Generator

from sqlalchemy import create_engine, make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import DATA_DIR, get_settings

settings = get_settings()
DATA_DIR.mkdir(parents=True, exist_ok=True)

database_url = make_url(settings.DATABASE_URL)
is_sqlite = database_url.get_backend_name() == "sqlite"
connect_args = {"check_same_thread": False} if is_sqlite else {}
if database_url.drivername == "mysql+pymysql":
    connect_args = {"connect_timeout": 10, "read_timeout": 30, "write_timeout": 30}
# MySQL 长连接可能被服务端回收；预检和回收周期避免业务请求拿到失效连接。
pool_args = (
    {}
    if is_sqlite
    else {
        "pool_size": settings.DATABASE_POOL_SIZE,
        "isolation_level": "READ COMMITTED",
        "max_overflow": settings.DATABASE_MAX_OVERFLOW,
        "pool_timeout": settings.DATABASE_POOL_TIMEOUT_SECONDS,
    }
)
engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
    pool_recycle=1800,
    **pool_args,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
