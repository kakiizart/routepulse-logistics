"""asyncpg connection pool.

Connection is attempted once at startup with a short timeout. If Postgres is not
running (e.g. fixtures-only development), the API logs a warning and keeps serving
seed-style fixture data — it never crashes on a missing database.
"""

import asyncio
import logging
from collections.abc import Iterable, Sequence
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
                asyncpg.create_pool(
                    settings.database_url,
                    min_size=settings.db_pool_min_size,
                    max_size=settings.db_pool_max_size,
                ),
                timeout=settings.connect_timeout_seconds,
            )
            logger.info(
                "Postgres connected (pool %d–%d).",
                settings.db_pool_min_size,
                settings.db_pool_max_size,
            )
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

    async def fetchval(self, query: str, *args: Any) -> Any:
        return await self.pool.fetchval(query, *args)

    async def execute(self, query: str, *args: Any) -> str:
        status: str = await self.pool.execute(query, *args)
        return status

    async def executemany(self, query: str, args: Iterable[Sequence[Any]]) -> None:
        """Run one statement over many parameter sets in a single transaction.

        Used by the GPS history writer to persist a whole batch of pings with
        one commit instead of one transaction per row.
        """
        async with self.pool.acquire() as conn, conn.transaction():
            await conn.executemany(query, args)

    async def ping(self) -> bool:
        if self._pool is None:
            return False
        try:
            await self.fetchval("select 1")
            return True
        except Exception:  # noqa: BLE001
            return False


postgres = PostgresPool()
