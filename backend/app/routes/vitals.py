"""Vitals monitoring routes — ingestion, history, trends, WebSocket stubs."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect

from app.core.security import CurrentUser, UserRole, get_current_user, require_roles
from app.schemas.vitals import VitalsIngestRequest
from app.services.audit_service import AuditService, get_audit_service
from app.services.vitals_service import VitalsService, get_vitals_service

router = APIRouter(prefix="/vitals", tags=["vitals"])


@router.post("/ingest")
async def ingest_vitals(
    body: VitalsIngestRequest,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    vitals_service: Annotated[VitalsService, Depends(get_vitals_service)],
):
    readings = [r.model_dump(mode="json") for r in body.readings]
    result = await vitals_service.ingest_vitals(
        organization_id=current_user.organization_id,
        patient_id=body.patient_id,
        readings=readings,
        recorded_by=body.recorded_by,
        notes=body.notes,
    )
    return {"data": result, "error": None, "message": "ok"}


@router.get("/{patient_id}")
async def get_vitals_history(
    patient_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    vitals_service: Annotated[VitalsService, Depends(get_vitals_service)],
    audit_service: Annotated[AuditService, Depends(get_audit_service)],
    vital_type: str | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
):
    readings, total = await vitals_service.get_vitals(
        patient_id=patient_id,
        organization_id=current_user.organization_id,
        vital_type=vital_type,
        start_time=start_time,
        end_time=end_time,
        page=page,
        page_size=page_size,
    )

    await audit_service.log_action(
        organization_id=current_user.organization_id,
        actor_id=current_user.user_id,
        actor_role=current_user.role.value,
        action="vitals.read",
        resource_type="vitals",
        resource_id=patient_id,
    )

    return {
        "data": {"items": readings, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.get("/{patient_id}/latest")
async def get_latest_vitals(
    patient_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    vitals_service: Annotated[VitalsService, Depends(get_vitals_service)],
):
    latest = await vitals_service.get_latest(patient_id, current_user.organization_id)
    return {"data": latest, "error": None, "message": "ok"}


@router.get("/{patient_id}/trends")
async def get_vitals_trends(
    patient_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.NURSE)),
    ],
    vitals_service: Annotated[VitalsService, Depends(get_vitals_service)],
    vital_type: str = Query(...),
    days: int = Query(default=7, ge=1, le=90),
):
    trends = await vitals_service.get_trends(
        patient_id, current_user.organization_id, vital_type, days
    )
    return {"data": trends, "error": None, "message": "ok"}


@router.websocket("/ws/vitals/{patient_id}")
async def ws_vitals_patient(websocket: WebSocket, patient_id: str):
    """WebSocket stub for live vitals stream of a single patient."""
    await websocket.accept()
    try:
        await websocket.send_json({
            "event": "connected",
            "patient_id": patient_id,
            "message": "Live vitals stream connected. Waiting for updates...",
        })
        while True:
            data = await websocket.receive_text()
            # In production: process incoming data or keep alive
    except WebSocketDisconnect:
        pass


@router.websocket("/ws/vitals/dashboard")
async def ws_vitals_dashboard(websocket: WebSocket):
    """WebSocket stub for multi-patient vitals dashboard."""
    await websocket.accept()
    try:
        await websocket.send_json({
            "event": "connected",
            "message": "Dashboard vitals stream connected. Waiting for updates...",
        })
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        pass
