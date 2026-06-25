"""Driver reads and writes."""

import uuid
from datetime import date

from app.db.fixtures import SAMPLE_DRIVERS
from app.db.postgres import postgres
from app.repositories import drivers as drivers_repo
from app.schemas import Driver, DriverStatus
from app.schemas.driver import CreateDriverRequest


async def list_drivers(
    org_id: str | None = None, status: DriverStatus | None = None
) -> list[Driver]:
    if postgres.available:
        return await drivers_repo.list_drivers(org_id, status=status)
    drivers = SAMPLE_DRIVERS
    if status is not None:
        drivers = [d for d in drivers if d.status == status]
    return drivers


async def get_driver(driver_id: str, org_id: str | None = None) -> Driver | None:
    if postgres.available:
        return await drivers_repo.get_driver(driver_id, org_id)
    return next((d for d in SAMPLE_DRIVERS if d.id == driver_id), None)


async def create_driver(body: CreateDriverRequest, org_id: str | None) -> Driver:
    if postgres.available:
        return await drivers_repo.create_driver(body, org_id)
    return Driver(
        id=str(uuid.uuid4()),
        full_name=body.name,
        email=body.email,
        phone=body.phone or "",
        status=DriverStatus.AVAILABLE,
        vehicle_id=None,
        hired_on=date.today(),
        on_time_rate_pct=0.0,
        avg_stops_per_hour=0.0,
    )
