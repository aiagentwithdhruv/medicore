"""Notification schemas."""

from __future__ import annotations

from datetime import datetime, time

from pydantic import BaseModel


class NotificationResponse(BaseModel):
    id: str
    type: str
    title: str
    message: str
    link: str | None = None
    read: bool = False
    read_at: datetime | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class NotificationPreferencesUpdate(BaseModel):
    alert_sms: bool | None = None
    alert_email: bool | None = None
    alert_push: bool | None = None
    quiet_hours_start: time | None = None
    quiet_hours_end: time | None = None


class NotificationPreferencesResponse(BaseModel):
    alert_sms: bool = True
    alert_email: bool = True
    alert_push: bool = True
    quiet_hours_start: time | None = None
    quiet_hours_end: time | None = None

    model_config = {"from_attributes": True}
