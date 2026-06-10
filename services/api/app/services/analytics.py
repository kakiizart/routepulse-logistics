"""Analytics reads — KPI snapshot plus an overview computed from the entity data."""

from collections import Counter
from datetime import date

from app.db.fixtures import (
    SAMPLE_DRIVERS,
    SAMPLE_KPI_SNAPSHOT,
    SAMPLE_ROUTES,
    SAMPLE_SHIPMENTS,
    SAMPLE_VEHICLES,
    SEED_OPERATING_DATE,
)
from app.schemas import (
    AnalyticsOverview,
    DeliveryRiskLevel,
    FleetSummary,
    KpiSnapshot,
    RouteSummary,
    ShipmentSummary,
    VehicleStatus,
)

_AT_RISK_LEVELS = {DeliveryRiskLevel.ELEVATED, DeliveryRiskLevel.HIGH}


def get_kpi_snapshot() -> KpiSnapshot:
    return SAMPLE_KPI_SNAPSHOT


def get_overview() -> AnalyticsOverview:
    stops = [stop for route in SAMPLE_ROUTES for stop in route.stops]
    return AnalyticsOverview(
        generated_at=SAMPLE_KPI_SNAPSHOT.generated_at,
        operating_date=date.fromisoformat(SEED_OPERATING_DATE),
        fleet=FleetSummary(
            drivers_total=len(SAMPLE_DRIVERS),
            drivers_by_status=dict(Counter(d.status.value for d in SAMPLE_DRIVERS)),
            vehicles_total=len(SAMPLE_VEHICLES),
            vehicles_active=sum(1 for v in SAMPLE_VEHICLES if v.status == VehicleStatus.ACTIVE),
        ),
        shipments=ShipmentSummary(
            total=len(SAMPLE_SHIPMENTS),
            by_status=dict(Counter(s.status.value for s in SAMPLE_SHIPMENTS)),
            by_priority=dict(Counter(s.priority.value for s in SAMPLE_SHIPMENTS)),
            at_risk=sum(1 for s in SAMPLE_SHIPMENTS if s.risk_level in _AT_RISK_LEVELS),
        ),
        routes=RouteSummary(
            total=len(SAMPLE_ROUTES),
            by_status=dict(Counter(r.status.value for r in SAMPLE_ROUTES)),
            total_distance_mi=round(sum(r.total_distance_mi for r in SAMPLE_ROUTES), 1),
            stops_total=len(stops),
            stops_completed=sum(1 for s in stops if s.completed_at_iso is not None),
        ),
        kpis=SAMPLE_KPI_SNAPSHOT,
    )
