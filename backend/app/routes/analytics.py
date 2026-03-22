"""Analytics routes — dashboard, alerts, AI performance, department, compliance."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.security import CurrentUser, UserRole, require_roles
from app.services.analytics_service import AnalyticsService, get_analytics_service

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/dashboard")
async def get_dashboard(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN, UserRole.DOCTOR)),
    ],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
):
    result = await analytics_service.get_dashboard(current_user.organization_id)
    return {"data": result, "error": None, "message": "ok"}


@router.get("/alerts")
async def get_alert_analytics(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
):
    result = await analytics_service.get_alert_analytics(current_user.organization_id)
    return {"data": result, "error": None, "message": "ok"}


@router.get("/ai-performance")
async def get_ai_performance(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
):
    result = await analytics_service.get_ai_performance(current_user.organization_id)
    return {"data": result, "error": None, "message": "ok"}


@router.get("/department/{department_id}")
async def get_department_metrics(
    department_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN, UserRole.DOCTOR)),
    ],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
):
    result = await analytics_service.get_department_metrics(
        department_id, current_user.organization_id
    )
    return {"data": result, "error": None, "message": "ok"}


@router.get("/compliance")
async def get_compliance_summary(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
):
    result = await analytics_service.get_compliance_summary(current_user.organization_id)
    return {"data": result, "error": None, "message": "ok"}
