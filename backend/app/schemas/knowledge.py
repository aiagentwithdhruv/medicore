"""Knowledge base schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


class KnowledgeDocumentCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    source_type: str = Field(pattern="^(upload|url)$")
    source_ref: str | None = None
    specialty: str | None = None
    evidence_level: str | None = None
    collection_id: str | None = None


class KnowledgeDocumentResponse(BaseModel):
    id: str
    title: str
    source_type: str
    source_ref: str | None = None
    specialty: str | None = None
    evidence_level: str | None = None
    status: str
    version: int = 1
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class KnowledgeCollectionCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    specialty: str | None = None


class KnowledgeCollectionResponse(BaseModel):
    id: str
    name: str
    description: str | None = None
    specialty: str | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class KnowledgeSearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    collection_id: str | None = None
    top_k: int = Field(default=5, ge=1, le=20)


class KnowledgeSearchResult(BaseModel):
    content: str
    document_title: str
    relevance_score: float
    metadata: dict
