"""Live-tracking REST endpoints (the WebSocket stream is a later task)."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import DriverLocation
from app.services import tracking as tracking_service

router = APIRouter(prefix="/tracking", tags=["tracking"])


@router.get("/fleet", response_model=list[DriverLocation])
def list_fleet_locations() -> list[DriverLocation]:
    return tracking_service.list_fleet_locations()


@router.get("/drivers/{driver_id}", response_model=DriverLocation)
def get_driver_location(driver_id: str) -> DriverLocation:
    ping = tracking_service.get_driver_location(driver_id)
    if ping is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail=f"No location recorded for driver {driver_id}."
        )
    return ping
