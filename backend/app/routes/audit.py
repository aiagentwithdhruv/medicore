"""Audit routes — logs, AI decisions, PHI access."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.security import CurrentUser, UserRole, require_roles
from app.services.audit_service import AuditService, get_audit_service

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get("/logs")
async def query_audit_logs(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    audit_service: Annotated[AuditService, Depends(get_audit_service)],
    actor_id: str | None = None,
    action: str | None = None,
    resource_type: str | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
):
    offset = (page - 1) * page_size
    logs, total = await audit_service.query_logs(
        organization_id=current_user.organization_id,
        actor_id=actor_id,
        action=action,
        resource_type=resource_type,
        start_time=start_time,
        end_time=end_time,
        offset=offset,
        limit=page_size,
    )
    return {
        "data": {"items": logs, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.get("/ai-decisions")
async def query_ai_decisions(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN, UserRole.DOCTOR)),
    ],
    audit_service: Annotated[AuditService, Depends(get_audit_service)],
    decision_type: str | None = None,
    patient_id: str | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
):
    offset = (page - 1) * page_size
    decisions, total = await audit_service.query_ai_decisions(
        organization_id=current_user.organization_id,
        decision_type=decision_type,
        patient_id=patient_id,
        start_time=start_time,
        end_time=end_time,
        offset=offset,
        limit=page_size,
    )
    return {
        "data": {"items": decisions, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.get("/phi-access")
async def query_phi_access(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    audit_service: Annotated[AuditService, Depends(get_audit_service)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
):
    offset = (page - 1) * page_size
    logs, total = await audit_service.query_phi_access(
        organization_id=current_user.organization_id,
        offset=offset,
        limit=page_size,
    )
    return {
        "data": {"items": logs, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }
