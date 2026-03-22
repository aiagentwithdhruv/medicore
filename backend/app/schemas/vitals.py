"""Vitals monitoring schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


class VitalReading(BaseModel):
    type: str
    value: float
    unit: str
    recorded_at: datetime


class VitalsIngestRequest(BaseModel):
    patient_id: str
    readings: list[VitalReading] = Field(min_length=1)
    recorded_by: str
    notes: str | None = None


class VitalsIngestResponse(BaseModel):
    patient_id: str
    readings_count: int
    alerts_triggered: list[dict]


class VitalsResponse(BaseModel):
    id: str
    patient_id: str
    vital_type: str
    value: float
    unit: str
    recorded_at: datetime
    source: str | None = None
    notes: str | None = None

    model_config = {"from_attributes": True}


class VitalsTrendResponse(BaseModel):
    vital_type: str
    readings: list[dict]
    average: float
    min: float
    max: float
    direction: str  # increasing, decreasing, stable
