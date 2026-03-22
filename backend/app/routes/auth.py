"""Auth routes — login, signup, refresh, me."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.security import CurrentUser, get_current_user
from app.schemas.auth import LoginRequest, SignupRequest, TokenResponse, UserResponse
from app.services.auth_service import AuthService, get_auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login")
async def login(
    body: LoginRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
):
    result = await auth_service.login(body.email, body.password)
    return {"data": result, "error": None, "message": "ok"}


@router.post("/signup")
async def signup(
    body: SignupRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
):
    result = await auth_service.signup(
        email=body.email,
        password=body.password,
        display_name=body.display_name,
        role=body.role,
        organization_id=body.organization_id,
    )
    return {"data": result, "error": None, "message": "ok"}


@router.post("/refresh")
async def refresh_token(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
):
    result = await auth_service.refresh_token(
        current_user.user_id, current_user.organization_id
    )
    return {"data": result, "error": None, "message": "ok"}


@router.get("/me")
async def get_me(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
):
    result = await auth_service.get_me(
        current_user.user_id, current_user.organization_id
    )
    return {"data": result, "error": None, "message": "ok"}
