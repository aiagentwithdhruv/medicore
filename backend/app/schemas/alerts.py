"""Alert system schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class AlertResponse(BaseModel):
    id: str
    patient_id: str
    alert_type: str
    severity: str
    title: str
    message: str
    trigger_data: dict
    status: str
    acknowledged_by: str | None = None
    acknowledged_at: datetime | None = None
    resolved_by: str | None = None
    resolved_at: datetime | None = None
    resolution_notes: str | None = None
    escalated: bool = False
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class AlertAcknowledgeRequest(BaseModel):
    notes: str | None = None


class AlertResolveRequest(BaseModel):
    resolution_notes: str


class AlertStatsResponse(BaseModel):
    total: int
    active: int
    acknowledged: int
    resolved: int
    avg_response_time_seconds: float | None = None
    false_positive_rate: float | None = None
