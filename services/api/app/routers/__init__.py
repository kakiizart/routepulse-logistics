"""HTTP routers. `api_router` aggregates everything served under /api/v1."""

from fastapi import APIRouter

from app.routers import (
    analytics,
    auth,
    drivers,
    optimization,
    org,
    routes,
    shipments,
    stops,
    tracking,
    vehicles,
    ws,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(org.router)
api_router.include_router(drivers.router)
api_router.include_router(vehicles.router)
api_router.include_router(shipments.router)
api_router.include_router(routes.router)
api_router.include_router(stops.router)
api_router.include_router(optimization.router)
api_router.include_router(analytics.router)
api_router.include_router(tracking.router)
api_router.include_router(ws.router)
