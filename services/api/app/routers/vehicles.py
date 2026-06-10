"""Vehicle endpoints."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import Vehicle, VehicleStatus
from app.services import vehicles as vehicle_service

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


@router.get("", response_model=list[Vehicle])
async def list_vehicles(status: VehicleStatus | None = None) -> list[Vehicle]:
    return await vehicle_service.list_vehicles(status=status)


@router.get("/{vehicle_id}", response_model=Vehicle)
async def get_vehicle(vehicle_id: str) -> Vehicle:
    vehicle = await vehicle_service.get_vehicle(vehicle_id)
    if vehicle is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Vehicle {vehicle_id} not found.")
    return vehicle
