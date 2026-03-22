"""Alert service — create, acknowledge, resolve, escalate alerts."""

from __future__ import annotations

from datetime import datetime, timezone

import structlog

from app.core.exceptions import NotFoundError, AppException
from app.repositories.alert_repo import AlertRepository

logger = structlog.get_logger()


class AlertService:
    def __init__(self):
        self.alert_repo = AlertRepository()

    async def create_alert(
        self,
        organization_id: str,
        patient_id: str,
        alert_type: str,
        severity: str,
        title: str,
        message: str,
        trigger_data: dict | None = None,
    ) -> dict:
        data = {
            "organization_id": organization_id,
            "patient_id": patient_id,
            "alert_type": alert_type,
            "severity": severity,
            "title": title,
            "message": message,
            "trigger_data": trigger_data or {},
            "status": "active",
            "escalated": False,
        }
        alert = await self.alert_repo.create(data)
        logger.info(
            "alert_created",
            alert_id=alert["id"],
            severity=severity,
            patient_id=patient_id,
        )

        # Dispatch notifications asynchronously
        # Import here to avoid circular imports at module level
        from app.services.notification_service import NotificationService

        notification_service = NotificationService()
        try:
            await notification_service.dispatch_alert(
                organization_id=organization_id,
                alert=alert,
            )
        except Exception as e:
            logger.error("alert_notification_dispatch_failed", error=str(e))

        return alert

    async def get_alert(self, alert_id: str, organization_id: str) -> dict:
        alert = await self.alert_repo.get_by_id(alert_id, organization_id)
        if not alert:
            raise NotFoundError("Alert", alert_id)
        return alert

    async def acknowledge_alert(
        self,
        alert_id: str,
        organization_id: str,
        user_id: str,
        notes: str | None = None,
    ) -> dict:
        alert = await self.get_alert(alert_id, organization_id)
        if alert["status"] not in ("active",):
            raise AppException(
                code="INVALID_STATE",
                message=f"Cannot acknowledge alert in '{alert['status']}' status",
                status_code=400,
            )
        update_data = {
            "status": "acknowledged",
            "acknowledged_by": user_id,
            "acknowledged_at": datetime.now(timezone.utc).isoformat(),
        }
        result = await self.alert_repo.update_status(alert_id, organization_id, update_data)
        if not result:
            raise NotFoundError("Alert", alert_id)
        logger.info("alert_acknowledged", alert_id=alert_id, user_id=user_id)
        return result

    async def resolve_alert(
        self,
        alert_id: str,
        organization_id: str,
        user_id: str,
        resolution_notes: str,
    ) -> dict:
        alert = await self.get_alert(alert_id, organization_id)
        if alert["status"] in ("resolved", "expired"):
            raise AppException(
                code="INVALID_STATE",
                message=f"Cannot resolve alert in '{alert['status']}' status",
                status_code=400,
            )
        update_data = {
            "status": "resolved",
            "resolved_by": user_id,
            "resolved_at": datetime.now(timezone.utc).isoformat(),
            "resolution_notes": resolution_notes,
        }
        result = await self.alert_repo.update_status(alert_id, organization_id, update_data)
        if not result:
            raise NotFoundError("Alert", alert_id)
        logger.info("alert_resolved", alert_id=alert_id, user_id=user_id)
        return result

    async def escalate_alert(
        self,
        alert_id: str,
        organization_id: str,
    ) -> dict:
        alert = await self.get_alert(alert_id, organization_id)
        if alert["status"] in ("resolved", "expired"):
            raise AppException(
                code="INVALID_STATE",
                message="Cannot escalate a resolved or expired alert",
                status_code=400,
            )
        # Upgrade severity
        severity_order = ["info", "warning", "critical", "emergency"]
        current_idx = severity_order.index(alert["severity"]) if alert["severity"] in severity_order else 0
        new_severity = severity_order[min(current_idx + 1, len(severity_order) - 1)]

        update_data = {
            "severity": new_severity,
            "escalated": True,
            "escalated_at": datetime.now(timezone.utc).isoformat(),
        }
        result = await self.alert_repo.update_status(alert_id, organization_id, update_data)
        if not result:
            raise NotFoundError("Alert", alert_id)

        # Re-dispatch notifications with upgraded severity
        from app.services.notification_service import NotificationService

        notification_service = NotificationService()
        try:
            updated_alert = {**alert, **update_data, "id": alert_id}
            await notification_service.dispatch_alert(
                organization_id=organization_id,
                alert=updated_alert,
            )
        except Exception as e:
            logger.error("escalation_notification_failed", error=str(e))

        logger.info("alert_escalated", alert_id=alert_id, new_severity=new_severity)
        return result

    async def list_alerts(
        self,
        organization_id: str,
        severity: str | None = None,
        status: str | None = None,
        patient_id: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        offset = (page - 1) * page_size
        return await self.alert_repo.list_by_org(
            organization_id=organization_id,
            severity=severity,
            status=status,
            patient_id=patient_id,
            offset=offset,
            limit=page_size,
        )

    async def get_active(self, organization_id: str) -> list[dict]:
        return await self.alert_repo.get_active(organization_id)

    async def get_stats(self, organization_id: str) -> dict:
        return await self.alert_repo.get_stats(organization_id)

    async def check_escalation(self, organization_id: str) -> int:
        """Check for unacknowledged alerts past their escalation threshold.
        Returns count of alerts escalated."""
        active_alerts = await self.alert_repo.get_active(organization_id)
        now = datetime.now(timezone.utc)
        escalation_thresholds = {
            "warning": 15 * 60,    # 15 minutes
            "critical": 5 * 60,    # 5 minutes
            "emergency": 2 * 60,   # 2 minutes
        }
        escalated_count = 0
        for alert in active_alerts:
            if alert["status"] != "active" or alert.get("escalated"):
                continue
            threshold = escalation_thresholds.get(alert["severity"])
            if not threshold:
                continue
            created = datetime.fromisoformat(alert["created_at"].replace("Z", "+00:00"))
            elapsed = (now - created).total_seconds()
            if elapsed > threshold:
                try:
                    await self.escalate_alert(alert["id"], organization_id)
                    escalated_count += 1
                except Exception as e:
                    logger.error("auto_escalation_failed", alert_id=alert["id"], error=str(e))
        return escalated_count


def get_alert_service() -> AlertService:
    return AlertService()
