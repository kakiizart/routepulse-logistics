"""Asynchronous batch writer for the ``driver_locations`` cold store.

The GPS ingest endpoint enqueues each ping here and returns immediately; a
single worker per API process drains the bounded queue and writes rows in
batches — one transaction per batch instead of one commit per ping. This keeps
the slow, synchronous database write off the request path entirely.

Safety properties:
- **Bounded**: the queue has a hard size cap. ``enqueue`` never blocks the
  request; if the queue is full it drops the row and counts it. The latest
  position always lives in Redis, so a dropped history row degrades only the
  cold store, never live tracking.
- **One worker per process**: each Uvicorn worker runs exactly one writer
  draining only its own in-memory queue — no cross-process duplication or
  double-insert when running ``--workers N``.
- **Graceful drain**: on shutdown the worker flushes whatever is still queued
  before the pool closes.
"""

import asyncio
import contextlib
import logging
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from app.core import perf
from app.schemas import DriverLocation

logger = logging.getLogger(__name__)

# A batch flush takes a drained list of pings and returns how many were written.
FlushFn = Callable[[list[DriverLocation]], Awaitable[int]]


@dataclass
class WriterStats:
    enqueued: int = 0
    persisted: int = 0
    dropped: int = 0
    batches: int = 0
    flush_failures: int = 0


class LocationHistoryWriter:
    def __init__(
        self,
        flush: FlushFn,
        *,
        max_queue: int = 10_000,
        batch_size: int = 100,
        flush_interval: float = 0.5,
        shutdown_timeout: float = 5.0,
        poll_interval: float = 0.25,
    ) -> None:
        self._flush = flush
        self._batch_size = max(1, batch_size)
        self._flush_interval = max(0.0, flush_interval)
        self._shutdown_timeout = max(0.0, shutdown_timeout)
        self._poll_interval = max(0.01, poll_interval)
        self._queue: asyncio.Queue[DriverLocation] = asyncio.Queue(maxsize=max(1, max_queue))
        self._task: asyncio.Task[None] | None = None
        self._stopping = asyncio.Event()
        self.stats = WriterStats()

    @property
    def running(self) -> bool:
        return self._task is not None and not self._task.done()

    @property
    def pending(self) -> int:
        return self._queue.qsize()

    def start(self) -> None:
        """Spawn the drain loop (idempotent)."""
        if self.running:
            return
        self._stopping.clear()
        self._task = asyncio.create_task(self._run(), name="location-history-writer")

    def enqueue(self, ping: DriverLocation) -> bool:
        """Queue a ping for persistence. Non-blocking; drops & counts when full."""
        try:
            self._queue.put_nowait(ping)
        except asyncio.QueueFull:
            self.stats.dropped += 1
            if self.stats.dropped % 100 == 1:  # throttle the warning under overload
                logger.warning(
                    "driver_locations queue full (max=%d) — dropped %d history rows so far; "
                    "live tracking is unaffected (latest position is in Redis).",
                    self._queue.maxsize,
                    self.stats.dropped,
                )
            return False
        self.stats.enqueued += 1
        return True

    async def _run(self) -> None:
        try:
            while True:
                batch = await self._collect_batch()
                if batch:
                    await self._flush_batch(batch)
                if self._stopping.is_set() and self._queue.empty():
                    return
        except asyncio.CancelledError:
            # Hard cancel (graceful drain budget exceeded): best-effort final flush.
            remaining = self._drain_available(limit=None)
            if remaining:
                with contextlib.suppress(Exception):
                    await self._flush_batch(remaining)
            raise

    async def _collect_batch(self) -> list[DriverLocation]:
        """Block for one ping, then greedily gather up to a full batch.

        While stopping, never blocks — just takes whatever is already queued so
        the drain loop can finish.
        """
        loop = asyncio.get_running_loop()
        batch: list[DriverLocation] = []

        if not self._stopping.is_set():
            while not batch:
                if self._stopping.is_set():
                    break
                try:
                    batch.append(
                        await asyncio.wait_for(self._queue.get(), timeout=self._poll_interval)
                    )
                except TimeoutError:
                    continue  # wake periodically so stop() is honored promptly

        # Pull everything already waiting, up to the batch cap.
        batch.extend(self._drain_available(limit=self._batch_size - len(batch)))

        # Steady state: linger briefly to let a partial batch fill before flushing.
        want_more = 0 < len(batch) < self._batch_size and self._flush_interval > 0
        if want_more and not self._stopping.is_set():
            deadline = loop.time() + self._flush_interval
            while len(batch) < self._batch_size:
                remaining = deadline - loop.time()
                if remaining <= 0:
                    break
                try:
                    batch.append(await asyncio.wait_for(self._queue.get(), timeout=remaining))
                except TimeoutError:
                    break
        return batch

    def _drain_available(self, *, limit: int | None) -> list[DriverLocation]:
        """Remove and return up to ``limit`` already-queued items (no waiting)."""
        items: list[DriverLocation] = []
        while limit is None or len(items) < limit:
            try:
                items.append(self._queue.get_nowait())
            except asyncio.QueueEmpty:
                break
        return items

    async def _flush_batch(self, batch: list[DriverLocation]) -> None:
        start = time.perf_counter()
        try:
            written = await self._flush(batch)
        except Exception:  # noqa: BLE001 — a failed flush must not kill the worker
            self.stats.flush_failures += 1
            logger.exception(
                "driver_locations batch flush failed — dropping %d rows.", len(batch)
            )
            return
        self.stats.persisted += written
        self.stats.batches += 1
        perf.record("db_batch_persist", (time.perf_counter() - start) * 1000)

    async def stop(self) -> None:
        """Signal shutdown and wait for the queue to drain (then hard-cancel)."""
        self._stopping.set()
        task = self._task
        if task is None:
            return
        try:
            await asyncio.wait_for(asyncio.shield(task), timeout=self._shutdown_timeout)
        except TimeoutError:
            logger.warning(
                "location-history writer did not drain within %.1fs — cancelling "
                "(%d rows still queued).",
                self._shutdown_timeout,
                self._queue.qsize(),
            )
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
        finally:
            self._task = None


def _build_location_writer() -> LocationHistoryWriter:
    # Imported lazily so this module stays decoupled from settings/repos for
    # unit tests (which construct their own writer with an injected flush).
    from app.core.config import get_settings
    from app.repositories import tracking as tracking_repo

    settings = get_settings()
    return LocationHistoryWriter(
        tracking_repo.insert_locations_batch,
        max_queue=settings.gps_history_queue_max,
        batch_size=settings.gps_history_batch_size,
        flush_interval=settings.gps_history_flush_interval_seconds,
        shutdown_timeout=settings.gps_history_shutdown_timeout_seconds,
    )


# One writer per API process; started/stopped by the app lifespan in DB mode.
location_writer = _build_location_writer()
