"""Analytics and dashboard schemas."""

from __future__ import annotations

from pydantic import BaseModel


class DepartmentStat(BaseModel):
    department_id: str
    department_name: str
    patient_count: int
    active_alerts: int


class DashboardResponse(BaseModel):
    total_patients: int
    active_alerts: int
    ai_interactions_today: int
    avg_response_time: float | None = None
    department_stats: list[DepartmentStat]


class AIPerformanceResponse(BaseModel):
    total_decisions: int
    avg_confidence: float | None = None
    avg_cost_usd: float | None = None
    avg_latency_ms: float | None = None
    accuracy_rate: float | None = None
    decisions_by_type: dict
