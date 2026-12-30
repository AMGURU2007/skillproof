"""SkillProof AI — FastAPI Application Entrypoint.

Prove Your Skills. Unlock Your Future.
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    admin,
    auth,
    challenges,
    evaluations,
    mentor,
    opportunities,
    projects,
    skills,
    students,
    submissions,
)
from app.core.config import settings
from app.database.session import ACTIVE_DB_ENGINE, ensure_db_initialized
from app.services.ai_service import get_ai_status

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("skillproof.main")

# Allow all *.vercel.app deployments, localhost dev servers, LAN IPs, and Expo Go origins.
CORS_ORIGIN_REGEX = (
    r"^(https://([a-zA-Z0-9-]+\.)*vercel\.app"
    r"|https?://(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?"
    r"|exp://[a-zA-Z0-9.:-]+)$"
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Initializing SkillProof AI database (engine=%s)...", ACTIVE_DB_ENGINE)
    ensure_db_initialized()
    yield


app = FastAPI(
    title="SkillProof AI API",
    description=(
        "SkillProof AI — **Prove Your Skills. Unlock Your Future.**\n\n"
        "REST API powering the Web and Expo Mobile applications: practical challenges, "
        "transparent weighted rubric evaluation, mentor verification, evidence-linked "
        "skill profiles, skill-gap analysis, and opportunity matching.\n\n"
        "**Evaluator Mode:** Automated scores are preliminary and use a deterministic "
        "rule-based rubric engine unless `AI_API_KEY` is configured. Mentor approval is "
        "required for `Verified` status."
    ),
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# Register API routers under /api prefix
API_PREFIX = "/api"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(students.router, prefix=API_PREFIX)
app.include_router(challenges.router, prefix=API_PREFIX)
app.include_router(projects.router, prefix=API_PREFIX)
app.include_router(submissions.router, prefix=API_PREFIX)
app.include_router(evaluations.router, prefix=API_PREFIX)
app.include_router(skills.router, prefix=API_PREFIX)
app.include_router(opportunities.router, prefix=API_PREFIX)
app.include_router(mentor.router, prefix=API_PREFIX)
app.include_router(admin.router, prefix=API_PREFIX)


@app.get("/", tags=["System"])
def root():
    return {
        "name": "SkillProof AI API",
        "tagline": "Prove Your Skills. Unlock Your Future.",
        "powered_by": "Quantum Rockers",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health", tags=["System"])
def health_check():
    initialized = ensure_db_initialized()
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database_engine": ACTIVE_DB_ENGINE,
        "database_initialized": initialized,
        "primary_database": "postgresql",
        "ai_service": get_ai_status(),
    }


# Expose ASGI app explicitly for Vercel Serverless Functions (@vercel/python)
handler = app
