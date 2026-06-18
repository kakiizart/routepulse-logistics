"""Live-tracking REST endpoints (the WebSocket stream lives in routers/ws.py)."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import Principal, get_principal, require_dispatcher_or_admin
from app.schemas import DriverLocation, FleetDriverStatus
from app.schemas.enums import UserRole
from app.services import tracking as tracking_service

router = APIRouter(prefix="/tracking", tags=["tracking"])


@router.get("/fleet", response_model=list[FleetDriverStatus])
async def fleet_status(
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> list[FleetDriverStatus]:
    """Latest known position + route progress per driver with a recorded ping."""
    return await tracking_service.fleet_status(principal.org_id)


@router.get("/drivers/{driver_id}", response_model=DriverLocation)
async def get_driver_location(
    driver_id: str,
    principal: Annotated[Principal, Depends(get_principal)],
) -> DriverLocation:
    if principal.role == UserRole.DRIVER and driver_id != principal.driver_id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            detail="Drivers can only view their own location.",
        )
    ping = await tracking_service.get_driver_location(driver_id, principal.org_id)
    if ping is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail=f"No location recorded for driver {driver_id}."
        )
    return ping
