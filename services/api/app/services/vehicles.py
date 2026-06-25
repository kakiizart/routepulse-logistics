"""Vehicle reads."""

from app.db.fixtures import SAMPLE_VEHICLES
from app.db.postgres import postgres
from app.repositories import vehicles as vehicles_repo
from app.schemas import Vehicle, VehicleStatus


async def list_vehicles(
    org_id: str | None = None, status: VehicleStatus | None = None
) -> list[Vehicle]:
    if postgres.available:
        return await vehicles_repo.list_vehicles(org_id, status=status)
    vehicles = SAMPLE_VEHICLES
    if status is not None:
        vehicles = [v for v in vehicles if v.status == status]
    return vehicles


async def get_vehicle(vehicle_id: str, org_id: str | None = None) -> Vehicle | None:
    if postgres.available:
        return await vehicles_repo.get_vehicle(vehicle_id, org_id)
    return next((v for v in SAMPLE_VEHICLES if v.id == vehicle_id), None)
