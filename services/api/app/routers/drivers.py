"""Driver endpoints."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import Driver, DriverStatus
from app.services import drivers as driver_service

router = APIRouter(prefix="/drivers", tags=["drivers"])


@router.get("", response_model=list[Driver])
async def list_drivers(status: DriverStatus | None = None) -> list[Driver]:
    return await driver_service.list_drivers(status=status)


@router.get("/{driver_id}", response_model=Driver)
async def get_driver(driver_id: str) -> Driver:
    driver = await driver_service.get_driver(driver_id)
    if driver is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Driver {driver_id} not found.")
    return driver
