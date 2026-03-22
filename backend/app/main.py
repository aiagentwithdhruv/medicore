"""MediCore — AI Medical Assistant & Patient Monitoring System.

FastAPI application entry point.
"""

from __future__ import annotations

import structlog
from fastapi import FastAPI

from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.middleware import setup_middleware

logger = structlog.get_logger()


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="MediCore API",
        description="AI-powered medical assistant and patient monitoring system",
        version="1.0.0",
        docs_url="/api/v1/docs" if not settings.is_production else None,
        redoc_url="/api/v1/redoc" if not settings.is_production else None,
        openapi_url="/api/v1/openapi.json" if not settings.is_production else None,
    )

    # Register exception handlers
    register_exception_handlers(app)

    # Setup middleware (CORS, logging)
    setup_middleware(app)

    # Include all routers under /api/v1
    from app.routes.health import router as health_router
    from app.routes.auth import router as auth_router
    from app.routes.patients import router as patients_router
    from app.routes.symptoms import router as symptoms_router
    from app.routes.vitals import router as vitals_router
    from app.routes.alerts import router as alerts_router
    from app.routes.reports import router as reports_router
    from app.routes.knowledge import router as knowledge_router
    from app.routes.clinical import router as clinical_router
    from app.routes.notifications import router as notifications_router
    from app.routes.admin import router as admin_router
    from app.routes.analytics import router as analytics_router
    from app.routes.audit import router as audit_router

    api_prefix = "/api/v1"
    app.include_router(health_router, prefix=api_prefix)
    app.include_router(auth_router, prefix=api_prefix)
    app.include_router(patients_router, prefix=api_prefix)
    app.include_router(symptoms_router, prefix=api_prefix)
    app.include_router(vitals_router, prefix=api_prefix)
    app.include_router(alerts_router, prefix=api_prefix)
    app.include_router(reports_router, prefix=api_prefix)
    app.include_router(knowledge_router, prefix=api_prefix)
    app.include_router(clinical_router, prefix=api_prefix)
    app.include_router(notifications_router, prefix=api_prefix)
    app.include_router(admin_router, prefix=api_prefix)
    app.include_router(analytics_router, prefix=api_prefix)
    app.include_router(audit_router, prefix=api_prefix)

    @app.on_event("startup")
    async def startup():
        logger.info(
            "app_startup",
            app_name=settings.app_name,
            env=settings.app_env,
        )
        # Validate critical settings at startup
        assert settings.supabase_url, "SUPABASE_URL must be set"
        assert settings.openai_api_key, "OPENAI_API_KEY must be set"
        assert settings.encryption_key, "ENCRYPTION_KEY must be set"
        assert settings.jwt_secret, "JWT_SECRET must be set"
        logger.info("startup_validation_passed")

    @app.on_event("shutdown")
    async def shutdown():
        logger.info("app_shutdown")

    return app


app = create_app()
