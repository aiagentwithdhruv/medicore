"""Notification routes — list, mark read, preferences."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.security import CurrentUser, get_current_user
from app.schemas.notifications import NotificationPreferencesUpdate
from app.services.notification_service import NotificationService, get_notification_service

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("")
async def list_notifications(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
    unread_only: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    notifications, total = await notification_service.get_notifications(
        user_id=current_user.user_id,
        organization_id=current_user.organization_id,
        unread_only=unread_only,
        page=page,
        page_size=page_size,
    )
    return {
        "data": {"items": notifications, "total": total, "page": page, "page_size": page_size},
        "error": None,
        "message": "ok",
    }


@router.patch("/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
):
    result = await notification_service.mark_read(notification_id, current_user.user_id)
    return {"data": result, "error": None, "message": "ok"}


@router.get("/preferences")
async def get_preferences(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
):
    prefs = await notification_service.get_preferences(
        current_user.user_id, current_user.organization_id
    )
    return {"data": prefs, "error": None, "message": "ok"}


@router.post("/preferences")
async def set_preferences(
    body: NotificationPreferencesUpdate,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
):
    prefs = await notification_service.set_preferences(
        user_id=current_user.user_id,
        organization_id=current_user.organization_id,
        data=body.model_dump(exclude_unset=True, mode="json"),
    )
    return {"data": prefs, "error": None, "message": "ok"}
