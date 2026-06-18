"""Auth endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import Principal, get_principal
from app.schemas import AuthSession, LoginRequest
from app.schemas.auth import PrincipalOut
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


@router.get("/me", response_model=PrincipalOut)
async def me(
    principal: Annotated[Principal, Depends(get_principal)],
) -> PrincipalOut:
    """Return the resolved identity for the bearer token in the request."""
    return PrincipalOut(
        user_id=principal.user_id,
        org_id=principal.org_id,
        role=principal.role,
        is_service_account=principal.is_service_account,
        driver_id=principal.driver_id,
    )
