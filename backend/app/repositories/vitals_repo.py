"""Vitals repository — Supabase data access for vitals_readings and vitals_thresholds."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class VitalsRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    async def create_readings(self, readings: list[dict]) -> list[dict]:
        result = self.db.table("vitals_readings").insert(readings).execute()
        return result.data or []

    async def get_by_patient(
        self,
        patient_id: str,
        organization_id: str,
        vital_type: str | None = None,
        start_time: str | None = None,
        end_time: str | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("vitals_readings")
            .select("*", count="exact")
            .eq("patient_id", patient_id)
            .eq("organization_id", organization_id)
        )
        if vital_type:
            query = query.eq("vital_type", vital_type)
        if start_time:
            query = query.gte("recorded_at", start_time)
        if end_time:
            query = query.lte("recorded_at", end_time)
        query = query.order("recorded_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    async def get_latest(self, patient_id: str, organization_id: str) -> list[dict]:
        """Get latest reading for each vital type for a patient."""
        vital_types = [
            "heart_rate",
            "blood_pressure_systolic",
            "blood_pressure_diastolic",
            "spo2",
            "temperature",
            "respiratory_rate",
            "blood_glucose",
        ]
        latest: list[dict] = []
        for vt in vital_types:
            result = (
                self.db.table("vitals_readings")
                .select("*")
                .eq("patient_id", patient_id)
                .eq("organization_id", organization_id)
                .eq("vital_type", vt)
                .order("recorded_at", desc=True)
                .limit(1)
                .execute()
            )
            if result.data:
                latest.append(result.data[0])
        return latest

    async def get_thresholds(
        self, patient_id: str, organization_id: str
    ) -> list[dict]:
        result = (
            self.db.table("vitals_thresholds")
            .select("*")
            .eq("patient_id", patient_id)
            .eq("organization_id", organization_id)
            .execute()
        )
        return result.data or []

    async def get_department_thresholds(
        self, department_id: str, organization_id: str
    ) -> dict | None:
        result = (
            self.db.table("departments")
            .select("vitals_thresholds")
            .eq("id", department_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        if result.data:
            return result.data.get("vitals_thresholds")
        return None


def get_vitals_repo() -> VitalsRepository:
    return VitalsRepository()
