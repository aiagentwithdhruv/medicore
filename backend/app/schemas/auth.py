"""Auth schemas for login, signup, and token responses."""

from __future__ import annotations

from pydantic import BaseModel, EmailStr, Field

from app.core.security import UserRole


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=1, max_length=255)
    role: UserRole = UserRole.PATIENT
    organization_id: str | None = None


class UserResponse(BaseModel):
    id: str
    email: str
    display_name: str
    role: UserRole
    organization_id: str | None = None
    department_id: str | None = None

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
