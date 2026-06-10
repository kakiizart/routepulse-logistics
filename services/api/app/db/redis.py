"""Redis client (live-tracking hot path, queues later).

Same degradation contract as `app.db.postgres`: missing Redis logs a warning and the
API keeps running.
"""

import asyncio
import logging

import redis.asyncio as aioredis

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class RedisClient:
    def __init__(self) -> None:
        self._client: aioredis.Redis | None = None

    @property
    def available(self) -> bool:
        return self._client is not None

    @property
    def client(self) -> aioredis.Redis:
        if self._client is None:
            raise RuntimeError("Redis client is not connected.")
        return self._client

    async def connect(self) -> bool:
        settings = get_settings()
        try:
            client: aioredis.Redis = aioredis.from_url(  # type: ignore[no-untyped-call]
                settings.redis_url, decode_responses=True
            )
            await asyncio.wait_for(client.ping(), timeout=settings.connect_timeout_seconds)
            self._client = client
            logger.info("Redis connected.")
            return True
        except Exception as exc:  # noqa: BLE001 — degrade gracefully on any failure
            self._client = None
            logger.warning("Redis unavailable (%s) — live-tracking hot path disabled.", exc)
            return False

    async def disconnect(self) -> None:
        if self._client is not None:
            await self._client.aclose()
            self._client = None

    async def ping(self) -> bool:
        if self._client is None:
            return False
        try:
            await self._client.ping()
            return True
        except Exception:  # noqa: BLE001
            return False


redis_client = RedisClient()
