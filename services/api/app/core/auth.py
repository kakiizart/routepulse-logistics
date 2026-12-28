"""JWT verification, principal resolution, and the get_principal FastAPI dependency.

Flow per request
----------------
1. AUTH_ENABLED=false  →  return the configured dev principal (local / CI).
2. Service-account key →  return a service Principal (M2M bypass).
3. Supabase JWT        →  decode + verify (HS256), then resolve org membership
                          from the DB.

Membership resolution runs as the DB owner (bypasses RLS by design — the owner
role is not subject to row-level policies). RLS is defense-in-depth for direct
Supabase-client / PostgREST access, not the primary enforcement layer here.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Annotated, Any

import jwt
from fastapi import Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import get_settings
from app.db.postgres import postgres
from app.schemas.enums import UserRole

logger = logging.getLogger(__name__)

_bearer = HTTPBearer(auto_error=False)


# --------------------------------------------------------------------------- #
# Principal                                                                     #
# --------------------------------------------------------------------------- #


@dataclass(frozen=True, slots=True)
class Principal:
    """Resolved identity for a single request.

    org_id is None only for service-account callers that are not scoped to a
    specific tenant.  All human callers have a non-None org_id after membership
    resolution.
    """

    user_id: str
    org_id: str | None
    role: UserRole
    is_service_account: bool = False
    driver_id: str | None = None


# --------------------------------------------------------------------------- #
# JWT decoding                                                                  #
# --------------------------------------------------------------------------- #


def _decode_jwt(token: str) -> dict[str, Any]:
    """Decode and verify a Supabase HS256 JWT.

    Raises jwt.ExpiredSignatureError or jwt.InvalidTokenError on failure;
    callers catch and convert to HTTP 401.
    """
    settings = get_settings()
    return jwt.decode(
        token,
        settings.jwt_secret,
        algorithms=[settings.jwt_algorithm],
        audience=settings.jwt_audience,
        options={"require": ["sub", "exp"]},
    )


# --------------------------------------------------------------------------- #
# Membership resolution                                                         #
# --------------------------------------------------------------------------- #


async def _resolve_membership(
    user_id: str,
    org_id_hint: str | None,
) -> tuple[str, UserRole, str | None]:
    """Return (org_id, role, driver_id) for the given user.

    When Postgres is unavailable (fixture mode) returns the dev-auth defaults so
    the app stays fully functional without a database.  When the DB is available
    the query runs as owner, bypassing RLS (intentional; see module docstring).

    Raises HTTP 403 if no active membership is found.
    """
    settings = get_settings()

    if not postgres.available:
        return (
            settings.dev_auth_org_id,
            UserRole(settings.dev_auth_role),
            None,
        )

    if org_id_hint:
        rows = await postgres.fetch(
            """
            SELECT m.organization_id, m.role, d.id AS driver_id
            FROM   organization_memberships m
            JOIN   organizations o ON o.id = m.organization_id
            LEFT   JOIN drivers d
                     ON d.user_id = m.user_id
                    AND d.organization_id = m.organization_id
            WHERE  m.user_id        = $1
              AND  m.organization_id = $2
              AND  m.status         = 'active'
              AND  o.status         = 'active'
            LIMIT  1
            """,
            user_id,
            org_id_hint,
        )
    else:
        rows = await postgres.fetch(
            """
            SELECT m.organization_id, m.role, d.id AS driver_id
            FROM   organization_memberships m
            JOIN   organizations o ON o.id = m.organization_id
            LEFT   JOIN drivers d
                     ON d.user_id = m.user_id
                    AND d.organization_id = m.organization_id
            WHERE  m.user_id = $1
              AND  m.status  = 'active'
              AND  o.status  = 'active'
            ORDER  BY m.created_at
            LIMIT  1
            """,
            user_id,
        )

    if not rows:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No active organization membership for this account.",
        )

    row = rows[0]
    return (
        str(row["organization_id"]),
        UserRole(row["role"]),
        str(row["driver_id"]) if row["driver_id"] else None,
    )


# --------------------------------------------------------------------------- #
# FastAPI dependency                                                            #
# --------------------------------------------------------------------------- #


async def get_principal(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    x_org_id: Annotated[str | None, Header(alias="X-Org-Id")] = None,
    x_dev_driver_id: Annotated[str | None, Header(alias="X-Dev-Driver-Id")] = None,
) -> Principal:
    """FastAPI dependency that resolves the caller's Principal for a request.

    Inject via ``principal: Annotated[Principal, Depends(get_principal)]``.
    """
    settings = get_settings()

    # ------------------------------------------------------------------
    # 1. Dev bypass — AUTH_ENABLED=false skips all verification.
    #    X-Dev-Driver-Id lets local tools (scripts/simulate_gps.py) act as a
    #    specific driver. It is read ONLY in this branch, so it has no effect
    #    when auth is enabled (and auth cannot be disabled outside local dev).
    # ------------------------------------------------------------------
    if not settings.auth_enabled:
        if x_dev_driver_id:
            return Principal(
                user_id=settings.dev_auth_user_id,
                org_id=settings.dev_auth_org_id,
                role=UserRole.DRIVER,
                driver_id=x_dev_driver_id,
            )
        return Principal(
            user_id=settings.dev_auth_user_id,
            org_id=settings.dev_auth_org_id,
            role=UserRole(settings.dev_auth_role),
        )

    # ------------------------------------------------------------------
    # 2. Require a bearer token.
    # ------------------------------------------------------------------
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = credentials.credentials

    # ------------------------------------------------------------------
    # 3. Service-account fast path (M2M — no JWT, no DB lookup).
    # ------------------------------------------------------------------
    if settings.service_account_key and token == settings.service_account_key:
        return Principal(
            user_id="service-account",
            org_id=None,
            role=UserRole.ADMIN,
            is_service_account=True,
        )

    # ------------------------------------------------------------------
    # 4. Supabase JWT verification.
    # ------------------------------------------------------------------
    try:
        claims = _decode_jwt(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    except jwt.InvalidTokenError as exc:
        logger.debug("JWT rejected: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user_id: str = claims["sub"]

    # ------------------------------------------------------------------
    # 5. Membership resolution (owner-role query, not RLS-gated).
    # ------------------------------------------------------------------
    org_id, role, driver_id = await _resolve_membership(user_id, x_org_id)

    return Principal(
        user_id=user_id,
        org_id=org_id,
        role=role,
        driver_id=driver_id,
    )


# --------------------------------------------------------------------------- #
# WebSocket / non-Depends authentication                                        #
# --------------------------------------------------------------------------- #


async def resolve_principal_from_token(token: str | None) -> Principal:
    """Resolve a Principal from a raw bearer token string.

    Mirrors the logic of get_principal but without FastAPI Depends so it can be
    called from WebSocket handlers where the standard dependency injection is
    unavailable.  Raises HTTPException on auth failure — callers should close
    the WebSocket with code 1008 and return.
    """
    settings = get_settings()

    if not settings.auth_enabled:
        return Principal(
            user_id=settings.dev_auth_user_id,
            org_id=settings.dev_auth_org_id,
            role=UserRole(settings.dev_auth_role),
        )

    if token is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if settings.service_account_key and token == settings.service_account_key:
        return Principal(
            user_id="service-account",
            org_id=None,
            role=UserRole.ADMIN,
            is_service_account=True,
        )

    try:
        claims = _decode_jwt(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired.",
        ) from None
    except jwt.InvalidTokenError as exc:
        logger.debug("WS JWT rejected: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token.",
        ) from exc

    user_id: str = claims["sub"]
    org_id, role, driver_id = await _resolve_membership(user_id, None)
    return Principal(user_id=user_id, org_id=org_id, role=role, driver_id=driver_id)


# --------------------------------------------------------------------------- #
# RBAC dependencies                                                             #
# --------------------------------------------------------------------------- #


async def require_admin(
    principal: Annotated[Principal, Depends(get_principal)],
) -> Principal:
    """FastAPI dependency: raise 403 unless the caller is admin or a service account."""
    if not principal.is_service_account and principal.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin role required.",
        )
    return principal


async def require_dispatcher_or_admin(
    principal: Annotated[Principal, Depends(get_principal)],
) -> Principal:
    """FastAPI dependency: raise 403 if the caller is a driver."""
    if principal.role == UserRole.DRIVER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dispatcher or admin role required.",
        )
    return principal


async def require_driver(
    principal: Annotated[Principal, Depends(get_principal)],
) -> Principal:
    """FastAPI dependency: raise 403 unless the caller is a driver."""
    if principal.role != UserRole.DRIVER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Driver role required.",
        )
    return principal
