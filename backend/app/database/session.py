"""Database engine and session management.

PostgreSQL is the primary production database. If PostgreSQL is unavailable
and USE_SQLITE_FALLBACK=true, the app falls back to a local SQLite database
so the prototype remains runnable during local development and demos.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Generator

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

logger = logging.getLogger("skillproof.database")


def _build_engine() -> tuple[Engine, str]:
    db_url = settings.DATABASE_URL.strip()

    if db_url.startswith("postgresql") or db_url.startswith("postgres://"):
        if db_url.startswith("postgres://"):
            db_url = db_url.replace("postgres://", "postgresql+psycopg2://", 1)
        try:
            pg_engine = create_engine(
                db_url,
                pool_pre_ping=True,
                pool_size=10,
                max_overflow=20,
                connect_args={"connect_timeout": 3},
            )
            with pg_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Connected to primary PostgreSQL database.")
            return pg_engine, "postgresql"
        except Exception as exc:
            if not settings.USE_SQLITE_FALLBACK:
                logger.error("PostgreSQL connection failed and fallback is disabled: %s", exc)
                raise
            logger.warning(
                "PostgreSQL unavailable (%s). Falling back to local SQLite database at %s.",
                type(exc).__name__,
                settings.SQLITE_PATH,
            )

    sqlite_path = Path(settings.SQLITE_PATH).resolve()
    sqlite_path.parent.mkdir(parents=True, exist_ok=True)
    sqlite_url = db_url if db_url.startswith("sqlite") else f"sqlite:///{sqlite_path.as_posix()}"

    sq_engine = create_engine(
        sqlite_url,
        connect_args={"check_same_thread": False},
        future=True,
    )

    @event.listens_for(sq_engine, "connect")
    def _enable_sqlite_fk(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return sq_engine, "sqlite_fallback"


engine, ACTIVE_DB_ENGINE = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
