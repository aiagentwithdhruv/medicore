"""Knowledge base routes — documents, collections, search."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.security import CurrentUser, UserRole, require_roles
from app.schemas.knowledge import (
    KnowledgeCollectionCreate,
    KnowledgeDocumentCreate,
    KnowledgeSearchRequest,
)
from app.services.knowledge_service import KnowledgeService, get_knowledge_service

router = APIRouter(prefix="/knowledge", tags=["knowledge"])


@router.get("/documents")
async def list_documents(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
    collection_id: str | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    docs, total = await knowledge_service.list_documents(
        organization_id=current_user.organization_id,
        collection_id=collection_id,
        status=status,
        page=page,
        page_size=page_size,
    )
    return {
        "data": {"items": docs, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.post("/documents")
async def upload_document(
    body: KnowledgeDocumentCreate,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
):
    doc = await knowledge_service.upload_document(
        organization_id=current_user.organization_id,
        title=body.title,
        source_type=body.source_type,
        source_ref=body.source_ref,
        specialty=body.specialty,
        evidence_level=body.evidence_level,
        collection_id=body.collection_id,
    )
    return {"data": doc, "error": None, "message": "ok"}


@router.get("/documents/{document_id}")
async def get_document(
    document_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
):
    doc = await knowledge_service.get_document(document_id, current_user.organization_id)
    return {"data": doc, "error": None, "message": "ok"}


@router.delete("/documents/{document_id}")
async def delete_document(
    document_id: str,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
):
    await knowledge_service.delete_document(document_id, current_user.organization_id)
    return {"data": None, "error": None, "message": "Document deleted"}


@router.post("/search")
async def search_knowledge(
    body: KnowledgeSearchRequest,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.NURSE)),
    ],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
):
    results = await knowledge_service.search(
        organization_id=current_user.organization_id,
        query=body.query,
        collection_id=body.collection_id,
        top_k=body.top_k,
    )
    return {"data": results, "error": None, "message": "ok"}


@router.get("/collections")
async def list_collections(
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.DOCTOR, UserRole.ADMIN)),
    ],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
):
    collections = await knowledge_service.list_collections(current_user.organization_id)
    return {"data": collections, "error": None, "message": "ok"}


@router.post("/collections")
async def create_collection(
    body: KnowledgeCollectionCreate,
    current_user: Annotated[
        CurrentUser,
        Depends(require_roles(UserRole.ADMIN)),
    ],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
):
    collection = await knowledge_service.create_collection(
        organization_id=current_user.organization_id,
        name=body.name,
        description=body.description,
        specialty=body.specialty,
    )
    return {"data": collection, "error": None, "message": "ok"}
