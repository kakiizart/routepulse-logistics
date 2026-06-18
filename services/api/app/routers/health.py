"""Liveness / readiness endpoints."""

from fastapi import APIRouter, Response
from pydantic import BaseModel

from app import __version__
from app.core.config import get_settings
from app.db.postgres import postgres
from app.db.redis import redis_client

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str
    database: str
    redis: str


@router.get("/health/live")
async def liveness() -> dict[str, str]:
    """Liveness probe — always 200 while the process is running."""
    return {"status": "ok"}


@router.get("/health", response_model=HealthResponse)
async def health(response: Response) -> HealthResponse:
    """Readiness probe — returns 503 when a required dependency is unavailable."""
    settings = get_settings()
    database_ok = await postgres.ping()
    redis_ok = await redis_client.ping()

    # Only signal not-ready when the DB is required but unreachable.
    # Fixtures mode (database_enabled=False) always passes.
    not_ready = settings.database_enabled and not database_ok
    if not_ready:
        response.status_code = 503

    return HealthResponse(
        status="degraded" if not_ready else "ok",
        service=settings.app_name,
        version=__version__,
        environment=settings.environment,
        database="connected" if database_ok else "unavailable (fixtures)",
        redis="connected" if redis_ok else "unavailable",
    )
