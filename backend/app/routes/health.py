"""Health check endpoints."""

from __future__ import annotations

from typing import Annotated

import structlog
from fastapi import APIRouter, Depends

from app.core.security import CurrentUser, UserRole, require_roles
from app.integrations.supabase_client import get_supabase
from app.integrations.redis_client import get_redis

logger = structlog.get_logger()
router = APIRouter(prefix="/health", tags=["health"])


@router.get("")
async def health_check():
    """Basic health check — verify DB and Redis connectivity."""
    status_components: dict = {"api": "healthy"}
    overall = "healthy"

    # Check Supabase/DB
    try:
        db = get_supabase()
        db.table("organizations").select("id").limit(1).execute()
        status_components["database"] = "healthy"
    except Exception as e:
        status_components["database"] = "unhealthy"
        overall = "degraded"
        logger.error("health_check_db_failed", error=str(e))

    # Check Redis
    try:
        redis = await get_redis()
        await redis.ping()
        status_components["redis"] = "healthy"
    except Exception as e:
        status_components["redis"] = "unhealthy"
        overall = "degraded"
        logger.error("health_check_redis_failed", error=str(e))

    return {
        "data": {
            "status": overall,
            "components": status_components,
        },
        "error": None,
        "message": "ok",
    }


@router.get("/detailed")
async def detailed_health_check(
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    """Detailed component-level health check (admin only)."""
    components: dict = {}

    # Database
    try:
        db = get_supabase()
        result = db.table("organizations").select("id").limit(1).execute()
        components["database"] = {"status": "healthy", "details": "Connected"}
    except Exception as e:
        components["database"] = {"status": "unhealthy", "details": str(e)}

    # Redis
    try:
        redis = await get_redis()
        info = await redis.info("server")
        components["redis"] = {
            "status": "healthy",
            "details": f"Redis {info.get('redis_version', 'unknown')}",
        }
    except Exception as e:
        components["redis"] = {"status": "unhealthy", "details": str(e)}

    # OpenAI
    try:
        from app.integrations.openai_client import get_openai_client

        client = get_openai_client()
        components["openai"] = {"status": "configured", "details": "API key present"}
    except Exception as e:
        components["openai"] = {"status": "unconfigured", "details": str(e)}

    # S3
    try:
        from app.integrations.s3_client import get_s3_client
        from app.core.config import get_settings

        s3 = get_s3_client()
        settings = get_settings()
        s3.head_bucket(Bucket=settings.aws_s3_bucket)
        components["s3"] = {"status": "healthy", "details": f"Bucket: {settings.aws_s3_bucket}"}
    except Exception as e:
        components["s3"] = {"status": "unhealthy", "details": str(e)}

    overall = "healthy" if all(
        c.get("status") == "healthy" for c in components.values()
    ) else "degraded"

    return {
        "data": {
            "status": overall,
            "components": components,
        },
        "error": None,
        "message": "ok",
    }
