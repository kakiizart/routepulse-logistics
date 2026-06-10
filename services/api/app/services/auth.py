"""Demo authentication.

Accepts any password for a known seed account and issues an unsigned demo token.
Real JWT issuance/verification replaces this in the auth task.
"""

from app.db.fixtures import SAMPLE_USERS
from app.schemas import AuthSession, User


def get_user_by_email(email: str) -> User | None:
    needle = email.strip().lower()
    return next((u for u in SAMPLE_USERS if u.email.lower() == needle), None)


def login(email: str, password: str) -> AuthSession | None:  # noqa: ARG001
    user = get_user_by_email(email)
    if user is None:
        return None
    return AuthSession(access_token=f"demo-token-{user.id}", user=user)


def get_current_user() -> User:
    """Mock — returns the demo dispatcher until token auth lands."""
    return next(u for u in SAMPLE_USERS if u.role == "dispatcher")
