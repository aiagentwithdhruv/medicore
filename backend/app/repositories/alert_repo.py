"""Alert repository — Supabase data access for alerts table."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class AlertRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    async def create(self, data: dict) -> dict:
        result = self.db.table("alerts").insert(data).execute()
        return result.data[0]

    async def get_by_id(self, alert_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("alerts")
            .select("*")
            .eq("id", alert_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        return result.data

    async def update_status(self, alert_id: str, organization_id: str, data: dict) -> dict | None:
        result = (
            self.db.table("alerts")
            .update(data)
            .eq("id", alert_id)
            .eq("organization_id", organization_id)
            .execute()
        )
        return result.data[0] if result.data else None

    async def list_by_org(
        self,
        organization_id: str,
        severity: str | None = None,
        status: str | None = None,
        patient_id: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("alerts")
            .select("*", count="exact")
            .eq("organization_id", organization_id)
        )
        if severity:
            query = query.eq("severity", severity)
        if status:
            query = query.eq("status", status)
        if patient_id:
            query = query.eq("patient_id", patient_id)
        query = query.order("created_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    async def get_active(self, organization_id: str) -> list[dict]:
        result = (
            self.db.table("alerts")
            .select("*")
            .eq("organization_id", organization_id)
            .in_("status", ["active", "acknowledged"])
            .order("created_at", desc=True)
            .execute()
        )
        return result.data or []

    async def get_stats(self, organization_id: str) -> dict:
        total_q = (
            self.db.table("alerts")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .execute()
        )
        active_q = (
            self.db.table("alerts")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .eq("status", "active")
            .execute()
        )
        ack_q = (
            self.db.table("alerts")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .eq("status", "acknowledged")
            .execute()
        )
        resolved_q = (
            self.db.table("alerts")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .eq("status", "resolved")
            .execute()
        )
        fp_q = (
            self.db.table("alerts")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .eq("status", "false_positive")
            .execute()
        )
        total = total_q.count or 0
        false_positives = fp_q.count or 0
        return {
            "total": total,
            "active": active_q.count or 0,
            "acknowledged": ack_q.count or 0,
            "resolved": resolved_q.count or 0,
            "false_positive_rate": (false_positives / total) if total > 0 else 0.0,
        }


def get_alert_repo() -> AlertRepository:
    return AlertRepository()
