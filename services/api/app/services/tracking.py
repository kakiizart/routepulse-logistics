"""Live tracking: GPS ingest, latest-location reads, fleet status, WS events.

Data paths, in degradation order:
- Redis available → latest pings live in `routepulse:drivers:{id}:latest_location`
  and events fan out over pub/sub.
- Postgres available → every ping is appended to `driver_locations` (cold store)
  and the latest row per driver backfills the cache on reads.
- Neither → an in-process store over the bundled fixtures, so the demo (and the
  test suite) stays live without Docker; WS events broadcast in-process.
"""

import json
import logging
from datetime import datetime
from typing import NamedTuple

from app.core import perf
from app.core.config import get_settings
from app.core.ttl_cache import TTLCache
from app.db.fixtures import SAMPLE_DRIVER_LOCATIONS
from app.db.postgres import postgres
from app.db.redis import redis_client
from app.repositories import tracking as tracking_repo
from app.repositories.base import EASTERN
from app.schemas import (
    Driver,
    DriverLocation,
    DriverLocationEvent,
    FleetDriverStatus,
    LatLng,
    LocationUpdateRequest,
    Route,
    Vehicle,
)
from app.services import drivers as drivers_service
from app.services import routes as routes_service
from app.services import vehicles as vehicles_service
from app.websocket import TRACKING_CHANNEL, manager
from app.workers.location_history import location_writer

logger = logging.getLogger(__name__)

# Demo risk presentation by route code — mirrors the locked dispatcher screens.
# A real risk engine (ETA vs window projection) replaces this in a later phase.
_RISK_BY_ROUTE_CODE = {
    "ERP-104": "on_time",
    "ERP-112": "at_risk",
    "ERP-118": "on_time",
    "ERP-121": "delayed",
}
_DEFAULT_RISK = "on_time"

# Latest ping per driver when Redis is down (also seeded lazily from fixtures).
_LOCAL_LATEST: dict[str, DriverLocation] = {}

# Hot-path caches. Driver/route existence is validated through a short TTL cache
# so steady pings from the same fleet skip the roster queries; WS-event
# enrichment (route code + truck number) is built from one cached fleet snapshot
# rather than re-queried per ping. Keys include org_id for tenant isolation.
_settings = get_settings()
_driver_cache: TTLCache[str, Driver | None] = TTLCache(_settings.gps_validation_cache_ttl_seconds)
_route_cache: TTLCache[str, Route | None] = TTLCache(_settings.gps_validation_cache_ttl_seconds)


class _Enrichment(NamedTuple):
    route: Route | None
    truck_number: str | None


_enrichment_cache: TTLCache[str, dict[str, _Enrichment]] = TTLCache(
    _settings.gps_fleet_context_ttl_seconds
)


class DriverNotFoundError(Exception):
    pass


class RouteNotFoundError(Exception):
    pass


# ---------------------------------------------------------------------------
# Reads
# ---------------------------------------------------------------------------


async def get_driver_location(driver_id: str, org_id: str | None = None) -> DriverLocation | None:
    """Latest ping for one driver: Redis → local store → Postgres → fixtures."""
    if redis_client.available:
        cached = await tracking_repo.cached_latest(driver_id)
        if cached is not None:
            return cached
    if driver_id in _LOCAL_LATEST:
        return _LOCAL_LATEST[driver_id]
    if postgres.available:
        return await tracking_repo.latest_for_driver(driver_id, org_id)
    return next((p for p in SAMPLE_DRIVER_LOCATIONS if p.driver_id == driver_id), None)


async def _latest_locations(org_id: str | None = None) -> dict[str, DriverLocation]:
    """Latest ping per driver from the best available source."""
    latest: dict[str, DriverLocation] = {}
    if postgres.available:
        latest.update(await tracking_repo.latest_locations(org_id))
    else:
        latest.update({p.driver_id: p for p in SAMPLE_DRIVER_LOCATIONS})
    latest.update(_LOCAL_LATEST)  # in-process pings beat cold reads
    if redis_client.available:
        for driver_id in list(latest):
            cached = await tracking_repo.cached_latest(driver_id)
            if cached is not None:
                latest[driver_id] = cached
    return latest


