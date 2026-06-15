"""A tiny async TTL cache for hot-path lookups.

Used by the GPS ingest path to validate driver/route existence and to enrich
WebSocket events without re-querying the roster on every ping. Entries expire
after ``ttl_seconds``; a cache miss is filled through a per-key lock so that a
burst of concurrent misses triggers exactly one loader call (single-flight),
not one per request. ``None`` is a cacheable value, so negative lookups (e.g.
"no such driver") are remembered for the TTL too.
"""

import asyncio
import time
from collections.abc import Awaitable, Callable
from typing import Generic, TypeVar

K = TypeVar("K")
V = TypeVar("V")


class TTLCache(Generic[K, V]):
    def __init__(
        self,
        ttl_seconds: float,
        *,
        time_fn: Callable[[], float] = time.monotonic,
    ) -> None:
        self._ttl = ttl_seconds
        self._time = time_fn
        self._entries: dict[K, tuple[float, V]] = {}
        self._locks: dict[K, asyncio.Lock] = {}

    def _fresh(self, key: K) -> tuple[bool, V | None]:
        entry = self._entries.get(key)
        if entry is None or (self._time() - entry[0]) >= self._ttl:
            return False, None
        return True, entry[1]

    async def get_or_load(self, key: K, loader: Callable[[], Awaitable[V]]) -> V:
        """Return the cached value, or call ``loader`` once and cache the result."""
        hit, value = self._fresh(key)
        if hit:
            return value  # type: ignore[return-value]  # hit implies a stored V
        lock = self._locks.setdefault(key, asyncio.Lock())
        async with lock:
            # Another waiter may have filled the entry while we waited for the lock.
            hit, value = self._fresh(key)
            if hit:
                return value  # type: ignore[return-value]
            loaded = await loader()
            self._entries[key] = (self._time(), loaded)
            return loaded

    def clear(self) -> None:
        self._entries.clear()
        self._locks.clear()
