"""Knowledge service — document management, ingestion, chunking, embedding."""

from __future__ import annotations

import uuid

import structlog

from app.core.exceptions import NotFoundError
from app.repositories.knowledge_repo import KnowledgeRepository
from app.services.rag_service import RAGService

logger = structlog.get_logger()

# Chunking config
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200


class KnowledgeService:
    def __init__(self):
        self.knowledge_repo = KnowledgeRepository()
        self.rag_service = RAGService()

    async def upload_document(
        self,
        organization_id: str,
        title: str,
        source_type: str,
        content: str | None = None,
        source_ref: str | None = None,
        specialty: str | None = None,
        evidence_level: str | None = None,
        collection_id: str | None = None,
    ) -> dict:
        doc_data = {
            "organization_id": organization_id,
            "title": title,
            "source_type": source_type,
            "source_ref": source_ref,
            "specialty": specialty,
            "evidence_level": evidence_level,
            "collection_id": collection_id,
            "status": "pending",
            "version": 1,
        }
        document = await self.knowledge_repo.create_document(doc_data)

        # If content is provided directly, trigger ingestion
        if content:
            try:
                await self.ingest_document(
                    document_id=document["id"],
                    organization_id=organization_id,
                    content=content,
                )
            except Exception as e:
                logger.error("ingestion_failed", document_id=document["id"], error=str(e))
                await self.knowledge_repo.update_document(document["id"], {"status": "failed"})

        return document

    async def ingest_document(
        self,
        document_id: str,
        organization_id: str,
        content: str,
    ) -> None:
        """Parse content, chunk, embed, store chunks."""
        await self.knowledge_repo.update_document(document_id, {"status": "processing"})

        try:
            # Get document metadata
            doc = await self.knowledge_repo.get_document(document_id, organization_id)
            if not doc:
                raise NotFoundError("Document", document_id)

            # Chunk the content
            chunks = self._chunk_text(content)

            # Embed and store chunks
            chunk_records: list[dict] = []
            for idx, chunk_text in enumerate(chunks):
                embedding = await self.rag_service.embed_text(chunk_text)
                chunk_records.append({
                    "id": str(uuid.uuid4()),
                    "organization_id": organization_id,
                    "document_id": document_id,
                    "content": chunk_text,
                    "embedding": embedding,
                    "chunk_index": idx,
                    "metadata": {
                        "title": doc.get("title", ""),
                        "specialty": doc.get("specialty"),
                        "evidence_level": doc.get("evidence_level"),
                        "source_type": doc.get("source_type"),
                    },
                })

            if chunk_records:
                await self.knowledge_repo.create_chunks(chunk_records)

            await self.knowledge_repo.update_document(document_id, {"status": "ready"})
            logger.info(
                "document_ingested",
                document_id=document_id,
                chunks=len(chunk_records),
            )

        except Exception as e:
            await self.knowledge_repo.update_document(document_id, {"status": "failed"})
            logger.error("ingestion_failed", document_id=document_id, error=str(e))
            raise

    def _chunk_text(self, text: str) -> list[str]:
        """Split text into overlapping chunks."""
        if len(text) <= CHUNK_SIZE:
            return [text]

        chunks: list[str] = []
        start = 0
        while start < len(text):
            end = start + CHUNK_SIZE
            # Try to break at sentence boundary
            if end < len(text):
                # Look for sentence ending near the chunk boundary
                for sep in [". ", ".\n", "\n\n", "\n"]:
                    last_sep = text.rfind(sep, start + CHUNK_SIZE // 2, end)
                    if last_sep > start:
                        end = last_sep + len(sep)
                        break
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            start = end - CHUNK_OVERLAP
        return chunks

    async def get_document(self, document_id: str, organization_id: str) -> dict:
        doc = await self.knowledge_repo.get_document(document_id, organization_id)
        if not doc:
            raise NotFoundError("Document", document_id)
        return doc

    async def list_documents(
        self,
        organization_id: str,
        collection_id: str | None = None,
        status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        offset = (page - 1) * page_size
        return await self.knowledge_repo.list_documents(
            organization_id=organization_id,
            collection_id=collection_id,
            status=status,
            offset=offset,
            limit=page_size,
        )

    async def delete_document(self, document_id: str, organization_id: str) -> bool:
        doc = await self.knowledge_repo.get_document(document_id, organization_id)
        if not doc:
            raise NotFoundError("Document", document_id)
        return await self.knowledge_repo.delete_document(document_id, organization_id)

    async def search(
        self,
        organization_id: str,
        query: str,
        collection_id: str | None = None,
        top_k: int = 5,
    ) -> list[dict]:
        context = await self.rag_service.retrieve_context(
            query=query,
            organization_id=organization_id,
            top_k=top_k,
            collection_id=collection_id,
        )
        return [
            {
                "content": c.get("content", ""),
                "document_title": c.get("document_title", c.get("title", "")),
                "relevance_score": c.get("similarity", c.get("relevance_score", 0.0)),
                "metadata": c.get("metadata", {}),
            }
            for c in context
        ]

    async def list_collections(self, organization_id: str) -> list[dict]:
        return await self.knowledge_repo.list_collections(organization_id)

    async def create_collection(
        self, organization_id: str, name: str, description: str | None = None, specialty: str | None = None
    ) -> dict:
        data = {
            "organization_id": organization_id,
            "name": name,
            "description": description,
            "specialty": specialty,
        }
        return await self.knowledge_repo.create_collection(data)


def get_knowledge_service() -> KnowledgeService:
    return KnowledgeService()
