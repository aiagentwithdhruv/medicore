"""Notification repository — Supabase data access for notifications and notification_preferences."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class NotificationRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    async def create(self, data: dict) -> dict:
        result = self.db.table("notifications").insert(data).execute()
        return result.data[0]

    async def get_by_user(
        self,
        user_id: str,
        organization_id: str,
        unread_only: bool = False,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("notifications")
            .select("*", count="exact")
            .eq("user_id", user_id)
            .eq("organization_id", organization_id)
        )
        if unread_only:
            query = query.eq("read", False)
        query = query.order("created_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    async def mark_read(self, notification_id: str, user_id: str) -> dict | None:
        from datetime import datetime, timezone

        result = (
            self.db.table("notifications")
            .update({"read": True, "read_at": datetime.now(timezone.utc).isoformat()})
            .eq("id", notification_id)
            .eq("user_id", user_id)
            .execute()
        )
        return result.data[0] if result.data else None

    async def get_preferences(self, user_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("notification_preferences")
            .select("*")
            .eq("user_id", user_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        return result.data

    async def set_preferences(self, user_id: str, organization_id: str, data: dict) -> dict:
        existing = await self.get_preferences(user_id, organization_id)
        prefs_data = {**data, "user_id": user_id, "organization_id": organization_id}
        if existing:
            result = (
                self.db.table("notification_preferences")
                .update(prefs_data)
                .eq("id", existing["id"])
                .execute()
            )
            return result.data[0]
        result = self.db.table("notification_preferences").insert(prefs_data).execute()
        return result.data[0]


def get_notification_repo() -> NotificationRepository:
    return NotificationRepository()
