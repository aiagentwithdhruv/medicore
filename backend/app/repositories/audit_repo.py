"""Audit repository — Supabase data access for audit_logs and ai_decision_logs."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class AuditRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    # ── Audit Logs ──

    async def create_log(self, data: dict) -> dict:
        result = self.db.table("audit_logs").insert(data).execute()
        return result.data[0]

    async def query_logs(
        self,
        organization_id: str,
        actor_id: str | None = None,
        action: str | None = None,
        resource_type: str | None = None,
        start_time: str | None = None,
        end_time: str | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("audit_logs")
            .select("*", count="exact")
            .eq("organization_id", organization_id)
        )
        if actor_id:
            query = query.eq("actor_id", actor_id)
        if action:
            query = query.eq("action", action)
        if resource_type:
            query = query.eq("resource_type", resource_type)
        if start_time:
            query = query.gte("created_at", start_time)
        if end_time:
            query = query.lte("created_at", end_time)
        query = query.order("created_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    # ── AI Decision Logs ──

    async def create_ai_decision_log(self, data: dict) -> dict:
        result = self.db.table("ai_decision_logs").insert(data).execute()
        return result.data[0]

    async def query_ai_decisions(
        self,
        organization_id: str,
        decision_type: str | None = None,
        patient_id: str | None = None,
        start_time: str | None = None,
        end_time: str | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("ai_decision_logs")
            .select("*", count="exact")
            .eq("organization_id", organization_id)
        )
        if decision_type:
            query = query.eq("decision_type", decision_type)
        if patient_id:
            query = query.eq("patient_id", patient_id)
        if start_time:
            query = query.gte("created_at", start_time)
        if end_time:
            query = query.lte("created_at", end_time)
        query = query.order("created_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    # ── PHI Access Logs ──

    async def query_phi_access(
        self,
        organization_id: str,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[dict], int]:
        """Query audit logs filtered to PHI access actions."""
        phi_actions = [
            "patient.view",
            "patient.update",
            "report.view",
            "vitals.read",
            "medical_history.view",
        ]
        query = (
            self.db.table("audit_logs")
            .select("*", count="exact")
            .eq("organization_id", organization_id)
            .in_("action", phi_actions)
            .order("created_at", desc=True)
            .range(offset, offset + limit - 1)
        )
        result = query.execute()
        return result.data or [], result.count or 0


def get_audit_repo() -> AuditRepository:
    return AuditRepository()
