"""Live-tracking reads. Hot path moves to Redis once the WebSocket layer lands."""

from app.db.fixtures import SAMPLE_DRIVER_LOCATIONS
from app.schemas import DriverLocation


def list_fleet_locations() -> list[DriverLocation]:
    """Latest known ping per active driver."""
    return SAMPLE_DRIVER_LOCATIONS


def get_driver_location(driver_id: str) -> DriverLocation | None:
    return next((p for p in SAMPLE_DRIVER_LOCATIONS if p.driver_id == driver_id), None)
