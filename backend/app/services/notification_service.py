"""Notification service — multi-channel dispatch (in-app, SMS, email)."""

from __future__ import annotations

import structlog

from app.integrations.twilio_client import send_sms
from app.integrations.ses_client import send_email
from app.repositories.notification_repo import NotificationRepository
from app.repositories.user_repo import UserRepository

logger = structlog.get_logger()


class NotificationService:
    def __init__(self):
        self.notification_repo = NotificationRepository()
        self.user_repo = UserRepository()

    async def send_notification(
        self,
        organization_id: str,
        user_id: str,
        notification_type: str,
        title: str,
        message: str,
        link: str | None = None,
    ) -> dict:
        """Create an in-app notification."""
        data = {
            "organization_id": organization_id,
            "user_id": user_id,
            "type": notification_type,
            "title": title,
            "message": message,
            "link": link,
            "read": False,
        }
        return await self.notification_repo.create(data)

    async def dispatch_alert(
        self,
        organization_id: str,
        alert: dict,
        target_user_ids: list[str] | None = None,
    ) -> None:
        """Dispatch alert notifications via appropriate channels based on severity.

        Severity routing:
        - info: in-app only
        - warning: in-app + nurse dashboard highlight
        - critical: in-app + SMS (nurse) + email (doctor)
        - emergency: in-app + SMS (nurse + doctor + emergency team)
        """
        severity = alert.get("severity", "info")
        title = alert.get("title", "Alert")
        message = alert.get("message", "")
        alert_id = alert.get("id", "")
        link = f"/alerts/{alert_id}"

        # Determine target users if not specified
        if not target_user_ids:
            # Fetch nurses and doctors in the org
            nurses, _ = await self.user_repo.list_by_org(
                organization_id, role="nurse", limit=100
            )
            doctors, _ = await self.user_repo.list_by_org(
                organization_id, role="doctor", limit=100
            )
            target_user_ids = [u["id"] for u in nurses + doctors]

        # Always send in-app notifications
        for user_id in target_user_ids:
            await self.send_notification(
                organization_id=organization_id,
                user_id=user_id,
                notification_type="alert",
                title=title,
                message=message,
                link=link,
            )

        if severity in ("critical", "emergency"):
            # SMS for nurses and doctors
            for user_id in target_user_ids:
                user = await self.user_repo.get_by_id(user_id, organization_id)
                if user and user.get("phone"):
                    prefs = await self.notification_repo.get_preferences(user_id, organization_id)
                    if not prefs or prefs.get("alert_sms", True):
                        send_sms(user["phone"], f"[MediCore {severity.upper()}] {title}: {message}")

            # Email for doctors on critical+
            doctors_list, _ = await self.user_repo.list_by_org(
                organization_id, role="doctor", limit=100
            )
            for doctor in doctors_list:
                prefs = await self.notification_repo.get_preferences(
                    doctor["id"], organization_id
                )
                if not prefs or prefs.get("alert_email", True):
                    send_email(
                        to=doctor["email"],
                        subject=f"[MediCore {severity.upper()}] {title}",
                        body_html=f"<h2>{title}</h2><p>{message}</p><p><a href='{link}'>View Alert</a></p>",
                    )

        logger.info(
            "alert_dispatched",
            alert_id=alert_id,
            severity=severity,
            targets=len(target_user_ids),
        )

    async def get_notifications(
        self,
        user_id: str,
        organization_id: str,
        unread_only: bool = False,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        offset = (page - 1) * page_size
        return await self.notification_repo.get_by_user(
            user_id, organization_id, unread_only=unread_only, offset=offset, limit=page_size
        )

    async def mark_read(self, notification_id: str, user_id: str) -> dict | None:
        return await self.notification_repo.mark_read(notification_id, user_id)

    async def get_preferences(self, user_id: str, organization_id: str) -> dict:
        prefs = await self.notification_repo.get_preferences(user_id, organization_id)
        if not prefs:
            return {
                "alert_sms": True,
                "alert_email": True,
                "alert_push": True,
                "quiet_hours_start": None,
                "quiet_hours_end": None,
            }
        return prefs

    async def set_preferences(self, user_id: str, organization_id: str, data: dict) -> dict:
        return await self.notification_repo.set_preferences(user_id, organization_id, data)


def get_notification_service() -> NotificationService:
    return NotificationService()
