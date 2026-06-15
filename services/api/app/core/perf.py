"""Opt-in, lightweight timing for the GPS ingest hot path.

Disabled by default (``settings.gps_timing_enabled`` / ``GPS_TIMING=true``).
When off, ``stage`` is a near-no-op so the instrumentation can stay in the hot
path permanently; when on, each stage logs its wall-clock duration at DEBUG so
you can see where a ping spends its milliseconds (validation, Redis, enqueue,
batch persistence).
"""

import logging
import time
from collections.abc import Iterator
from contextlib import contextmanager

from app.core.config import get_settings

logger = logging.getLogger("app.perf.gps")


def timing_enabled() -> bool:
    return get_settings().gps_timing_enabled


@contextmanager
def stage(name: str) -> Iterator[None]:
    """Time a named stage and log it at DEBUG when timing is enabled."""
    if not timing_enabled():
        yield
        return
    start = time.perf_counter()
    try:
        yield
    finally:
        logger.debug("gps stage %-20s %.2f ms", name, (time.perf_counter() - start) * 1000)


def record(name: str, elapsed_ms: float) -> None:
    """Log a pre-measured duration (used where a context manager is awkward)."""
    if timing_enabled():
        logger.debug("gps stage %-20s %.2f ms", name, elapsed_ms)
