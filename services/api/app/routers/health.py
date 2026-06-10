"""Liveness / readiness endpoint."""

from fastapi import APIRouter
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


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    settings = get_settings()
    database_ok = await postgres.ping()
    redis_ok = await redis_client.ping()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=__version__,
        environment=settings.environment,
        database="connected" if database_ok else "unavailable (fixtures)",
        redis="connected" if redis_ok else "unavailable",
    )
