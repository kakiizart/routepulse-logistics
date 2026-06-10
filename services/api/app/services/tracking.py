"""Live tracking: GPS ingest, latest-location reads, fleet status, WS events.

Data paths, in degradation order:
- Redis available → latest pings live in `routepulse:drivers:{id}:latest_location`
  and events fan out over pub/sub.
- Postgres available → every ping is appended to `driver_locations` (cold store)
  and the latest row per driver backfills the cache on reads.
- Neither → an in-process store over the bundled fixtures, so the demo (and the
  test suite) stays live without Docker; WS events broadcast in-process.
"""

from datetime import datetime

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
from app.websocket import publish_tracking_event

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


class DriverNotFoundError(Exception):
    pass


class RouteNotFoundError(Exception):
    pass


# ---------------------------------------------------------------------------
# Reads
# ---------------------------------------------------------------------------


async def get_driver_location(driver_id: str) -> DriverLocation | None:
    """Latest ping for one driver: Redis → local store → Postgres → fixtures."""
    if redis_client.available:
        cached = await tracking_repo.cached_latest(driver_id)
        if cached is not None:
            return cached
    if driver_id in _LOCAL_LATEST:
        return _LOCAL_LATEST[driver_id]
    if postgres.available:
        return await tracking_repo.latest_for_driver(driver_id)
    return next((p for p in SAMPLE_DRIVER_LOCATIONS if p.driver_id == driver_id), None)


async def _latest_locations() -> dict[str, DriverLocation]:
    """Latest ping per driver from the best available source."""
    latest: dict[str, DriverLocation] = {}
    if postgres.available:
        latest.update(await tracking_repo.latest_locations())
    else:
        latest.update({p.driver_id: p for p in SAMPLE_DRIVER_LOCATIONS})
    latest.update(_LOCAL_LATEST)  # in-process pings beat cold reads
    if redis_client.available:
        for driver_id in list(latest):
            cached = await tracking_repo.cached_latest(driver_id)
            if cached is not None:
                latest[driver_id] = cached
    return latest


async def fleet_status() -> list[FleetDriverStatus]:
    """Latest position + route progress per driver with a known location."""
    drivers, vehicles, routes = await _fleet_context()
    vehicles_by_id = {v.id: v for v in vehicles}
    routes_by_driver = _routes_by_driver(routes)
    latest = await _latest_locations()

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


async def post_location(driver_id: str, update: LocationUpdateRequest) -> DriverLocation:
    """Validate, store (Redis + Postgres), and fan out one GPS ping."""
    driver = await drivers_service.get_driver(driver_id)
    if driver is None:
        raise DriverNotFoundError(f"Driver {driver_id} not found.")

    route: Route | None = None
    if update.route_id is not None:
        route = await routes_service.get_route(update.route_id)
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
    if redis_client.available:
        await tracking_repo.cache_latest(ping)
    if postgres.available:
        await tracking_repo.insert_location(ping)

    event = await build_location_event(driver, ping, route)
    await publish_tracking_event(event.model_dump(mode="json", by_alias=True))
    return ping


async def build_location_event(
    driver: Driver, ping: DriverLocation, route: Route | None
) -> DriverLocationEvent:
    """The `driver_location_updated` payload dispatcher sockets receive."""
    if route is None:
        _, _, routes = await _fleet_context()
        route = _routes_by_driver(routes).get(driver.id)
    vehicle: Vehicle | None = None
    if driver.vehicle_id is not None:
        vehicle = await vehicles_service.get_vehicle(driver.vehicle_id)
    return DriverLocationEvent(
        driver_id=driver.id,
        driver_name=driver.full_name,
        route_id=ping.route_id or (route.id if route else None),
        route_code=route.code if route else None,
        truck_number=vehicle.label if vehicle else None,
        lat=ping.location.latitude,
        lng=ping.location.longitude,
        speed=ping.speed_mph,
        heading=ping.heading_deg,
        risk_level=_risk_for(route),
        recorded_at=ping.recorded_at,
    )


# ---------------------------------------------------------------------------
# Fleet context helpers
# ---------------------------------------------------------------------------


async def _fleet_context() -> tuple[list[Driver], list[Vehicle], list[Route]]:
    drivers = await drivers_service.list_drivers()
    vehicles = await vehicles_service.list_vehicles()
    routes = await routes_service.list_routes_today()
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
