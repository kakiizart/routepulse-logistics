"""asyncpg connection pool.

Connection is attempted once at startup with a short timeout. If Postgres is not
running (e.g. fixtures-only development), the API logs a warning and keeps serving
seed-style fixture data — it never crashes on a missing database.
"""

import asyncio
import logging
from typing import Any

import asyncpg

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class PostgresPool:
    def __init__(self) -> None:
        self._pool: asyncpg.Pool | None = None

    @property
    def available(self) -> bool:
        return self._pool is not None

    @property
    def pool(self) -> asyncpg.Pool:
        if self._pool is None:
            raise RuntimeError("Postgres pool is not connected.")
        return self._pool

    async def connect(self) -> bool:
        settings = get_settings()
        try:
            self._pool = await asyncio.wait_for(
                asyncpg.create_pool(settings.database_url, min_size=1, max_size=10),
                timeout=settings.connect_timeout_seconds,
            )
            logger.info("Postgres connected.")
            return True
        except Exception as exc:  # noqa: BLE001 — degrade to fixtures on any failure
            self._pool = None
            logger.warning("Postgres unavailable (%s) — serving fixture data.", exc)
            return False

    async def disconnect(self) -> None:
        if self._pool is not None:
            await self._pool.close()
            self._pool = None

    async def fetch(self, query: str, *args: Any) -> list[asyncpg.Record]:
        records: list[asyncpg.Record] = await self.pool.fetch(query, *args)
        return records


postgres = PostgresPool()
