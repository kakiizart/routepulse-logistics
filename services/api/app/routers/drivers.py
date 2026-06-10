"""Driver endpoints."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import Driver, DriverLocation, DriverStatus, LocationUpdateRequest
from app.services import drivers as driver_service
from app.services import tracking as tracking_service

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


@router.post("/{driver_id}/location", response_model=DriverLocation)
async def post_driver_location(driver_id: str, update: LocationUpdateRequest) -> DriverLocation:
    """Ingest one GPS ping: cache latest, persist, and fan out to dispatchers."""
    try:
        return await tracking_service.post_location(driver_id, update)
    except tracking_service.DriverNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except tracking_service.RouteNotFoundError as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
