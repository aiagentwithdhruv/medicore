"""Admin schemas for user, department, and config management."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.core.security import UserRole


class UserCreateAdmin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=1, max_length=255)
    role: UserRole
    department_id: str | None = None


class UserUpdateAdmin(BaseModel):
    display_name: str | None = None
    role: UserRole | None = None
    department_id: str | None = None
    is_active: bool | None = None


class UserAdminResponse(BaseModel):
    id: str
    email: str
    display_name: str
    role: UserRole
    organization_id: str | None = None
    department_id: str | None = None
    is_active: bool = True
    last_login_at: datetime | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class DepartmentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    type: str = Field(
        default="general",
        pattern="^(general|cardiology|neurology|orthopedics|pediatrics|icu|emergency|laboratory|radiology|other)$",
    )
    vitals_thresholds: dict | None = None
    alert_routing: dict | None = None
    head_doctor_id: str | None = None


class DepartmentUpdate(BaseModel):
    name: str | None = None
    type: str | None = None
    vitals_thresholds: dict | None = None
    alert_routing: dict | None = None
    head_doctor_id: str | None = None


class DepartmentResponse(BaseModel):
    id: str
    name: str
    type: str
    vitals_thresholds: dict | None = None
    alert_routing: dict | None = None
    head_doctor_id: str | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class AIConfigResponse(BaseModel):
    default_model: str
    classification_model: str
    confidence_threshold: float
    max_tokens: int
    disclaimer_text: str


class AIConfigUpdate(BaseModel):
    default_model: str | None = None
    classification_model: str | None = None
    confidence_threshold: float | None = None
    max_tokens: int | None = None
    disclaimer_text: str | None = None


class AlertConfigResponse(BaseModel):
    thresholds: dict


class AlertConfigUpdate(BaseModel):
    thresholds: dict


class APIKeyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    scopes: list[str] | None = None
    expires_in_days: int | None = None


class APIKeyResponse(BaseModel):
    id: str
    name: str
    key_preview: str  # masked key
    scopes: list[str] | None = None
    created_at: datetime | None = None
    last_used_at: datetime | None = None

    model_config = {"from_attributes": True}
