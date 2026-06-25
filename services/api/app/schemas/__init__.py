"""Pydantic schemas — the API's wire format.

Field names are snake_case in Python and serialize to camelCase JSON so responses
match `packages/shared/src/types.ts` 1:1.
"""

from app.schemas.analytics import (
    AnalyticsOverview,
    FleetSummary,
    KpiSnapshot,
    RouteSummary,
    ShipmentSummary,
    TimeSeriesResponse,
)
from app.schemas.auth import AuthSession, LoginRequest, User
from app.schemas.common import Address, LatLng
from app.schemas.customer import Customer
from app.schemas.driver import Driver
from app.schemas.driver_route import (
    DelayReportRequest,
    DriverRouteToday,
    DriverStopDetail,
    ProofOfDeliveryRequest,
    StopActionResult,
)
from app.schemas.enums import (
    DeliveryPriority,
    DeliveryRiskLevel,
    DriverStatus,
    OptimizationJobStatus,
    RouteStatus,
    ShipmentStatus,
    UserRole,
    VehicleStatus,
    VehicleType,
)
from app.schemas.optimization import (
    OptimizationJob,
    OptimizationJobResult,
    OptimizationRunRequest,
    OptimizationRunResult,
    OptimizedRoute,
    OptimizedStop,
    SaveOptimizationResult,
    SolverStatus,
)
from app.schemas.route import Route, RouteStop
from app.schemas.shipment import Shipment
from app.schemas.tracking import (
    DriverLocation,
    DriverLocationEvent,
    FleetDriverStatus,
    LocationUpdateRequest,
)
from app.schemas.vehicle import Vehicle

__all__ = [
    "Address",
    "AnalyticsOverview",
    "AuthSession",
    "Customer",
    "DelayReportRequest",
    "DeliveryPriority",
    "DeliveryRiskLevel",
    "Driver",
    "DriverLocation",
    "DriverLocationEvent",
    "DriverRouteToday",
    "DriverStatus",
    "DriverStopDetail",
    "FleetDriverStatus",
    "FleetSummary",
    "KpiSnapshot",
    "LatLng",
    "LocationUpdateRequest",
    "LoginRequest",
    "OptimizationJob",
    "OptimizationJobResult",
    "OptimizationJobStatus",
    "OptimizationRunRequest",
    "OptimizationRunResult",
    "OptimizedRoute",
    "OptimizedStop",
    "ProofOfDeliveryRequest",
    "SaveOptimizationResult",
    "SolverStatus",
    "StopActionResult",
    "Route",
    "RouteStatus",
    "RouteStop",
    "RouteSummary",
    "TimeSeriesResponse",
    "Shipment",
    "ShipmentStatus",
    "ShipmentSummary",
    "User",
    "UserRole",
    "Vehicle",
    "VehicleStatus",
    "VehicleType",
]
