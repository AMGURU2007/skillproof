"""Database engine and session management.

PostgreSQL is the primary production database (normalizes both `postgres://`
and `postgresql://` prefixes for SQLAlchemy + psycopg2). If PostgreSQL is
unavailable and USE_SQLITE_FALLBACK=true, the app falls back to SQLite
(using `/tmp` on Vercel Serverless Functions where the filesystem is read-only).
"""

from __future__ import annotations

import logging
import os
import threading
from pathlib import Path
from typing import Generator

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import settings

logger = logging.getLogger("skillproof.database")

IS_VERCEL = bool(os.getenv("VERCEL"))
_INIT_LOCK = threading.Lock()
_DB_INITIALIZED = False


def normalize_postgres_url(url: str) -> str:
    """Normalize postgres:// and postgresql:// URLs to use psycopg2 explicitly."""
    cleaned = url.strip()
    if cleaned.startswith("postgres://"):
        return cleaned.replace("postgres://", "postgresql+psycopg2://", 1)
    if cleaned.startswith("postgresql://"):
        return cleaned.replace("postgresql://", "postgresql+psycopg2://", 1)
    return cleaned


def _build_engine() -> tuple[Engine, str]:
    raw_url = settings.DATABASE_URL.strip()

    if raw_url.startswith(("postgresql", "postgres://")):
        pg_url = normalize_postgres_url(raw_url)
        try:
            engine_kwargs: dict = {
                "pool_pre_ping": True,
                "connect_args": {"connect_timeout": 5},
            }
            if IS_VERCEL:
                # Serverless functions should avoid holding persistent connection pools
                engine_kwargs["poolclass"] = NullPool
            else:
                engine_kwargs["pool_size"] = 10
                engine_kwargs["max_overflow"] = 20

            pg_engine = create_engine(pg_url, **engine_kwargs)
            with pg_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Connected to primary PostgreSQL database.")
            return pg_engine, "postgresql"
        except Exception as exc:
            if not settings.USE_SQLITE_FALLBACK:
                logger.error("PostgreSQL connection failed and fallback is disabled: %s", exc)
                raise
            logger.warning(
                "PostgreSQL unavailable (%s). Falling back to local SQLite database.",
                type(exc).__name__,
            )

    if raw_url.startswith("sqlite"):
        sqlite_url = raw_url
    elif IS_VERCEL:
        tmp_path = Path("/tmp/skillproof_local.db")
        sqlite_url = f"sqlite:///{tmp_path.as_posix()}"
    else:
        sqlite_path = Path(settings.SQLITE_PATH).resolve()
        sqlite_path.parent.mkdir(parents=True, exist_ok=True)
        sqlite_url = f"sqlite:///{sqlite_path.as_posix()}"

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


def ensure_db_initialized() -> bool:
    """Idempotently initialize tables and seed demo data safely on cold starts."""
    global _DB_INITIALIZED
    if _DB_INITIALIZED:
        return True

    with _INIT_LOCK:
        if _DB_INITIALIZED:
            return True
        try:
            from app.database.base import Base
            from app.database.seed import seed_database

            Base.metadata.create_all(bind=engine)
            if settings.SEED_DEMO_DATA:
                db = SessionLocal()
                try:
                    seed_database(db)
                finally:
                    db.close()
            _DB_INITIALIZED = True
            logger.info("Database schema & seed initialized (engine=%s).", ACTIVE_DB_ENGINE)
            return True
        except Exception as exc:
            logger.error(
                "Database initialization deferred/failed during startup (%s): %s",
                type(exc).__name__,
                exc,
            )
            return False


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a database session."""
    ensure_db_initialized()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
