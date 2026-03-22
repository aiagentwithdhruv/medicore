"""Analytics service — dashboard metrics, AI performance, department stats."""

from __future__ import annotations

from datetime import datetime, timezone

import structlog

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class AnalyticsService:
    def __init__(self):
        self.db = get_supabase()

    async def get_dashboard(self, organization_id: str) -> dict:
        """Aggregate dashboard metrics."""
        # Total patients
        patients_q = (
            self.db.table("patients")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .eq("status", "active")
            .execute()
        )

        # Active alerts
        alerts_q = (
            self.db.table("alerts")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .in_("status", ["active", "acknowledged"])
            .execute()
        )

        # AI interactions today
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        ai_q = (
            self.db.table("ai_decision_logs")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .gte("created_at", f"{today}T00:00:00Z")
            .execute()
        )

        # Department stats
        departments_q = (
            self.db.table("departments")
            .select("id, name")
            .eq("organization_id", organization_id)
            .execute()
        )

        dept_stats = []
        for dept in departments_q.data or []:
            dept_patients = (
                self.db.table("patients")
                .select("id", count="exact")
                .eq("organization_id", organization_id)
                .eq("department_id", dept["id"])
                .eq("status", "active")
                .execute()
            )
            dept_alerts = (
                self.db.table("alerts")
                .select("id", count="exact")
                .eq("organization_id", organization_id)
                .in_("status", ["active", "acknowledged"])
                .execute()
            )
            dept_stats.append({
                "department_id": dept["id"],
                "department_name": dept["name"],
                "patient_count": dept_patients.count or 0,
                "active_alerts": dept_alerts.count or 0,
            })

        return {
            "total_patients": patients_q.count or 0,
            "active_alerts": alerts_q.count or 0,
            "ai_interactions_today": ai_q.count or 0,
            "avg_response_time": None,
            "department_stats": dept_stats,
        }

    async def get_ai_performance(self, organization_id: str) -> dict:
        """AI decision metrics."""
        result = (
            self.db.table("ai_decision_logs")
            .select("*")
            .eq("organization_id", organization_id)
            .order("created_at", desc=True)
            .limit(1000)
            .execute()
        )
        logs = result.data or []

        if not logs:
            return {
                "total_decisions": 0,
                "avg_confidence": None,
                "avg_cost_usd": None,
                "avg_latency_ms": None,
                "accuracy_rate": None,
                "decisions_by_type": {},
            }

        confidences = [l["confidence"] for l in logs if l.get("confidence") is not None]
        costs = [l["cost_usd"] for l in logs if l.get("cost_usd") is not None]
        latencies = [l["latency_ms"] for l in logs if l.get("latency_ms") is not None]
        successes = [l for l in logs if l.get("success")]

        # Count by decision type
        by_type: dict[str, int] = {}
        for log in logs:
            dt = log.get("decision_type", "unknown")
            by_type[dt] = by_type.get(dt, 0) + 1

        return {
            "total_decisions": len(logs),
            "avg_confidence": round(sum(confidences) / len(confidences), 3) if confidences else None,
            "avg_cost_usd": round(sum(costs) / len(costs), 5) if costs else None,
            "avg_latency_ms": round(sum(latencies) / len(latencies), 1) if latencies else None,
            "accuracy_rate": round(len(successes) / len(logs), 3) if logs else None,
            "decisions_by_type": by_type,
        }

    async def get_alert_analytics(self, organization_id: str) -> dict:
        """Alert-specific analytics."""
        from app.repositories.alert_repo import AlertRepository

        alert_repo = AlertRepository()
        return await alert_repo.get_stats(organization_id)

    async def get_department_metrics(self, department_id: str, organization_id: str) -> dict:
        """Department-specific metrics."""
        patients_q = (
            self.db.table("patients")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .eq("department_id", department_id)
            .eq("status", "active")
            .execute()
        )
        alerts_q = (
            self.db.table("alerts")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .in_("status", ["active", "acknowledged"])
            .execute()
        )
        return {
            "department_id": department_id,
            "patient_count": patients_q.count or 0,
            "active_alerts": alerts_q.count or 0,
        }

    async def get_compliance_summary(self, organization_id: str) -> dict:
        """Compliance audit summary."""
        from app.repositories.audit_repo import AuditRepository

        audit_repo = AuditRepository()

        # Total audit log entries
        logs, total_logs = await audit_repo.query_logs(
            organization_id=organization_id, limit=1
        )

        # PHI access entries
        phi_logs, total_phi = await audit_repo.query_phi_access(
            organization_id=organization_id, limit=1
        )

        # Consent records
        consent_q = (
            self.db.table("consent_records")
            .select("id", count="exact")
            .eq("organization_id", organization_id)
            .execute()
        )

        return {
            "total_audit_entries": total_logs,
            "phi_access_entries": total_phi,
            "consent_records": consent_q.count or 0,
            "encryption_status": "active",
            "rls_status": "enabled",
        }


def get_analytics_service() -> AnalyticsService:
    return AnalyticsService()
