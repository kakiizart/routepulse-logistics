"""Vehicle endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import Principal, get_principal
from app.schemas import Vehicle, VehicleStatus
from app.schemas.enums import UserRole
from app.services import drivers as driver_service
from app.services import vehicles as vehicle_service

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


@router.get("", response_model=list[Vehicle])
async def list_vehicles(
    principal: Annotated[Principal, Depends(get_principal)],
    status: VehicleStatus | None = None,
) -> list[Vehicle]:
    vehicles = await vehicle_service.list_vehicles(principal.org_id, status=status)
    if principal.role == UserRole.DRIVER:
        driver = (
            await driver_service.get_driver(principal.driver_id, principal.org_id)
            if principal.driver_id
            else None
        )
        assigned_id = driver.vehicle_id if driver else None
        vehicles = [v for v in vehicles if v.id == assigned_id]
    return vehicles


@router.get("/{vehicle_id}", response_model=Vehicle)
async def get_vehicle(
    vehicle_id: str,
    principal: Annotated[Principal, Depends(get_principal)],
) -> Vehicle:
    if principal.role == UserRole.DRIVER:
        driver = (
            await driver_service.get_driver(principal.driver_id, principal.org_id)
            if principal.driver_id
            else None
        )
        if driver is None or driver.vehicle_id != vehicle_id:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN, detail="Drivers can only view their assigned vehicle."
            )
    vehicle = await vehicle_service.get_vehicle(vehicle_id, principal.org_id)
    if vehicle is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Vehicle {vehicle_id} not found.")
    return vehicle
