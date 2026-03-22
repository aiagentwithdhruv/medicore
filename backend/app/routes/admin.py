"""Admin routes — users, departments, config, API keys."""

from __future__ import annotations

import hashlib
import secrets
from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.config import get_settings
from app.core.security import CurrentUser, UserRole, require_roles
from app.integrations.supabase_client import get_supabase
from app.repositories.user_repo import UserRepository, get_user_repo
from app.schemas.admin import (
    AIConfigUpdate,
    AlertConfigUpdate,
    APIKeyCreate,
    DepartmentCreate,
    DepartmentUpdate,
    UserCreateAdmin,
    UserUpdateAdmin,
)
from app.services.auth_service import AuthService, get_auth_service

router = APIRouter(prefix="/admin", tags=["admin"])


# ── User Management ──


@router.get("/users")
async def list_users(
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
    role: str | None = None,
    department_id: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    offset = (page - 1) * page_size
    users, total = await user_repo.list_by_org(
        organization_id=current_user.organization_id,
        role=role,
        department_id=department_id,
        offset=offset,
        limit=page_size,
    )
    return {
        "data": {"items": users, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.post("/users")
async def create_user(
    body: UserCreateAdmin,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
):
    result = await auth_service.signup(
        email=body.email,
        password=body.password,
        display_name=body.display_name,
        role=body.role,
        organization_id=current_user.organization_id,
    )
    return {"data": result["user"], "error": None, "message": "ok"}


@router.patch("/users/{user_id}")
async def update_user(
    user_id: str,
    body: UserUpdateAdmin,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
):
    update_data = body.model_dump(exclude_unset=True)
    if "role" in update_data and update_data["role"] is not None:
        update_data["role"] = update_data["role"].value
    result = await user_repo.update(user_id, current_user.organization_id, update_data)
    return {"data": result, "error": None, "message": "ok"}


@router.delete("/users/{user_id}")
async def deactivate_user(
    user_id: str,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
):
    result = await user_repo.deactivate(user_id, current_user.organization_id)
    return {"data": result, "error": None, "message": "User deactivated"}


# ── Department Management ──


@router.get("/departments")
async def list_departments(
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    db = get_supabase()
    result = (
        db.table("departments")
        .select("*")
        .eq("organization_id", current_user.organization_id)
        .order("created_at", desc=True)
        .execute()
    )
    return {"data": result.data or [], "error": None, "message": "ok"}


@router.post("/departments")
async def create_department(
    body: DepartmentCreate,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    db = get_supabase()
    data = {
        **body.model_dump(exclude_unset=True),
        "organization_id": current_user.organization_id,
    }
    result = db.table("departments").insert(data).execute()
    return {"data": result.data[0], "error": None, "message": "ok"}


@router.patch("/departments/{department_id}")
async def update_department(
    department_id: str,
    body: DepartmentUpdate,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    db = get_supabase()
    data = body.model_dump(exclude_unset=True)
    result = (
        db.table("departments")
        .update(data)
        .eq("id", department_id)
        .eq("organization_id", current_user.organization_id)
        .execute()
    )
    return {"data": result.data[0] if result.data else None, "error": None, "message": "ok"}


# ── AI Config ──


@router.get("/config/ai")
async def get_ai_config(
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    settings = get_settings()
    # Check for org-specific overrides
    db = get_supabase()
    org = (
        db.table("organizations")
        .select("settings")
        .eq("id", current_user.organization_id)
        .maybe_single()
        .execute()
    )
    org_settings = (org.data or {}).get("settings", {}) if org.data else {}
    ai_config = org_settings.get("ai_config", {})

    return {
        "data": {
            "default_model": ai_config.get("default_model", settings.ai_default_model),
            "classification_model": ai_config.get("classification_model", settings.ai_classification_model),
            "confidence_threshold": ai_config.get("confidence_threshold", settings.ai_confidence_threshold),
            "max_tokens": ai_config.get("max_tokens", settings.ai_max_tokens),
            "disclaimer_text": ai_config.get(
                "disclaimer_text",
                "This is an AI-generated assessment and does not constitute a medical diagnosis.",
            ),
        },
        "error": None,
        "message": "ok",
    }


@router.patch("/config/ai")
async def update_ai_config(
    body: AIConfigUpdate,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    db = get_supabase()
    org = (
        db.table("organizations")
        .select("settings")
        .eq("id", current_user.organization_id)
        .maybe_single()
        .execute()
    )
    current_settings = (org.data or {}).get("settings", {}) if org.data else {}
    ai_config = current_settings.get("ai_config", {})
    ai_config.update(body.model_dump(exclude_unset=True))
    current_settings["ai_config"] = ai_config

    db.table("organizations").update({"settings": current_settings}).eq(
        "id", current_user.organization_id
    ).execute()

    return {"data": ai_config, "error": None, "message": "ok"}


# ── Alert Config ──


@router.get("/config/alerts")
async def get_alert_config(
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    db = get_supabase()
    org = (
        db.table("organizations")
        .select("settings")
        .eq("id", current_user.organization_id)
        .maybe_single()
        .execute()
    )
    org_settings = (org.data or {}).get("settings", {}) if org.data else {}
    thresholds = org_settings.get("alert_thresholds", {})

    from app.services.vitals_service import DEFAULT_THRESHOLDS

    return {
        "data": {"thresholds": thresholds or DEFAULT_THRESHOLDS},
        "error": None,
        "message": "ok",
    }


@router.patch("/config/alerts")
async def update_alert_config(
    body: AlertConfigUpdate,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    db = get_supabase()
    org = (
        db.table("organizations")
        .select("settings")
        .eq("id", current_user.organization_id)
        .maybe_single()
        .execute()
    )
    current_settings = (org.data or {}).get("settings", {}) if org.data else {}
    current_settings["alert_thresholds"] = body.thresholds

    db.table("organizations").update({"settings": current_settings}).eq(
        "id", current_user.organization_id
    ).execute()

    return {"data": {"thresholds": body.thresholds}, "error": None, "message": "ok"}


# ── API Keys ──


@router.get("/api-keys")
async def list_api_keys(
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    db = get_supabase()
    result = (
        db.table("api_keys")
        .select("id, name, scopes, created_at, last_used_at")
        .eq("organization_id", current_user.organization_id)
        .order("created_at", desc=True)
        .execute()
    )
    keys = result.data or []
    for key in keys:
        key["key_preview"] = "****"
    return {"data": keys, "error": None, "message": "ok"}


@router.post("/api-keys")
async def create_api_key(
    body: APIKeyCreate,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    raw_key = secrets.token_urlsafe(32)
    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()

    db = get_supabase()
    data = {
        "organization_id": current_user.organization_id,
        "name": body.name,
        "key_hash": key_hash,
        "scopes": body.scopes,
        "created_by": current_user.user_id,
    }
    if body.expires_in_days:
        from datetime import datetime, timedelta, timezone

        data["expires_at"] = (
            datetime.now(timezone.utc) + timedelta(days=body.expires_in_days)
        ).isoformat()

    result = db.table("api_keys").insert(data).execute()
    api_key = result.data[0]
    api_key["raw_key"] = raw_key  # Only returned once
    api_key["key_preview"] = raw_key[:8] + "****"

    return {"data": api_key, "error": None, "message": "ok"}


@router.delete("/api-keys/{key_id}")
async def revoke_api_key(
    key_id: str,
    current_user: Annotated[CurrentUser, Depends(require_roles(UserRole.ADMIN))],
):
    db = get_supabase()
    db.table("api_keys").delete().eq("id", key_id).eq(
        "organization_id", current_user.organization_id
    ).execute()
    return {"data": None, "error": None, "message": "API key revoked"}
