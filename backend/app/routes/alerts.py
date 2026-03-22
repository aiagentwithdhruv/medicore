"""Alert management routes."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.security import CurrentUser, UserRole, require_roles
from app.schemas.alerts import AlertAcknowledgeRequest, AlertResolveRequest
from app.services.alert_service import AlertService, get_alert_service

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("")
async def list_alerts(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    alert_service: Annotated[AlertService, Depends(get_alert_service)],
    severity: str | None = None,
    status: str | None = None,
    patient_id: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    alerts, total = await alert_service.list_alerts(
        organization_id=current_user.organization_id,
        severity=severity,
        status=status,
        patient_id=patient_id,
        page=page,
        page_size=page_size,
    )
    return {
        "data": {"items": alerts, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.get("/active")
async def get_active_alerts(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    alert_service: Annotated[AlertService, Depends(get_alert_service)],
):
    alerts = await alert_service.get_active(current_user.organization_id)
    return {"data": alerts, "error": None, "message": "ok"}


@router.get("/stats")
async def get_alert_stats(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN, UserRole.DOCTOR)),
    ],
    alert_service: Annotated[AlertService, Depends(get_alert_service)],
):
    stats = await alert_service.get_stats(current_user.organization_id)
    return {"data": stats, "error": None, "message": "ok"}


@router.get("/{alert_id}")
async def get_alert(
    alert_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    alert_service: Annotated[AlertService, Depends(get_alert_service)],
):
    alert = await alert_service.get_alert(alert_id, current_user.organization_id)
    return {"data": alert, "error": None, "message": "ok"}


@router.post("/{alert_id}/acknowledge")
async def acknowledge_alert(
    alert_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR)),
    ],
    alert_service: Annotated[AlertService, Depends(get_alert_service)],
    body: AlertAcknowledgeRequest | None = None,
):
    result = await alert_service.acknowledge_alert(
        alert_id=alert_id,
        organization_id=current_user.organization_id,
        user_id=current_user.user_id,
        notes=body.notes if body else None,
    )
    return {"data": result, "error": None, "message": "ok"}


@router.post("/{alert_id}/resolve")
async def resolve_alert(
    alert_id: str,
    body: AlertResolveRequest,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR)),
    ],
    alert_service: Annotated[AlertService, Depends(get_alert_service)],
):
    result = await alert_service.resolve_alert(
        alert_id=alert_id,
        organization_id=current_user.organization_id,
        user_id=current_user.user_id,
        resolution_notes=body.resolution_notes,
    )
    return {"data": result, "error": None, "message": "ok"}


@router.post("/{alert_id}/escalate")
async def escalate_alert(
    alert_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    alert_service: Annotated[AlertService, Depends(get_alert_service)],
):
    result = await alert_service.escalate_alert(
        alert_id=alert_id,
        organization_id=current_user.organization_id,
    )
    return {"data": result, "error": None, "message": "ok"}
