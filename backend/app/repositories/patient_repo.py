"""Patient repository — Supabase data access for patients, medical_history, consent_records."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class PatientRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    # ── Patient CRUD ──

    async def get_by_id(self, patient_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("patients")
            .select("*")
            .eq("id", patient_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        return result.data

    async def create(self, data: dict) -> dict:
        result = self.db.table("patients").insert(data).execute()
        return result.data[0]

    async def update(self, patient_id: str, organization_id: str, data: dict) -> dict | None:
        result = (
            self.db.table("patients")
            .update(data)
            .eq("id", patient_id)
            .eq("organization_id", organization_id)
            .execute()
        )
        return result.data[0] if result.data else None

    async def list_by_org(
        self,
        organization_id: str,
        department_id: str | None = None,
        status: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("patients")
            .select("*", count="exact")
            .eq("organization_id", organization_id)
        )
        if department_id:
            query = query.eq("department_id", department_id)
        if status:
            query = query.eq("status", status)
        query = query.order("created_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    # ── Medical History ──

    async def get_history(
        self, patient_id: str, organization_id: str, history_type: str | None = None
    ) -> list[dict]:
        query = (
            self.db.table("medical_history")
            .select("*")
            .eq("patient_id", patient_id)
            .eq("organization_id", organization_id)
        )
        if history_type:
            query = query.eq("type", history_type)
        query = query.order("created_at", desc=True)
        result = query.execute()
        return result.data or []

    async def add_history(self, data: dict) -> dict:
        result = self.db.table("medical_history").insert(data).execute()
        return result.data[0]

    # ── Consent ──

    async def get_consent(self, patient_id: str, organization_id: str) -> list[dict]:
        result = (
            self.db.table("consent_records")
            .select("*")
            .eq("patient_id", patient_id)
            .eq("organization_id", organization_id)
            .order("created_at", desc=True)
            .execute()
        )
        return result.data or []

    async def set_consent(self, data: dict) -> dict:
        # Upsert on patient_id + consent_type
        existing = (
            self.db.table("consent_records")
            .select("id")
            .eq("patient_id", data["patient_id"])
            .eq("organization_id", data["organization_id"])
            .eq("consent_type", data["consent_type"])
            .maybe_single()
            .execute()
        )
        if existing.data:
            result = (
                self.db.table("consent_records")
                .update(data)
                .eq("id", existing.data["id"])
                .execute()
            )
            return result.data[0]
        result = self.db.table("consent_records").insert(data).execute()
        return result.data[0]


def get_patient_repo() -> PatientRepository:
    return PatientRepository()
