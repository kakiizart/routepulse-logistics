"""Auth endpoints (demo implementation — real JWT auth is a later task)."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import AuthSession, LoginRequest, User
from app.services import auth as auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=AuthSession)
def login(payload: LoginRequest) -> AuthSession:
    session = auth_service.login(payload.email, payload.password)
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unknown email. Use a seed account, e.g. alex.rivera@routepulse.example.",
        )
    return session


@router.get("/me", response_model=User)
def me() -> User:
    return auth_service.get_current_user()
