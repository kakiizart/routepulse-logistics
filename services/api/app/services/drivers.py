"""Driver reads."""

from app.db.fixtures import SAMPLE_DRIVERS
from app.db.postgres import postgres
from app.repositories import drivers as drivers_repo
from app.schemas import Driver, DriverStatus


async def list_drivers(org_id: str | None = None, status: DriverStatus | None = None) -> list[Driver]:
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
