"""FastAPI application entrypoint."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.core.config import get_settings
from app.core.logging import configure_logging
from app.db.postgres import postgres
from app.db.redis import redis_client
from app.routers import api_router, health


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    configure_logging()
    settings = get_settings()
    if settings.database_enabled:
        await postgres.connect()
    if settings.redis_enabled:
        await redis_client.connect()
    yield
    await redis_client.disconnect()
    await postgres.disconnect()


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="RoutePulse API",
        version=__version__,
        description="Last-mile logistics intelligence backend.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health.router)
    app.include_router(api_router, prefix=settings.api_v1_prefix)

    return app


app = create_app()
