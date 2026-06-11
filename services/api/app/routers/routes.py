"""Route endpoints."""

from datetime import date

from fastapi import APIRouter, HTTPException, status

from app.schemas import DriverRouteToday, Route, RouteStatus, RouteStop
from app.services import driver_routes as driver_route_service
from app.services import routes as route_service

router = APIRouter(prefix="/routes", tags=["routes"])


@router.get("", response_model=list[Route])
async def list_routes(
    status: RouteStatus | None = None,
    route_date: date | None = None,
) -> list[Route]:
    return await route_service.list_routes(status=status, route_date=route_date)


@router.get("/today", response_model=list[Route])
async def list_routes_today() -> list[Route]:
    return await route_service.list_routes_today()


@router.get("/driver/{driver_id}/today", response_model=DriverRouteToday)
async def get_driver_route_today(driver_id: str) -> DriverRouteToday:
    """The mobile driver app's day in one call: route, enriched stops, progress."""
    view = await driver_route_service.get_driver_route_today(driver_id)
    if view is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            detail=f"No route today for driver {driver_id}.",
        )
    return view


@router.get("/{route_id}", response_model=Route)
async def get_route(route_id: str) -> Route:
    route = await route_service.get_route(route_id)
    if route is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Route {route_id} not found.")
    return route


@router.get("/{route_id}/stops", response_model=list[RouteStop])
async def list_route_stops(route_id: str) -> list[RouteStop]:
    stops = await route_service.list_route_stops(route_id)
    if stops is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Route {route_id} not found.")
    return stops
