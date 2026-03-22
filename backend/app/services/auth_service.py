"""Auth service — login, signup, token management."""

from __future__ import annotations

import structlog
from gotrue.errors import AuthApiError

from app.core.config import get_settings
from app.core.exceptions import AppException, ValidationError
from app.core.security import UserRole, create_access_token
from app.integrations.supabase_client import get_supabase
from app.repositories.user_repo import UserRepository

logger = structlog.get_logger()


class AuthService:
    def __init__(self):
        self.db = get_supabase()
        self.user_repo = UserRepository(self.db)
        self.settings = get_settings()

    async def login(self, email: str, password: str) -> dict:
        """Authenticate user via Supabase Auth, return JWT and user data."""
        try:
            auth_response = self.db.auth.sign_in_with_password(
                {"email": email, "password": password}
            )
        except AuthApiError as e:
            logger.warning("login_failed", email=email, error=str(e))
            raise AppException(
                code="INVALID_CREDENTIALS",
                message="Invalid email or password",
                status_code=401,
            )

        supabase_user = auth_response.user
        if not supabase_user:
            raise AppException(
                code="INVALID_CREDENTIALS",
                message="Invalid email or password",
                status_code=401,
            )

        # Fetch user record from our users table
        user_record = await self.user_repo.get_by_email(email)
        if not user_record:
            raise AppException(
                code="USER_NOT_FOUND",
                message="User profile not found. Contact admin.",
                status_code=404,
            )

        if not user_record.get("is_active", True):
            raise AppException(
                code="ACCOUNT_DISABLED",
                message="Account has been deactivated. Contact admin.",
                status_code=403,
            )

        # Create our JWT with role + org info
        access_token = create_access_token(
            data={
                "sub": user_record["id"],
                "email": user_record["email"],
                "role": user_record["role"],
                "organization_id": user_record.get("organization_id", ""),
                "department_id": user_record.get("department_id"),
            }
        )

        # Update last login
        await self.user_repo.update(
            user_record["id"],
            user_record["organization_id"],
            {"last_login_at": "now()"},
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user_record["id"],
                "email": user_record["email"],
                "display_name": user_record.get("display_name", ""),
                "role": user_record["role"],
                "organization_id": user_record.get("organization_id"),
                "department_id": user_record.get("department_id"),
            },
        }

    async def signup(
        self,
        email: str,
        password: str,
        display_name: str,
        role: UserRole = UserRole.PATIENT,
        organization_id: str | None = None,
    ) -> dict:
        """Register a new user via Supabase Auth + users table."""
        # Check if user already exists
        existing = await self.user_repo.get_by_email(email)
        if existing:
            raise ValidationError("An account with this email already exists")

        # Create in Supabase Auth
        try:
            auth_response = self.db.auth.sign_up(
                {"email": email, "password": password}
            )
        except AuthApiError as e:
            logger.error("signup_supabase_failed", email=email, error=str(e))
            raise AppException(
                code="SIGNUP_FAILED",
                message=f"Could not create account: {str(e)}",
                status_code=400,
            )

        supabase_user = auth_response.user
        if not supabase_user:
            raise AppException(
                code="SIGNUP_FAILED",
                message="Could not create account",
                status_code=400,
            )

        # Create user record in our table
        user_data = {
            "id": supabase_user.id,
            "email": email,
            "display_name": display_name,
            "role": role.value,
            "organization_id": organization_id,
            "is_active": True,
        }
        user_record = await self.user_repo.create(user_data)

        access_token = create_access_token(
            data={
                "sub": user_record["id"],
                "email": user_record["email"],
                "role": user_record["role"],
                "organization_id": user_record.get("organization_id", ""),
                "department_id": user_record.get("department_id"),
            }
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user_record["id"],
                "email": user_record["email"],
                "display_name": user_record.get("display_name", ""),
                "role": user_record["role"],
                "organization_id": user_record.get("organization_id"),
                "department_id": user_record.get("department_id"),
            },
        }

    async def refresh_token(self, user_id: str, organization_id: str) -> dict:
        """Issue a new access token for an authenticated user."""
        user_record = await self.user_repo.get_by_id(user_id, organization_id)
        if not user_record:
            raise AppException(
                code="USER_NOT_FOUND",
                message="User not found",
                status_code=404,
            )
        access_token = create_access_token(
            data={
                "sub": user_record["id"],
                "email": user_record["email"],
                "role": user_record["role"],
                "organization_id": user_record.get("organization_id", ""),
                "department_id": user_record.get("department_id"),
            }
        )
        return {"access_token": access_token, "token_type": "bearer"}

    async def get_me(self, user_id: str, organization_id: str) -> dict:
        """Get current user profile."""
        user_record = await self.user_repo.get_by_id(user_id, organization_id)
        if not user_record:
            raise AppException(
                code="USER_NOT_FOUND",
                message="User not found",
                status_code=404,
            )
        return {
            "id": user_record["id"],
            "email": user_record["email"],
            "display_name": user_record.get("display_name", ""),
            "role": user_record["role"],
            "organization_id": user_record.get("organization_id"),
            "department_id": user_record.get("department_id"),
        }


def get_auth_service() -> AuthService:
    return AuthService()
