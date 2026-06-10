"""Headline KPI snapshot — mirror packages/shared/src/sample-data/kpis.ts."""

from app.db.fixtures.ids import at
from app.schemas import KpiSnapshot

SAMPLE_KPI_SNAPSHOT = KpiSnapshot(
    generated_at=at("07:00"),
    values={
        "deliveriesToday": 124,
        "onTimeDeliveryPct": 92.6,
        "milesSaved": 42.8,
        "fuelCostSavedUsd": 68.4,
        "lateRiskReductionPct": 22,
        "driverEfficiencyPct": 89.3,
        "routeEfficiencyPct": 81.7,
        "avgStopsPerHour": 4.1,
    },
    ranges={
        "onTimeDeliveryPct": "91–94%",
    },
)
