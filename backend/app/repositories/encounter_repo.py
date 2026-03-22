"""Encounter repository — Supabase data access for encounters table."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class EncounterRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    async def create(self, data: dict) -> dict:
        result = self.db.table("encounters").insert(data).execute()
        return result.data[0]

    async def get_by_id(self, encounter_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("encounters")
            .select("*")
            .eq("id", encounter_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        return result.data

    async def get_by_patient(
        self,
        patient_id: str,
        organization_id: str,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("encounters")
            .select("*", count="exact")
            .eq("patient_id", patient_id)
            .eq("organization_id", organization_id)
            .order("started_at", desc=True)
            .range(offset, offset + limit - 1)
        )
        result = query.execute()
        return result.data or [], result.count or 0

    async def update(self, encounter_id: str, organization_id: str, data: dict) -> dict | None:
        result = (
            self.db.table("encounters")
            .update(data)
            .eq("id", encounter_id)
            .eq("organization_id", organization_id)
            .execute()
        )
        return result.data[0] if result.data else None


def get_encounter_repo() -> EncounterRepository:
    return EncounterRepository()
