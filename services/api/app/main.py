"""FastAPI application entrypoint."""

import asyncio
import contextlib
import logging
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
from app.websocket import run_tracking_listener
from app.workers.location_history import location_writer

logger = logging.getLogger(__name__)


def _assert_production_config(settings) -> None:  # type: ignore[no-untyped-def]
    """Fail fast before accepting traffic if required env vars are absent.

    Only enforced outside local/dev so developers can run without Supabase
    credentials (set AUTH_ENABLED=false in .env for that path).
    """
    if settings.environment in ("local", "dev"):
        return
    missing: list[str] = []
    if not settings.auth_enabled:
        missing.append("AUTH_ENABLED must not be false in staging/production")
    if settings.auth_enabled and not settings.jwt_secret:
        missing.append("JWT_SECRET")
    # Localhost in CORS origins is a misconfiguration in any hosted environment.
    # In staging this is a warning; in prod it blocks startup.
    local_origins = [
        o for o in settings.cors_origins if "localhost" in o or "127.0.0.1" in o
    ]
    if local_origins:
        if settings.environment == "prod":
            missing.append(
                f"CORS_ORIGINS contains localhost entries in production: {local_origins}"
            )
        else:
            logger.warning(
                "CORS_ORIGINS contains localhost entries in %s: %s — "
                "set CORS_ORIGINS to the real staging domain before launch.",
                settings.environment,
                local_origins,
            )
    if missing:
        raise RuntimeError(
            f"Required configuration missing for environment={settings.environment!r}: "
            + ", ".join(missing)
        )


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    configure_logging()
    settings = get_settings()
    _assert_production_config(settings)
    if settings.database_enabled and await postgres.connect():
        # Drain GPS history inserts off the request path (one writer per process).
        location_writer.start()
    listener: asyncio.Task[None] | None = None
    if settings.redis_enabled and await redis_client.connect():
        # Bridge Redis pub/sub tracking events to this process's WebSockets.
        listener = asyncio.create_task(run_tracking_listener())
    yield
    await location_writer.stop()  # flush queued history before the pool closes
    if listener is not None:
        listener.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await listener
    await redis_client.disconnect()
    await postgres.disconnect()


def create_app() -> FastAPI:
    settings = get_settings()

    # Disable the interactive docs UI in staging/prod. They expose internal
    # schema details and are unnecessary when the API is consumed by known clients.
    _is_hosted = settings.environment not in ("local", "dev")
    app = FastAPI(
        title="RoutePulse API",
        version=__version__,
        description="Last-mile logistics intelligence backend.",
        lifespan=lifespan,
        docs_url=None if _is_hosted else "/docs",
        redoc_url=None if _is_hosted else "/redoc",
        openapi_url=None if _is_hosted else "/openapi.json",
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
