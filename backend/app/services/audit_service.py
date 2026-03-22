"""Audit service — action logging and AI decision tracking."""

from __future__ import annotations

import structlog

from app.repositories.audit_repo import AuditRepository

logger = structlog.get_logger()


class AuditService:
    def __init__(self):
        self.audit_repo = AuditRepository()

    async def log_action(
        self,
        organization_id: str,
        actor_id: str | None,
        actor_role: str,
        action: str,
        resource_type: str,
        resource_id: str | None = None,
        details: dict | None = None,
        ip_address: str | None = None,
    ) -> dict:
        data = {
            "organization_id": organization_id,
            "actor_id": actor_id,
            "actor_role": actor_role,
            "action": action,
            "resource_type": resource_type,
            "resource_id": resource_id,
            "details": details,
            "ip_address": ip_address,
        }
        return await self.audit_repo.create_log(data)

    async def log_ai_decision(
        self,
        organization_id: str,
        patient_id: str | None,
        decision_type: str,
        model: str,
        input_summary: str,
        output_summary: str,
        confidence: float,
        input_tokens: int = 0,
        output_tokens: int = 0,
        cost_usd: float = 0.0,
        latency_ms: int = 0,
        success: bool = True,
        error: str | None = None,
    ) -> dict:
        data = {
            "organization_id": organization_id,
            "patient_id": patient_id,
            "decision_type": decision_type,
            "model": model,
            "input_summary": input_summary,
            "output_summary": output_summary,
            "confidence": confidence,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "cost_usd": cost_usd,
            "latency_ms": latency_ms,
            "success": success,
            "error": error,
        }
        return await self.audit_repo.create_ai_decision_log(data)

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
        return await self.audit_repo.query_logs(
            organization_id=organization_id,
            actor_id=actor_id,
            action=action,
            resource_type=resource_type,
            start_time=start_time,
            end_time=end_time,
            offset=offset,
            limit=limit,
        )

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
        return await self.audit_repo.query_ai_decisions(
            organization_id=organization_id,
            decision_type=decision_type,
            patient_id=patient_id,
            start_time=start_time,
            end_time=end_time,
            offset=offset,
            limit=limit,
        )

    async def query_phi_access(
        self,
        organization_id: str,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[dict], int]:
        return await self.audit_repo.query_phi_access(
            organization_id=organization_id,
            offset=offset,
            limit=limit,
        )


def get_audit_service() -> AuditService:
    return AuditService()
