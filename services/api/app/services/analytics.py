"""Analytics reads — KPI snapshot plus an overview computed from the entity data."""

from collections import Counter

from app.db.fixtures import SAMPLE_KPI_SNAPSHOT
from app.db.fixtures.ids import OPERATING_DATE
from app.db.postgres import postgres
from app.repositories import analytics as analytics_repo
from app.schemas import (
    AnalyticsOverview,
    DeliveryRiskLevel,
    FleetSummary,
    KpiSnapshot,
    RouteSummary,
    ShipmentSummary,
    VehicleStatus,
)
from app.services import drivers as drivers_service
from app.services import routes as routes_service
from app.services import shipments as shipments_service
from app.services import vehicles as vehicles_service

_AT_RISK_LEVELS = {DeliveryRiskLevel.ELEVATED, DeliveryRiskLevel.HIGH}


async def get_kpi_snapshot(org_id: str | None = None) -> KpiSnapshot:
    if postgres.available:
        snapshot = await analytics_repo.get_daily_kpi_snapshot(org_id)
        if snapshot is not None:
            return snapshot
    return SAMPLE_KPI_SNAPSHOT


async def get_overview(org_id: str | None = None) -> AnalyticsOverview:
    drivers = await drivers_service.list_drivers(org_id)
    vehicles = await vehicles_service.list_vehicles(org_id)
    shipments = await shipments_service.list_shipments(org_id)
    routes = await routes_service.list_routes(org_id)
    kpis = await get_kpi_snapshot(org_id)

    stops = [stop for route in routes for stop in route.stops]
    return AnalyticsOverview(
        generated_at=kpis.generated_at,
        operating_date=max((r.date for r in routes), default=OPERATING_DATE),
        fleet=FleetSummary(
            drivers_total=len(drivers),
            drivers_by_status=dict(Counter(d.status.value for d in drivers)),
            vehicles_total=len(vehicles),
            vehicles_active=sum(1 for v in vehicles if v.status == VehicleStatus.ACTIVE),
        ),
        shipments=ShipmentSummary(
            total=len(shipments),
            by_status=dict(Counter(s.status.value for s in shipments)),
            by_priority=dict(Counter(s.priority.value for s in shipments)),
            at_risk=sum(1 for s in shipments if s.risk_level in _AT_RISK_LEVELS),
        ),
        routes=RouteSummary(
            total=len(routes),
            by_status=dict(Counter(r.status.value for r in routes)),
            total_distance_mi=round(sum(r.total_distance_mi for r in routes), 1),
            stops_total=len(stops),
            stops_completed=sum(1 for s in stops if s.completed_at_iso is not None),
        ),
        kpis=kpis,
    )
