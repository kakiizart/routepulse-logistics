"""Vehicle reads from Postgres."""

from typing import Any

import asyncpg

from app.db.postgres import postgres
from app.repositories.base import org_uuid, parse_uuid
from app.schemas import Vehicle, VehicleStatus, VehicleType

_SELECT = """
select id, label, type, make, model, year, capacity_parcels, capacity_weight_lb,
       fuel_economy_mpg, status
from vehicles
"""


def _to_vehicle(row: asyncpg.Record) -> Vehicle:
    return Vehicle(
        id=str(row["id"]),
        label=row["label"],
        type=VehicleType(row["type"]),
        make=row["make"],
        model=row["model"],
        year=row["year"],
        capacity_parcels=row["capacity_parcels"],
        capacity_weight_lb=row["capacity_weight_lb"],
        fuel_economy_mpg=float(row["fuel_economy_mpg"]),
        status=VehicleStatus(row["status"]),
    )


async def list_vehicles(org_id: str | None, status: VehicleStatus | None = None) -> list[Vehicle]:
    org = org_uuid(org_id)
    params: list[Any] = [org]
    where = "where ($1::uuid is null or organization_id = $1::uuid)"
    if status is not None:
        params.append(status.value)
        where += f" and status = ${len(params)}"
    rows = await postgres.fetch(_SELECT + where + " order by id", *params)
    return [_to_vehicle(row) for row in rows]


async def get_vehicle(vehicle_id: str, org_id: str | None) -> Vehicle | None:
    key = parse_uuid(vehicle_id)
    if key is None:
        return None
    org = org_uuid(org_id)
    rows = await postgres.fetch(
        _SELECT + "where id = $1 and ($2::uuid is null or organization_id = $2::uuid)",
        key,
        org,
    )
    return _to_vehicle(rows[0]) if rows else None
