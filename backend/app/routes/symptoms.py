"""Symptom analysis routes."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.security import CurrentUser, UserRole, get_current_user, require_roles
from app.schemas.symptoms import SymptomAnalysisRequest
from app.services.symptom_service import SymptomService, get_symptom_service

router = APIRouter(prefix="/symptoms", tags=["symptoms"])


@router.post("/analyze")
async def analyze_symptoms(
    body: SymptomAnalysisRequest,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.PATIENT, UserRole.NURSE, UserRole.DOCTOR)),
    ],
    symptom_service: Annotated[SymptomService, Depends(get_symptom_service)],
):
    result = await symptom_service.analyze_symptoms(
        organization_id=current_user.organization_id,
        patient_id=body.patient_id,
        symptoms_text=body.symptoms_text,
        duration=body.duration,
        severity=body.severity,
        additional_context=body.additional_context,
    )
    return {"data": result, "error": None, "message": "ok"}


@router.get("/history/{patient_id}")
async def get_symptom_history(
    patient_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.NURSE)),
    ],
    symptom_service: Annotated[SymptomService, Depends(get_symptom_service)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    offset = (page - 1) * page_size
    analyses, total = await symptom_service.get_history(
        patient_id, current_user.organization_id, offset=offset, limit=page_size
    )
    return {
        "data": {"items": analyses, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.get("/{analysis_id}")
async def get_analysis(
    analysis_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    symptom_service: Annotated[SymptomService, Depends(get_symptom_service)],
):
    result = await symptom_service.get_analysis(analysis_id, current_user.organization_id)
    if not result:
        from app.core.exceptions import NotFoundError
        raise NotFoundError("SymptomAnalysis", analysis_id)
    return {"data": result, "error": None, "message": "ok"}
