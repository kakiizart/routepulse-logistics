"""Route + route-stop reads from Postgres."""

import uuid
from collections import defaultdict
from datetime import date

import asyncpg

from app.db.postgres import postgres
from app.repositories.base import eastern, eastern_or_none, org_uuid, parse_uuid
from app.schemas import Route, RouteStatus, RouteStop

_SELECT_ROUTES = """
select id, code, route_date, driver_id, vehicle_id, status, total_distance_mi,
       estimated_duration_minutes, start_time, end_time
from routes
"""

_SELECT_STOPS = """
select route_id, shipment_id, sequence, eta, arrived_at, completed_at,
       distance_from_previous_mi
from route_stops
where route_id = any($1)
order by route_id, sequence
"""


def _to_stop(row: asyncpg.Record) -> RouteStop:
    return RouteStop(
        shipment_id=str(row["shipment_id"]),
        sequence=row["sequence"],
        eta_iso=eastern(row["eta"]),
        arrived_at_iso=eastern_or_none(row["arrived_at"]),
        completed_at_iso=eastern_or_none(row["completed_at"]),
        distance_from_previous_mi=float(row["distance_from_previous_mi"]),
    )


def _to_route(row: asyncpg.Record, stops: list[RouteStop]) -> Route:
    return Route(
        id=str(row["id"]),
        code=row["code"],
        date=row["route_date"],
        driver_id=str(row["driver_id"]),
        vehicle_id=str(row["vehicle_id"]),
        status=RouteStatus(row["status"]),
        stops=stops,
        total_distance_mi=float(row["total_distance_mi"]),
        estimated_duration_minutes=row["estimated_duration_minutes"],
        start_time_iso=eastern(row["start_time"]),
        end_time_iso=eastern(row["end_time"]),
    )


async def _stops_by_route(route_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[RouteStop]]:
    grouped: dict[uuid.UUID, list[RouteStop]] = defaultdict(list)
    for row in await postgres.fetch(_SELECT_STOPS, route_ids):
        grouped[row["route_id"]].append(_to_stop(row))
    return grouped


async def list_routes(
    org_id: str | None,
    status: RouteStatus | None = None,
    route_date: date | None = None,
) -> list[Route]:
    org = org_uuid(org_id)
    params: list[object] = [org]
    clauses = ["($1::uuid is null or organization_id = $1::uuid)"]
    if status is not None:
        params.append(status.value)
        clauses.append(f"status = ${len(params)}")
    if route_date is not None:
        params.append(route_date)
        clauses.append(f"route_date = ${len(params)}")
    where = "where " + " and ".join(clauses) + " "
    rows = await postgres.fetch(_SELECT_ROUTES + where + "order by code", *params)
    stops = await _stops_by_route([row["id"] for row in rows])
    return [_to_route(row, stops.get(row["id"], [])) for row in rows]


async def get_route(route_id: str, org_id: str | None) -> Route | None:
    key = parse_uuid(route_id)
    if key is None:
        return None
    org = org_uuid(org_id)
    rows = await postgres.fetch(
        _SELECT_ROUTES + "where id = $1 and ($2::uuid is null or organization_id = $2::uuid)",
        key,
        org,
    )
    if not rows:
        return None
    stops = await _stops_by_route([key])
    return _to_route(rows[0], stops.get(key, []))


async def latest_route_date(org_id: str | None) -> date | None:
    org = org_uuid(org_id)
    value: date | None = await postgres.fetchval(
        "select max(route_date) from routes"
        " where ($1::uuid is null or organization_id = $1::uuid)",
        org,
    )
    return value
