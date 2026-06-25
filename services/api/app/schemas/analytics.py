"""Analytics schemas — KPI snapshot mirrors `KpiSnapshot` in packages/shared/src/kpis.ts."""

from datetime import date, datetime
from typing import Literal

from app.schemas.base import ApiModel

TimeSeriesMetric = Literal["on_time_rate", "miles_saved"]
TimeSeriesPeriod = Literal["week", "month"]

KpiKey = Literal[
    "deliveriesToday",
    "onTimeDeliveryPct",
    "milesSaved",
    "fuelCostSavedUsd",
    "lateRiskReductionPct",
    "driverEfficiencyPct",
    "routeEfficiencyPct",
    "avgStopsPerHour",
]


class KpiSnapshot(ApiModel):
    generated_at: datetime
    values: dict[KpiKey, float]
    ranges: dict[KpiKey, str] | None = None


class FleetSummary(ApiModel):
    drivers_total: int
    drivers_by_status: dict[str, int]
    vehicles_total: int
    vehicles_active: int


class ShipmentSummary(ApiModel):
    total: int
    by_status: dict[str, int]
    by_priority: dict[str, int]
    at_risk: int


class RouteSummary(ApiModel):
    total: int
    by_status: dict[str, int]
    total_distance_mi: float
    stops_total: int
    stops_completed: int


class AnalyticsOverview(ApiModel):
    generated_at: datetime
    operating_date: date
    fleet: FleetSummary
    shipments: ShipmentSummary
    routes: RouteSummary
    kpis: KpiSnapshot


class TimeSeriesResponse(ApiModel):
    metric: TimeSeriesMetric
    period: TimeSeriesPeriod
    labels: list[str]
    values: list[float]
    unit: str
