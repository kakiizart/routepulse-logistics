"""Vehicle reads."""

from app.db.fixtures import SAMPLE_VEHICLES
from app.schemas import Vehicle, VehicleStatus


def list_vehicles(status: VehicleStatus | None = None) -> list[Vehicle]:
    vehicles = SAMPLE_VEHICLES
    if status is not None:
        vehicles = [v for v in vehicles if v.status == status]
    return vehicles


def get_vehicle(vehicle_id: str) -> Vehicle | None:
    return next((v for v in SAMPLE_VEHICLES if v.id == vehicle_id), None)
