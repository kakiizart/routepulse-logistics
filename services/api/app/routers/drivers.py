"""Driver endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import Principal, get_principal, require_dispatcher_or_admin, require_driver
from app.db.fixtures import SAMPLE_DRIVERS
from app.db.postgres import postgres
from app.repositories.drivers import DuplicateDriverEmailError
from app.schemas import Driver, DriverLocation, DriverStatus, LocationUpdateRequest
from app.schemas.driver import CreateDriverRequest
from app.schemas.enums import UserRole
from app.services import drivers as driver_service
from app.services import tracking as tracking_service

router = APIRouter(prefix="/drivers", tags=["drivers"])


@router.post("", response_model=Driver, status_code=status.HTTP_201_CREATED)
async def create_driver(
    body: CreateDriverRequest,
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> Driver:
    if not postgres.available:
        if any(d.email == body.email for d in SAMPLE_DRIVERS):
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                detail=f"A driver with email {body.email!r} already exists.",
            )
        return await driver_service.create_driver(body, principal.org_id)
    try:
        return await driver_service.create_driver(body, principal.org_id)
    except DuplicateDriverEmailError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@router.get("", response_model=list[Driver])
async def list_drivers(
    principal: Annotated[Principal, Depends(get_principal)],
    status: DriverStatus | None = None,
) -> list[Driver]:
    if principal.role == UserRole.DRIVER:
        driver = (
            await driver_service.get_driver(principal.driver_id, principal.org_id)
            if principal.driver_id
            else None
        )
        return [driver] if driver is not None else []
    return await driver_service.list_drivers(principal.org_id, status=status)


@router.get("/{driver_id}", response_model=Driver)
async def get_driver(
    driver_id: str,
    principal: Annotated[Principal, Depends(get_principal)],
) -> Driver:
    if principal.role == UserRole.DRIVER and driver_id != principal.driver_id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, detail="Drivers can only view their own profile."
        )
    driver = await driver_service.get_driver(driver_id, principal.org_id)
    if driver is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Driver {driver_id} not found.")
    return driver


@router.post("/{driver_id}/location", response_model=DriverLocation)
async def post_driver_location(
    driver_id: str,
    update: LocationUpdateRequest,
    principal: Annotated[Principal, Depends(require_driver)],
) -> DriverLocation:
    """Ingest one GPS ping: cache latest, persist, and fan out to dispatchers."""
    if driver_id != principal.driver_id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, detail="Drivers can only post their own location."
        )
    try:
        return await tracking_service.post_location(driver_id, update, principal.org_id)
    except tracking_service.DriverNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except tracking_service.RouteNotFoundError as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