async def fleet_status(org_id: str | None = None) -> list[FleetDriverStatus]:
    """Latest position + route progress per driver with a known location."""
    drivers, vehicles, routes = await _fleet_context(org_id)
    vehicles_by_id = {v.id: v for v in vehicles}
    routes_by_driver = _routes_by_driver(routes)
    latest = await _latest_locations(org_id)

    fleet: list[FleetDriverStatus] = []
    for driver in drivers:
        ping = latest.get(driver.id)
        if ping is None:
            continue
        vehicle = vehicles_by_id.get(driver.vehicle_id) if driver.vehicle_id else None
        route = routes_by_driver.get(driver.id)
        completed = sum(1 for s in route.stops if s.completed_at_iso is not None) if route else 0
        fleet.append(
            FleetDriverStatus(
                driver_id=driver.id,
                driver_name=driver.full_name,
                truck_number=vehicle.label if vehicle else None,
                route_id=route.id if route else ping.route_id,
                route_code=route.code if route else None,
                lat=ping.location.latitude,
                lng=ping.location.longitude,
                speed=ping.speed_mph,
                heading=ping.heading_deg,
                status=driver.status.value,
                last_updated=ping.recorded_at,
                completed_stops=completed,
                total_stops=len(route.stops) if route else 0,
                risk_level=_risk_for(route),
            )
        )
    fleet.sort(key=lambda f: f.route_code or "~")
    return fleet


# ---------------------------------------------------------------------------
# Ingest
# ---------------------------------------------------------------------------


async def _validate_driver(driver_id: str, org_id: str | None = None) -> Driver | None:
    """Driver existence via the TTL cache (one roster query per TTL window)."""
    cache_key = f"{org_id or ''}:{driver_id}"
    return await _driver_cache.get_or_load(
        cache_key, lambda: drivers_service.get_driver(driver_id, org_id)
    )


async def _validate_route(route_id: str, org_id: str | None = None) -> Route | None:
    """Route existence via the TTL cache."""
    cache_key = f"{org_id or ''}:{route_id}"
    return await _route_cache.get_or_load(
        cache_key, lambda: routes_service.get_route(route_id, org_id)
    )


async def _load_enrichment_map(org_id: str | None = None) -> dict[str, _Enrichment]:
    """One fleet snapshot → per-driver (assigned route, truck number)."""
    drivers, vehicles, routes = await _fleet_context(org_id)
    vehicles_by_id = {v.id: v for v in vehicles}
    routes_by_driver = _routes_by_driver(routes)
    table: dict[str, _Enrichment] = {}
    for driver in drivers:
        vehicle = vehicles_by_id.get(driver.vehicle_id) if driver.vehicle_id else None
        table[driver.id] = _Enrichment(
            route=routes_by_driver.get(driver.id),
            truck_number=vehicle.label if vehicle else None,
        )
    return table


async def _enrichment_for(driver: Driver, org_id: str | None = None) -> _Enrichment:
    cache_key = f"fleet:{org_id or ''}"
    table = await _enrichment_cache.get_or_load(
        cache_key, lambda: _load_enrichment_map(org_id)
    )
    return table.get(driver.id, _Enrichment(route=None, truck_number=None))


def reset_hot_path_caches() -> None:
    """Drop the validation + enrichment caches (tests / diagnostics)."""
    _driver_cache.clear()
    _route_cache.clear()
    _enrichment_cache.clear()


