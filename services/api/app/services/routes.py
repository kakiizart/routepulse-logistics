"""Route reads."""

from datetime import date

from app.db.fixtures import SAMPLE_ROUTES, SEED_OPERATING_DATE
from app.schemas import Route, RouteStatus, RouteStop


def list_routes(
    status: RouteStatus | None = None,
    route_date: date | None = None,
) -> list[Route]:
    routes = SAMPLE_ROUTES
    if status is not None:
        routes = [r for r in routes if r.status == status]
    if route_date is not None:
        routes = [r for r in routes if r.date == route_date]
    return routes


def list_routes_today() -> list[Route]:
    # Fixtures simulate a fixed operating day; with a live DB this becomes date.today().
    return list_routes(route_date=date.fromisoformat(SEED_OPERATING_DATE))


def get_route(route_id: str) -> Route | None:
    return next((r for r in SAMPLE_ROUTES if r.id == route_id), None)


def list_route_stops(route_id: str) -> list[RouteStop] | None:
    route = get_route(route_id)
    return None if route is None else route.stops
