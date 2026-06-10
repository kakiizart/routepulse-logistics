"""Live-tracking REST endpoints (the WebSocket stream lives in routers/ws.py)."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import DriverLocation, FleetDriverStatus
from app.services import tracking as tracking_service

router = APIRouter(prefix="/tracking", tags=["tracking"])


@router.get("/fleet", response_model=list[FleetDriverStatus])
async def fleet_status() -> list[FleetDriverStatus]:
    """Latest known position + route progress per driver with a recorded ping."""
    return await tracking_service.fleet_status()


@router.get("/drivers/{driver_id}", response_model=DriverLocation)
async def get_driver_location(driver_id: str) -> DriverLocation:
    ping = await tracking_service.get_driver_location(driver_id)
    if ping is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail=f"No location recorded for driver {driver_id}."
        )
    return ping
