"""Medical report schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


class ReportUploadResponse(BaseModel):
    id: str
    patient_id: str
    report_type: str
    file_url: str
    status: str
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class AbnormalValue(BaseModel):
    parameter: str
    value: float | str
    unit: str
    reference_range: str
    severity: str
    clinical_significance: str


class ReportAnalysis(BaseModel):
    summary_patient: str
    summary_doctor: str
    abnormal_values: list[AbnormalValue]
    trend_comparison: dict | None = None
    sources: list[dict]
    confidence: float = Field(ge=0.0, le=1.0)


class ReportDetailResponse(BaseModel):
    id: str
    patient_id: str
    report_type: str
    file_url: str
    status: str
    ai_analysis: ReportAnalysis | None = None
    doctor_review: dict | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class ReportReviewRequest(BaseModel):
    status: str = Field(pattern="^(validated|modified|rejected)$")
    notes: str | None = None
