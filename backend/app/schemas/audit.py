"""Audit and compliance schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class AuditLogResponse(BaseModel):
    id: str
    actor_id: str | None = None
    actor_role: str | None = None
    action: str
    resource_type: str
    resource_id: str | None = None
    details: dict | None = None
    ip_address: str | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class AIDecisionLogResponse(BaseModel):
    id: str
    patient_id: str | None = None
    decision_type: str
    model: str
    output_summary: str
    confidence: float | None = None
    cost_usd: float | None = None
    latency_ms: int | None = None
    success: bool = True
    created_at: datetime | None = None

    model_config = {"from_attributes": True}
