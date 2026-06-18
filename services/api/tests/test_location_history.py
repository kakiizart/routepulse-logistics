"""Unit tests for the async GPS history writer + hot-path validation cache.

These exercise the off-request persistence machinery directly (no HTTP, no DB)
using an injected flush function, plus the TTL cache that backs cached driver/
route validation. The event loop is driven with ``asyncio.run`` per test, the
same pattern as ``test_db_integration``.
"""

import asyncio
from collections.abc import Callable
from datetime import UTC, datetime

from app.core.ttl_cache import TTLCache
from app.schemas import DriverLocation, LatLng, LocationUpdateRequest
from app.services import drivers as drivers_service
from app.services import tracking as tracking_service
from app.workers.location_history import LocationHistoryWriter


def _ping(index: int) -> DriverLocation:
    return DriverLocation(
        driver_id=f"drv-{index}",
        location=LatLng(latitude=42.1, longitude=-80.1),
        heading_deg=90,
        speed_mph=25.0,
        recorded_at=datetime(2026, 6, 8, 11, 0, tzinfo=UTC),
    )


async def _wait_until(predicate: Callable[[], bool], *, timeout: float = 3.0) -> None:
    loop = asyncio.get_running_loop()
    deadline = loop.time() + timeout
    while loop.time() < deadline:
        if predicate():
            return
        await asyncio.sleep(0.01)
    raise AssertionError("condition was not met within the timeout")


async def _unused_flush(rows: list[DriverLocation]) -> int:
    raise AssertionError("flush must not run when the worker is not started")


# ---------------------------------------------------------------------------
# Batch writer
# ---------------------------------------------------------------------------


def test_writer_batches_by_size() -> None:
    """A backlog larger than the batch size is written in batch-sized chunks."""

    async def scenario() -> None:
        batches: list[int] = []

        async def flush(rows: list[DriverLocation]) -> int:
            batches.append(len(rows))
            return len(rows)

        writer = LocationHistoryWriter(flush, batch_size=10, flush_interval=0.05, max_queue=100)
        for i in range(25):
            assert writer.enqueue(_ping(i)) is True

        writer.start()
        await _wait_until(lambda: writer.stats.persisted >= 25)
        await writer.stop()

        assert batches == [10, 10, 5]
        assert writer.stats.persisted == 25
        assert writer.stats.batches == 3
        assert writer.stats.dropped == 0

    asyncio.run(scenario())


def test_enqueue_drops_when_queue_full() -> None:
    """A full bounded queue drops (and counts) rows without raising or blocking."""

    async def scenario() -> None:
        writer = LocationHistoryWriter(_unused_flush, max_queue=5, batch_size=10)

        results = [writer.enqueue(_ping(i)) for i in range(7)]

        assert results == [True, True, True, True, True, False, False]
        assert writer.stats.enqueued == 5
        assert writer.stats.dropped == 2
        assert writer.pending == 5

    asyncio.run(scenario())


def test_stop_flushes_pending_rows() -> None:
    """Graceful shutdown drains and flushes everything still queued."""

    async def scenario() -> None:
        flushed: list[DriverLocation] = []

        async def flush(rows: list[DriverLocation]) -> int:
            flushed.extend(rows)
            return len(rows)

        writer = LocationHistoryWriter(flush, batch_size=100, flush_interval=0.05, max_queue=1000)
        for i in range(40):
            writer.enqueue(_ping(i))

        writer.start()
        await writer.stop()

        assert len(flushed) == 40
        assert writer.stats.persisted == 40
        assert writer.pending == 0

    asyncio.run(scenario())


def test_flush_failure_does_not_kill_worker() -> None:
    """A failing flush is isolated: it is counted and later batches still persist."""

    async def scenario() -> None:
        attempts: list[int] = []

        async def flaky(rows: list[DriverLocation]) -> int:
            attempts.append(len(rows))
            if len(attempts) == 1:
                raise RuntimeError("database unavailable")
            return len(rows)

        writer = LocationHistoryWriter(flaky, batch_size=5, flush_interval=0.05, max_queue=100)
        for i in range(5):
            writer.enqueue(_ping(i))

        writer.start()
        await _wait_until(lambda: writer.stats.flush_failures >= 1)

        # The worker survived the failed batch; a fresh batch still gets written.
        for i in range(3):
            writer.enqueue(_ping(100 + i))
        await _wait_until(lambda: writer.stats.persisted >= 3)
        await writer.stop()

        assert writer.stats.flush_failures == 1
        assert writer.stats.persisted == 3  # first batch dropped, second succeeded

    asyncio.run(scenario())


# ---------------------------------------------------------------------------
# TTL validation cache
# ---------------------------------------------------------------------------


def test_ttl_cache_serves_within_ttl_then_reloads_after_expiry() -> None:
    async def scenario() -> None:
        clock = {"t": 0.0}
        calls = {"n": 0}

        async def loader() -> str:
            calls["n"] += 1
            return "value"

        cache: TTLCache[str, str] = TTLCache(10.0, time_fn=lambda: clock["t"])

        assert await cache.get_or_load("k", loader) == "value"
        assert await cache.get_or_load("k", loader) == "value"
        assert calls["n"] == 1  # second read served from cache

        clock["t"] = 11.0  # advance past the TTL
        assert await cache.get_or_load("k", loader) == "value"
        assert calls["n"] == 2  # reloaded after expiry

    asyncio.run(scenario())


def test_ttl_cache_single_flights_misses_and_caches_none() -> None:
    async def scenario() -> None:
        calls = {"n": 0}
        entered = asyncio.Event()
        release = asyncio.Event()

        async def slow_loader() -> str | None:
            calls["n"] += 1
            entered.set()
            await release.wait()
            return None

        cache: TTLCache[str, str | None] = TTLCache(10.0)

        first = asyncio.create_task(cache.get_or_load("k", slow_loader))
        await entered.wait()  # first loader is in flight
        second = asyncio.create_task(cache.get_or_load("k", slow_loader))
        await asyncio.sleep(0)  # let `second` reach the per-key lock
        release.set()

        assert await first is None
        assert await second is None
        assert calls["n"] == 1  # single-flight: one loader for two concurrent misses

        # The negative result is cached, so no reload happens within the TTL.
        assert await cache.get_or_load("k", slow_loader) is None
        assert calls["n"] == 1

    asyncio.run(scenario())


# ---------------------------------------------------------------------------
# Cached validation on the ingest path
# ---------------------------------------------------------------------------


def test_post_location_validates_driver_through_cache(monkeypatch) -> None:  # type: ignore[no-untyped-def]
    """Repeated pings for the same driver validate the roster once, not per ping."""
    calls = {"n": 0}
    real_get_driver = drivers_service.get_driver

    async def counting_get_driver(driver_id: str, org_id: str | None = None):  # type: ignore[no-untyped-def]
        calls["n"] += 1
        return await real_get_driver(driver_id, org_id)

    monkeypatch.setattr(drivers_service, "get_driver", counting_get_driver)

    async def scenario() -> None:
        tracking_service.reset_hot_path_caches()
        update = LocationUpdateRequest(lat=42.07, lng=-80.09)
        await tracking_service.post_location("drv-sarah-chen", update)
        await tracking_service.post_location("drv-sarah-chen", update)

    asyncio.run(scenario())

    assert calls["n"] == 1  # second ping hit the validation cache
