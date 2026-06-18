"""Auth + user account schemas."""

from app.schemas.base import ApiModel
from app.schemas.enums import UserRole


class User(ApiModel):
    id: str
    email: str
    full_name: str
    role: UserRole


class LoginRequest(ApiModel):
    email: str
    password: str


class AuthSession(ApiModel):
    access_token: str
    token_type: str = "bearer"
    user: User


class PrincipalOut(ApiModel):
    """Resolved caller identity returned by GET /auth/me."""

    user_id: str
    org_id: str | None
    role: UserRole
    is_service_account: bool
    driver_id: str | None = None
