"""Route endpoints."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import Principal, get_principal
from app.schemas import DriverRouteToday, Route, RouteStatus, RouteStop
from app.schemas.enums import UserRole
from app.services import driver_routes as driver_route_service
from app.services import routes as route_service

router = APIRouter(prefix="/routes", tags=["routes"])


@router.get("", response_model=list[Route])
async def list_routes(
    principal: Annotated[Principal, Depends(get_principal)],
    status: RouteStatus | None = None,
    route_date: date | None = None,
) -> list[Route]:
    routes = await route_service.list_routes(
        principal.org_id, status=status, route_date=route_date
    )
    if principal.role == UserRole.DRIVER:
        routes = [r for r in routes if r.driver_id == principal.driver_id]
    return routes


@router.get("/today", response_model=list[Route])
async def list_routes_today(
    principal: Annotated[Principal, Depends(get_principal)],
) -> list[Route]:
    routes = await route_service.list_routes_today(principal.org_id)
    if principal.role == UserRole.DRIVER:
        routes = [r for r in routes if r.driver_id == principal.driver_id]
    return routes


@router.get("/driver/{driver_id}/today", response_model=DriverRouteToday)
async def get_driver_route_today(
    driver_id: str,
    principal: Annotated[Principal, Depends(get_principal)],
) -> DriverRouteToday:
    """The mobile driver app's day in one call: route, enriched stops, progress."""
    if principal.role == UserRole.DRIVER and driver_id != principal.driver_id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            detail="Drivers can only view their own route.",
        )
    view = await driver_route_service.get_driver_route_today(driver_id, principal.org_id)
    if view is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            detail=f"No route today for driver {driver_id}.",
        )
    return view


@router.get("/{route_id}", response_model=Route)
async def get_route(
    route_id: str,
    principal: Annotated[Principal, Depends(get_principal)],
) -> Route:
    route = await route_service.get_route(route_id, principal.org_id)
    if route is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Route {route_id} not found.")
    if principal.role == UserRole.DRIVER and route.driver_id != principal.driver_id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, detail="Drivers can only view their own routes."
        )
    return route


@router.get("/{route_id}/stops", response_model=list[RouteStop])
async def list_route_stops(
    route_id: str,
    principal: Annotated[Principal, Depends(get_principal)],
) -> list[RouteStop]:
    route = await route_service.get_route(route_id, principal.org_id)
    if route is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Route {route_id} not found.")
    if principal.role == UserRole.DRIVER and route.driver_id != principal.driver_id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, detail="Drivers can only view their own routes."
        )
    return route.stops
