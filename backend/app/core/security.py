"""Auth, JWT validation, RBAC for MediCore."""

from datetime import datetime, timedelta, timezone
from enum import Enum
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.core.config import Settings, get_settings

security_scheme = HTTPBearer()


class UserRole(str, Enum):
    PATIENT = "patient"
    NURSE = "nurse"
    DOCTOR = "doctor"
    LAB_TECH = "lab_tech"
    ADMIN = "admin"


class CurrentUser:
    def __init__(
        self,
        user_id: str,
        email: str,
        role: UserRole,
        organization_id: str,
        department_id: str | None = None,
    ):
        self.user_id = user_id
        self.email = email
        self.role = role
        self.organization_id = organization_id
        self.department_id = department_id


def create_access_token(
    data: dict,
    settings: Settings | None = None,
    expires_delta: timedelta | None = None,
) -> str:
    settings = settings or get_settings()
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.jwt_expiration_minutes)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security_scheme)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> CurrentUser:
    token = credentials.credentials
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={"code": "INVALID_TOKEN", "message": "Could not validate credentials"},
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            token, settings.jwt_secret, algorithms=[settings.jwt_algorithm]
        )
        user_id: str = payload.get("sub")
        email: str = payload.get("email", "")
        role: str = payload.get("role", "")
        organization_id: str = payload.get("organization_id", "")
        department_id: str | None = payload.get("department_id")
        if user_id is None or role is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    try:
        user_role = UserRole(role)
    except ValueError:
        raise credentials_exception

    return CurrentUser(
        user_id=user_id,
        email=email,
        role=user_role,
        organization_id=organization_id,
        department_id=department_id,
    )


def require_roles(*allowed_roles: UserRole):
    """Dependency that restricts access to specific roles."""

    async def check_role(
        current_user: Annotated[CurrentUser, Depends(get_current_user)],
    ) -> CurrentUser:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "INSUFFICIENT_PERMISSIONS",
                    "message": f"Role '{current_user.role.value}' is not authorized for this action",
                },
            )
        return current_user

    return check_role
