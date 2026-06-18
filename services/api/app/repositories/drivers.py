"""Driver reads from Postgres."""

import asyncpg

from app.db.postgres import postgres
from app.repositories.base import org_uuid, parse_uuid
from app.schemas import Driver, DriverStatus

_SELECT = """
select id, full_name, email, phone, status, vehicle_id, hired_on,
       on_time_rate_pct, avg_stops_per_hour
from drivers
"""


def _to_driver(row: asyncpg.Record) -> Driver:
    return Driver(
        id=str(row["id"]),
        full_name=row["full_name"],
        email=row["email"],
        phone=row["phone"],
        status=DriverStatus(row["status"]),
        vehicle_id=str(row["vehicle_id"]) if row["vehicle_id"] is not None else None,
        hired_on=row["hired_on"],
        on_time_rate_pct=float(row["on_time_rate_pct"]),
        avg_stops_per_hour=float(row["avg_stops_per_hour"]),
    )


async def list_drivers(org_id: str | None, status: DriverStatus | None = None) -> list[Driver]:
    org = org_uuid(org_id)
    params: list = [org]
    where = "where ($1::uuid is null or organization_id = $1::uuid)"
    if status is not None:
        params.append(status.value)
        where += f" and status = ${len(params)}"
    rows = await postgres.fetch(_SELECT + where + " order by id", *params)
    return [_to_driver(row) for row in rows]


async def get_driver(driver_id: str, org_id: str | None) -> Driver | None:
    key = parse_uuid(driver_id)
    if key is None:
        return None
    org = org_uuid(org_id)
    rows = await postgres.fetch(
        _SELECT + "where id = $1 and ($2::uuid is null or organization_id = $2::uuid)",
        key,
        org,
    )
    return _to_driver(rows[0]) if rows else None