async def post_location(
    driver_id: str, update: LocationUpdateRequest, org_id: str | None = None
) -> DriverLocation:
    """Validate, cache + fan out, and enqueue one GPS ping for async persistence.

    The synchronous path is intentionally thin: cached validation, an in-memory
    latest write, one pipelined Redis round trip (cache + publish), and a
    non-blocking enqueue. The Postgres history insert is handled off the request
    thread by the batch writer, so the request never waits on the database.
    """
    with perf.stage("validate"):
        driver = await _validate_driver(driver_id, org_id)
        if driver is None:
            raise DriverNotFoundError(f"Driver {driver_id} not found.")
        route: Route | None = None
        if update.route_id is not None:
            route = await _validate_route(update.route_id, org_id)
            if route is None:
                raise RouteNotFoundError(f"Route {update.route_id} not found.")

    ping = DriverLocation(
        driver_id=driver.id,
        route_id=update.route_id,
        location=LatLng(latitude=update.lat, longitude=update.lng),
        heading_deg=update.heading,
        speed_mph=update.speed,
        battery_pct=update.battery_pct,
        recorded_at=update.recorded_at or datetime.now(tz=EASTERN),
    )
    _LOCAL_LATEST[driver.id] = ping

    event = await build_location_event(driver, ping, route, org_id)
    await _cache_and_fan_out(ping, event)

    if postgres.available:
        with perf.stage("enqueue"):
            location_writer.enqueue(ping)

    return ping


async def _cache_and_fan_out(ping: DriverLocation, event: DriverLocationEvent) -> None:
    """Update Redis latest state and deliver the event to dispatchers.

    Redis mode pipelines the cache write and publish into one round trip; the
    pub/sub listener fans out to each process's sockets. Without Redis we keep
    the in-process fallback (latest already in `_LOCAL_LATEST`) and broadcast
    directly to locally connected dispatchers.
    """
    payload = event.model_dump(mode="json", by_alias=True)
    if redis_client.available:
        with perf.stage("redis_cache_publish"):
            try:
                await tracking_repo.cache_and_publish(ping, TRACKING_CHANNEL, json.dumps(payload))
                return
            except Exception:  # noqa: BLE001 — degrade to local fanout
                logger.warning("Redis cache+publish failed — broadcasting locally.")
    with perf.stage("local_broadcast"):
        await manager.broadcast_json(payload)


async def build_location_event(
    driver: Driver, ping: DriverLocation, route: Route | None, org_id: str | None = None
) -> DriverLocationEvent:
    """The `driver_location_updated` payload dispatcher sockets receive.

    Enrichment (assigned route, truck number) comes from a TTL-cached fleet
    snapshot, so building an event costs no per-ping database queries. A
    validated `route` (the ping carried a routeId) wins over the cached
    assignment for the route code shown.
    """
    enrichment = await _enrichment_for(driver, org_id)
    effective_route = route if route is not None else enrichment.route
    return DriverLocationEvent(
        driver_id=driver.id,
        driver_name=driver.full_name,
        route_id=ping.route_id or (effective_route.id if effective_route else None),
        route_code=effective_route.code if effective_route else None,
        truck_number=enrichment.truck_number,
        lat=ping.location.latitude,
        lng=ping.location.longitude,
        speed=ping.speed_mph,
        heading=ping.heading_deg,
        risk_level=_risk_for(effective_route),
        recorded_at=ping.recorded_at,
    )


# ---------------------------------------------------------------------------
# Fleet context helpers
# ---------------------------------------------------------------------------


async def _fleet_context(
    org_id: str | None = None,
) -> tuple[list[Driver], list[Vehicle], list[Route]]:
    drivers = await drivers_service.list_drivers(org_id)
    vehicles = await vehicles_service.list_vehicles(org_id)
    routes = await routes_service.list_routes_today(org_id)
    return drivers, vehicles, routes


def _routes_by_driver(routes: list[Route]) -> dict[str, Route]:
    """One route per driver for today; an in-progress route wins over others."""
    by_driver: dict[str, Route] = {}
    for route in routes:
        current = by_driver.get(route.driver_id)
        in_progress = route.status.value == "in_progress"
        if current is None or (in_progress and current.status.value != "in_progress"):
            by_driver[route.driver_id] = route
    return by_driver


def _risk_for(route: Route | None) -> str:
    if route is None:
        return _DEFAULT_RISK
    return _RISK_BY_ROUTE_CODE.get(route.code, _DEFAULT_RISK)
