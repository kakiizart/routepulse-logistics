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
