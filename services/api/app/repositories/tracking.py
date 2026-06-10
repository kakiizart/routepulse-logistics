"""Driver-location persistence: Postgres cold store + Redis latest-ping cache."""

import asyncpg

from app.db.postgres import postgres
from app.db.redis import redis_client
from app.repositories.base import eastern, parse_uuid
from app.schemas import DriverLocation, LatLng

# Latest ping per driver, refreshed on every ingest. Expires after 6 hours so a
# driver who went offline yesterday does not linger on the live map.
LATEST_LOCATION_KEY = "routepulse:drivers:{driver_id}:latest_location"
LATEST_LOCATION_TTL_SECONDS = 6 * 60 * 60

_SELECT_LATEST = """
select distinct on (driver_id)
       driver_id, route_id, latitude, longitude, heading_deg, speed_mph,
       battery_pct, recorded_at
from driver_locations
order by driver_id, recorded_at desc
"""


def _to_location(row: asyncpg.Record) -> DriverLocation:
    return DriverLocation(
        driver_id=str(row["driver_id"]),
        route_id=str(row["route_id"]) if row["route_id"] is not None else None,
        location=LatLng(latitude=float(row["latitude"]), longitude=float(row["longitude"])),
        heading_deg=row["heading_deg"],
        speed_mph=float(row["speed_mph"]),
        battery_pct=row["battery_pct"],
        recorded_at=eastern(row["recorded_at"]),
    )


# ---------------------------------------------------------------------------
# Postgres cold store
# ---------------------------------------------------------------------------


async def latest_locations() -> dict[str, DriverLocation]:
    rows = await postgres.fetch(_SELECT_LATEST)
    return {str(row["driver_id"]): _to_location(row) for row in rows}


async def latest_for_driver(driver_id: str) -> DriverLocation | None:
    key = parse_uuid(driver_id)
    if key is None:
        return None
    rows = await postgres.fetch(
        """
        select driver_id, route_id, latitude, longitude, heading_deg, speed_mph,
               battery_pct, recorded_at
        from driver_locations
        where driver_id = $1
        order by recorded_at desc
        limit 1
        """,
        key,
    )
    return _to_location(rows[0]) if rows else None


async def insert_location(ping: DriverLocation) -> None:
    """Append a ping to the cold store (DB mode only; ids must be UUIDs)."""
    driver_key = parse_uuid(ping.driver_id)
    if driver_key is None:
        return
    route_key = parse_uuid(ping.route_id) if ping.route_id is not None else None
    await postgres.execute(
        """
        insert into driver_locations
          (driver_id, route_id, latitude, longitude, heading_deg, speed_mph,
           battery_pct, recorded_at)
        values ($1, $2, $3, $4, $5, $6, $7, $8)
        """,
        driver_key,
        route_key,
        ping.location.latitude,
        ping.location.longitude,
        ping.heading_deg,
        ping.speed_mph,
        ping.battery_pct,
        ping.recorded_at,
    )


# ---------------------------------------------------------------------------
# Redis latest-location cache
# ---------------------------------------------------------------------------


async def cache_latest(ping: DriverLocation) -> None:
    await redis_client.client.set(
        LATEST_LOCATION_KEY.format(driver_id=ping.driver_id),
        ping.model_dump_json(by_alias=True),
        ex=LATEST_LOCATION_TTL_SECONDS,
    )


async def cached_latest(driver_id: str) -> DriverLocation | None:
    raw = await redis_client.client.get(LATEST_LOCATION_KEY.format(driver_id=driver_id))
    return DriverLocation.model_validate_json(raw) if raw else None
