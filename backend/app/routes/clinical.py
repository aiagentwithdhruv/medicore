"""Clinical decision support routes — drug interactions, dosage, treatment, ICD-10."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.security import CurrentUser, UserRole, require_roles
from app.schemas.clinical import (
    DosageCheckRequest,
    DrugInteractionRequest,
    TreatmentSuggestRequest,
)
from app.services.clinical_service import ClinicalService, get_clinical_service

router = APIRouter(prefix="/clinical", tags=["clinical"])


@router.post("/drug-interactions")
async def check_drug_interactions(
    body: DrugInteractionRequest,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.NURSE)),
    ],
    clinical_service: Annotated[ClinicalService, Depends(get_clinical_service)],
):
    result = await clinical_service.check_drug_interactions(
        organization_id=current_user.organization_id,
        patient_id=body.patient_id,
        medications=body.medications,
        new_medication=body.new_medication,
        checked_by=current_user.user_id,
    )
    return {"data": result, "error": None, "message": "ok"}


@router.post("/dosage-check")
async def check_dosage(
    body: DosageCheckRequest,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.NURSE)),
    ],
    clinical_service: Annotated[ClinicalService, Depends(get_clinical_service)],
):
    result = await clinical_service.check_dosage(
        organization_id=current_user.organization_id,
        patient_id=body.patient_id,
        medication=body.medication,
        dosage=body.dosage,
        frequency=body.frequency,
    )
    return {"data": result, "error": None, "message": "ok"}


@router.post("/treatment-suggest")
async def suggest_treatment(
    body: TreatmentSuggestRequest,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR)),
    ],
    clinical_service: Annotated[ClinicalService, Depends(get_clinical_service)],
):
    result = await clinical_service.suggest_treatment(
        organization_id=current_user.organization_id,
        patient_id=body.patient_id,
        condition=body.condition,
        current_medications=body.current_medications,
        notes=body.notes,
    )
    return {"data": result, "error": None, "message": "ok"}


@router.get("/icd10/search")
async def search_icd10(
    q: str = Query(..., min_length=2),
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR)),
    ] = None,
    clinical_service: Annotated[ClinicalService, Depends(get_clinical_service)] = None,
):
    results = await clinical_service.search_icd10(q)
    return {"data": results, "error": None, "message": "ok"}
