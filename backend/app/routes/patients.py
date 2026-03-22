"""Patient routes — CRUD, history, encounters, timeline, consent."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request

from app.core.security import CurrentUser, UserRole, get_current_user, require_roles
from app.schemas.patient import (
    ConsentCreate,
    EncounterCreate,
    MedicalHistoryCreate,
    PatientCreate,
    PatientUpdate,
)
from app.services.audit_service import AuditService, get_audit_service
from app.services.patient_service import PatientService, get_patient_service

router = APIRouter(prefix="/patients", tags=["patients"])


@router.get("")
async def list_patients(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
    department_id: str | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    patients, total = await patient_service.list_patients(
        organization_id=current_user.organization_id,
        department_id=department_id,
        status=status,
        page=page,
        page_size=page_size,
    )
    return {
        "data": {"items": patients, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.get("/{patient_id}")
async def get_patient(
    patient_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
    audit_service: Annotated[AuditService, Depends(get_audit_service)],
    request: Request,
):
    patient = await patient_service.get_patient(patient_id, current_user.organization_id)

    await audit_service.log_action(
        organization_id=current_user.organization_id,
        actor_id=current_user.user_id,
        actor_role=current_user.role.value,
        action="patient.view",
        resource_type="patient",
        resource_id=patient_id,
        ip_address=request.client.host if request.client else None,
    )

    return {"data": patient, "error": None, "message": "ok"}


@router.post("")
async def create_patient(
    body: PatientCreate,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
):
    patient = await patient_service.create_patient(
        organization_id=current_user.organization_id,
        data=body.model_dump(),
    )
    return {"data": patient, "error": None, "message": "ok"}


@router.patch("/{patient_id}")
async def update_patient(
    patient_id: str,
    body: PatientUpdate,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
):
    patient = await patient_service.update_patient(
        patient_id=patient_id,
        organization_id=current_user.organization_id,
        data=body.model_dump(exclude_unset=True),
    )
    return {"data": patient, "error": None, "message": "ok"}


@router.get("/{patient_id}/history")
async def get_medical_history(
    patient_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
    audit_service: Annotated[AuditService, Depends(get_audit_service)],
    request: Request,
    history_type: str | None = None,
):
    history = await patient_service.get_medical_history(
        patient_id, current_user.organization_id, history_type
    )

    await audit_service.log_action(
        organization_id=current_user.organization_id,
        actor_id=current_user.user_id,
        actor_role=current_user.role.value,
        action="medical_history.view",
        resource_type="medical_history",
        resource_id=patient_id,
        ip_address=request.client.host if request.client else None,
    )

    return {"data": history, "error": None, "message": "ok"}


@router.post("/{patient_id}/history")
async def add_medical_history(
    patient_id: str,
    body: MedicalHistoryCreate,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
):
    record = await patient_service.add_medical_history(
        patient_id=patient_id,
        organization_id=current_user.organization_id,
        recorded_by=current_user.user_id,
        data=body.model_dump(),
    )
    return {"data": record, "error": None, "message": "ok"}


@router.get("/{patient_id}/encounters")
async def list_encounters(
    patient_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    encounters, total = await patient_service.get_encounters(
        patient_id, current_user.organization_id, page=page, page_size=page_size
    )
    return {
        "data": {"items": encounters, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.post("/{patient_id}/encounters")
async def create_encounter(
    patient_id: str,
    body: EncounterCreate,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.NURSE, UserRole.DOCTOR)),
    ],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
):
    encounter = await patient_service.create_encounter(
        patient_id=patient_id,
        organization_id=current_user.organization_id,
        data=body.model_dump(),
    )
    return {"data": encounter, "error": None, "message": "ok"}


@router.get("/{patient_id}/timeline")
async def get_timeline(
    patient_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
):
    timeline = await patient_service.get_timeline(patient_id, current_user.organization_id)
    return {"data": timeline, "error": None, "message": "ok"}


@router.post("/{patient_id}/consent")
async def record_consent(
    patient_id: str,
    body: ConsentCreate,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
):
    consent = await patient_service.set_consent(
        patient_id=patient_id,
        organization_id=current_user.organization_id,
        recorded_by=current_user.user_id,
        consent_type=body.consent_type,
        granted=body.granted,
    )
    return {"data": consent, "error": None, "message": "ok"}


@router.get("/{patient_id}/consent")
async def get_consent(
    patient_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    patient_service: Annotated[PatientService, Depends(get_patient_service)],
):
    consents = await patient_service.get_consent(patient_id, current_user.organization_id)
    return {"data": consents, "error": None, "message": "ok"}
