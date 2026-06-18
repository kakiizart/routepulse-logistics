"""Driver-location persistence: Postgres cold store + Redis latest-ping cache."""

from typing import Any

import asyncpg

from app.db.postgres import postgres
from app.db.redis import redis_client
from app.repositories.base import eastern, org_uuid, parse_uuid
from app.schemas import DriverLocation, LatLng

# Latest ping per driver, refreshed on every ingest. Expires after 6 hours so a
# driver who went offline yesterday does not linger on the live map.
LATEST_LOCATION_KEY = "routepulse:drivers:{driver_id}:latest_location"
LATEST_LOCATION_TTL_SECONDS = 6 * 60 * 60

_INSERT_LOCATION = """
insert into driver_locations
  (driver_id, route_id, organization_id, latitude, longitude, heading_deg,
   speed_mph, battery_pct, recorded_at)
select $1, $2, d.organization_id, $3, $4, $5, $6, $7, $8
from drivers d
where d.id = $1
"""

_SELECT_LATEST = """
select distinct on (driver_id)
       driver_id, route_id, latitude, longitude, heading_deg, speed_mph,
       battery_pct, recorded_at
from driver_locations
where ($1::uuid is null or organization_id = $1::uuid)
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


async def latest_locations(org_id: str | None) -> dict[str, DriverLocation]:
    rows = await postgres.fetch(_SELECT_LATEST, org_uuid(org_id))
    return {str(row["driver_id"]): _to_location(row) for row in rows}


async def latest_for_driver(driver_id: str, org_id: str | None) -> DriverLocation | None:
    key = parse_uuid(driver_id)
    if key is None:
        return None
    org = org_uuid(org_id)
    rows = await postgres.fetch(
        """
        select driver_id, route_id, latitude, longitude, heading_deg, speed_mph,
               battery_pct, recorded_at
        from driver_locations
        where driver_id = $1
          and ($2::uuid is null or organization_id = $2::uuid)
        order by recorded_at desc
        limit 1
        """,
        key,
        org,
    )
    return _to_location(rows[0]) if rows else None


def _insert_params(ping: DriverLocation) -> tuple[Any, ...] | None:
    """Bind one ping to INSERT params, or None if its id is not a UUID.

    Fixture-mode ids (slugs) never reach Postgres, so they map to None and are
    silently skipped by the cold store.
    """
    driver_key = parse_uuid(ping.driver_id)
    if driver_key is None:
        return None
    route_key = parse_uuid(ping.route_id) if ping.route_id is not None else None
    return (
        driver_key,
        route_key,
        ping.location.latitude,
        ping.location.longitude,
        ping.heading_deg,
        ping.speed_mph,
        ping.battery_pct,
        ping.recorded_at,
    )


async def insert_location(ping: DriverLocation) -> None:
    """Append a single ping to the cold store (DB mode only; ids must be UUIDs)."""
    params = _insert_params(ping)
    if params is None:
        return
    await postgres.execute(_INSERT_LOCATION, *params)


async def insert_locations_batch(pings: list[DriverLocation]) -> int:
    """Append many pings in one transaction; returns the number of rows written.

    The GPS history worker calls this with a drained queue batch so a burst of
    pings costs one commit instead of one per ping. Non-UUID (fixture) ids are
    skipped.
    """
    rows = [params for ping in pings if (params := _insert_params(ping)) is not None]
    if not rows:
        return 0
    await postgres.executemany(_INSERT_LOCATION, rows)
    return len(rows)


# ---------------------------------------------------------------------------
# Redis latest-location cache
# ---------------------------------------------------------------------------


async def cache_latest(ping: DriverLocation) -> None:
    await redis_client.client.set(
        LATEST_LOCATION_KEY.format(driver_id=ping.driver_id),
        ping.model_dump_json(by_alias=True),
        ex=LATEST_LOCATION_TTL_SECONDS,
    )


async def cache_and_publish(ping: DriverLocation, channel: str, event_json: str) -> None:
    """Update the latest-location cache and fan out the event in one round trip.

    Pipelining the SET and PUBLISH together halves the Redis round trips on the
    ingest hot path versus issuing them sequentially.
    """
    pipe = redis_client.client.pipeline(transaction=False)
    pipe.set(
        LATEST_LOCATION_KEY.format(driver_id=ping.driver_id),
        ping.model_dump_json(by_alias=True),
        ex=LATEST_LOCATION_TTL_SECONDS,
    )
    pipe.publish(channel, event_json)
    await pipe.execute()


async def cached_latest(driver_id: str) -> DriverLocation | None:
    raw = await redis_client.client.get(LATEST_LOCATION_KEY.format(driver_id=driver_id))
    return DriverLocation.model_validate_json(raw) if raw else None
