"""Knowledge repository — Supabase data access for knowledge_documents, knowledge_chunks, knowledge_collections."""

from __future__ import annotations

import structlog
from supabase import Client

from app.integrations.supabase_client import get_supabase

logger = structlog.get_logger()


class KnowledgeRepository:
    def __init__(self, db: Client | None = None):
        self.db = db or get_supabase()

    # ── Documents ──

    async def create_document(self, data: dict) -> dict:
        result = self.db.table("knowledge_documents").insert(data).execute()
        return result.data[0]

    async def get_document(self, document_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("knowledge_documents")
            .select("*")
            .eq("id", document_id)
            .eq("organization_id", organization_id)
            .is_("deleted_at", "null")
            .maybe_single()
            .execute()
        )
        return result.data

    async def list_documents(
        self,
        organization_id: str,
        collection_id: str | None = None,
        status: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[dict], int]:
        query = (
            self.db.table("knowledge_documents")
            .select("*", count="exact")
            .eq("organization_id", organization_id)
            .is_("deleted_at", "null")
        )
        if collection_id:
            query = query.eq("collection_id", collection_id)
        if status:
            query = query.eq("status", status)
        query = query.order("created_at", desc=True).range(offset, offset + limit - 1)
        result = query.execute()
        return result.data or [], result.count or 0

    async def update_document(self, document_id: str, data: dict) -> dict | None:
        result = (
            self.db.table("knowledge_documents")
            .update(data)
            .eq("id", document_id)
            .execute()
        )
        return result.data[0] if result.data else None

    async def delete_document(self, document_id: str, organization_id: str) -> bool:
        from datetime import datetime, timezone

        self.db.table("knowledge_documents").update(
            {"deleted_at": datetime.now(timezone.utc).isoformat()}
        ).eq("id", document_id).eq("organization_id", organization_id).execute()
        # Also remove chunks
        self.db.table("knowledge_chunks").delete().eq("document_id", document_id).execute()
        return True

    # ── Chunks ──

    async def create_chunks(self, chunks: list[dict]) -> list[dict]:
        result = self.db.table("knowledge_chunks").insert(chunks).execute()
        return result.data or []

    async def search_similar(
        self,
        organization_id: str,
        embedding: list[float],
        top_k: int = 5,
        collection_id: str | None = None,
    ) -> list[dict]:
        """Vector similarity search via Supabase RPC (pgvector)."""
        params: dict = {
            "query_embedding": embedding,
            "match_count": top_k,
            "org_id": organization_id,
        }
        if collection_id:
            params["collection_filter"] = collection_id

        result = self.db.rpc("match_knowledge_chunks", params).execute()
        return result.data or []

    # ── Collections ──

    async def list_collections(self, organization_id: str) -> list[dict]:
        result = (
            self.db.table("knowledge_collections")
            .select("*")
            .eq("organization_id", organization_id)
            .order("created_at", desc=True)
            .execute()
        )
        return result.data or []

    async def create_collection(self, data: dict) -> dict:
        result = self.db.table("knowledge_collections").insert(data).execute()
        return result.data[0]


def get_knowledge_repo() -> KnowledgeRepository:
    return KnowledgeRepository()
