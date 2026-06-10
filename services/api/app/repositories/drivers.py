"""Driver reads from Postgres."""

import asyncpg

from app.db.postgres import postgres
from app.repositories.base import parse_uuid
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


async def list_drivers(status: DriverStatus | None = None) -> list[Driver]:
    if status is None:
        rows = await postgres.fetch(_SELECT + "order by id")
    else:
        rows = await postgres.fetch(_SELECT + "where status = $1 order by id", status.value)
    return [_to_driver(row) for row in rows]


async def get_driver(driver_id: str) -> Driver | None:
    key = parse_uuid(driver_id)
    if key is None:
        return None
    rows = await postgres.fetch(_SELECT + "where id = $1", key)
    return _to_driver(rows[0]) if rows else None
