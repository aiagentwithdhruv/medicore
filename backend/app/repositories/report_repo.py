"""Report repository — Supabase data access for medical_reports and report_analyses."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class ReportRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    async def create(self, data: dict) -> dict:
        result = self.db.table("medical_reports").insert(data).execute()
        return result.data[0]

    async def get_by_id(self, report_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("medical_reports")
            .select("*")
            .eq("id", report_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        return result.data

    async def get_by_patient(
        self,
        patient_id: str,
        organization_id: str,
        report_type: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("medical_reports")
            .select("*", count="exact")
            .eq("patient_id", patient_id)
            .eq("organization_id", organization_id)
        )
        if report_type:
            query = query.eq("report_type", report_type)
        query = query.order("created_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    async def update_status(self, report_id: str, organization_id: str, status: str) -> dict | None:
        result = (
            self.db.table("medical_reports")
            .update({"status": status})
            .eq("id", report_id)
            .eq("organization_id", organization_id)
            .execute()
        )
        return result.data[0] if result.data else None

    # ── Report Analysis ──

    async def create_analysis(self, data: dict) -> dict:
        result = self.db.table("report_analyses").insert(data).execute()
        return result.data[0]

    async def get_analysis(self, report_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("report_analyses")
            .select("*")
            .eq("report_id", report_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        return result.data

    async def update_analysis(self, analysis_id: str, data: dict) -> dict | None:
        result = (
            self.db.table("report_analyses")
            .update(data)
            .eq("id", analysis_id)
            .execute()
        )
        return result.data[0] if result.data else None

    async def update_review(
        self, report_id: str, organization_id: str, data: dict
    ) -> dict | None:
        result = (
            self.db.table("report_analyses")
            .update(data)
            .eq("report_id", report_id)
            .eq("organization_id", organization_id)
            .execute()
        )
        return result.data[0] if result.data else None


def get_report_repo() -> ReportRepository:
    return ReportRepository()
