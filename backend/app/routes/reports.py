"""Medical report routes — upload, analysis, review."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile

from app.core.security import CurrentUser, UserRole, get_current_user, require_roles
from app.schemas.reports import ReportReviewRequest
from app.services.audit_service import AuditService, get_audit_service
from app.services.report_service import ReportService, get_report_service

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("/upload")
async def upload_report(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.LAB_TECH, UserRole.NURSE, UserRole.DOCTOR)),
    ],
    report_service: Annotated[ReportService, Depends(get_report_service)],
    file: UploadFile = File(...),
    patient_id: str = Form(...),
    report_type: str = Form(...),
    report_date: str | None = Form(default=None),
    notes: str | None = Form(default=None),
):
    file_bytes = await file.read()
    result = await report_service.upload_report(
        organization_id=current_user.organization_id,
        patient_id=patient_id,
        file_bytes=file_bytes,
        file_name=file.filename or "report.pdf",
        report_type=report_type,
        uploaded_by=current_user.user_id,
        report_date=report_date,
        notes=notes,
        content_type=file.content_type or "application/pdf",
    )
    return {"data": result, "error": None, "message": "ok"}


@router.get("/{patient_id}")
async def get_patient_reports(
    patient_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    report_service: Annotated[ReportService, Depends(get_report_service)],
    audit_service: Annotated[AuditService, Depends(get_audit_service)],
    request: Request,
    report_type: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    reports, total = await report_service.get_patient_reports(
        patient_id=patient_id,
        organization_id=current_user.organization_id,
        report_type=report_type,
        page=page,
        page_size=page_size,
    )

    await audit_service.log_action(
        organization_id=current_user.organization_id,
        actor_id=current_user.user_id,
        actor_role=current_user.role.value,
        action="report.view",
        resource_type="medical_reports",
        resource_id=patient_id,
        ip_address=request.client.host if request.client else None,
    )

    return {
        "data": {"items": reports, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.get("/{report_id}/detail")
async def get_report_detail(
    report_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    report_service: Annotated[ReportService, Depends(get_report_service)],
):
    result = await report_service.get_report_detail(report_id, current_user.organization_id)
    return {"data": result, "error": None, "message": "ok"}


@router.post("/{report_id}/analyze")
async def trigger_analysis(
    report_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR)),
    ],
    report_service: Annotated[ReportService, Depends(get_report_service)],
):
    result = await report_service.analyze_report(report_id, current_user.organization_id)
    return {"data": result, "error": None, "message": "ok"}


@router.patch("/{report_id}/review")
async def review_report(
    report_id: str,
    body: ReportReviewRequest,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR)),
    ],
    report_service: Annotated[ReportService, Depends(get_report_service)],
):
    result = await report_service.review_report(
        report_id=report_id,
        organization_id=current_user.organization_id,
        doctor_id=current_user.user_id,
        status=body.status,
        notes=body.notes,
    )
    return {"data": result, "error": None, "message": "ok"}
