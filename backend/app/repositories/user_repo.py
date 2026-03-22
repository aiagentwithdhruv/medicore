"""User repository — Supabase data access for users table."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class UserRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    async def get_by_id(self, user_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("users")
            .select("*")
            .eq("id", user_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        return result.data

    async def get_by_email(self, email: str) -> dict | None:
        result = (
            self.db.table("users")
            .select("*")
            .eq("email", email)
            .maybe_single()
            .execute()
        )
        return result.data

    async def create(self, data: dict) -> dict:
        result = self.db.table("users").insert(data).execute()
        return result.data[0]

    async def update(self, user_id: str, organization_id: str, data: dict) -> dict | None:
        result = (
            self.db.table("users")
            .update(data)
            .eq("id", user_id)
            .eq("organization_id", organization_id)
            .execute()
        )
        return result.data[0] if result.data else None

    async def list_by_org(
        self,
        organization_id: str,
        role: str | None = None,
        department_id: str | None = None,
        is_active: bool | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("users")
            .select("*", count="exact")
            .eq("organization_id", organization_id)
        )
        if role:
            query = query.eq("role", role)
        if department_id:
            query = query.eq("department_id", department_id)
        if is_active is not None:
            query = query.eq("is_active", is_active)
        query = query.order("created_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    async def deactivate(self, user_id: str, organization_id: str) -> dict | None:
        return await self.update(user_id, organization_id, {"is_active": False})


def get_user_repo() -> UserRepository:
    return UserRepository()
