"""Route reads."""

from datetime import date

from app.db.fixtures import SAMPLE_ROUTES
from app.db.fixtures.ids import OPERATING_DATE
from app.db.postgres import postgres
from app.repositories import routes as routes_repo
from app.schemas import Route, RouteStatus, RouteStop


async def list_routes(
    status: RouteStatus | None = None,
    route_date: date | None = None,
) -> list[Route]:
    if postgres.available:
        return await routes_repo.list_routes(status=status, route_date=route_date)
    routes = SAMPLE_ROUTES
    if status is not None:
        routes = [r for r in routes if r.status == status]
    if route_date is not None:
        routes = [r for r in routes if r.date == route_date]
    return routes


async def list_routes_today() -> list[Route]:
    # The demo dataset simulates a fixed operating day, so "today" means the most
    # recent route_date on file rather than the wall clock.
    if postgres.available:
        latest = await routes_repo.latest_route_date()
        return [] if latest is None else await routes_repo.list_routes(route_date=latest)
    return await list_routes(route_date=OPERATING_DATE)


async def get_route(route_id: str) -> Route | None:
    if postgres.available:
        return await routes_repo.get_route(route_id)
    return next((r for r in SAMPLE_ROUTES if r.id == route_id), None)


async def list_route_stops(route_id: str) -> list[RouteStop] | None:
    route = await get_route(route_id)
    return None if route is None else route.stops
