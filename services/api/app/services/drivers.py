"""Driver reads."""

from app.db.fixtures import SAMPLE_DRIVERS
from app.schemas import Driver, DriverStatus


def list_drivers(status: DriverStatus | None = None) -> list[Driver]:
    drivers = SAMPLE_DRIVERS
    if status is not None:
        drivers = [d for d in drivers if d.status == status]
    return drivers


def get_driver(driver_id: str) -> Driver | None:
    return next((d for d in SAMPLE_DRIVERS if d.id == driver_id), None)
