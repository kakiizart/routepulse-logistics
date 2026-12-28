"""Headline KPI snapshot — mirror packages/shared/src/sample-data/kpis.ts.

deliveriesToday is the 22 fixture shipments; milesSaved, fuelCostSavedUsd and
lateRiskReductionPct are the optimizer's output for them (see
tests/test_optimization.py::test_fixture_numbers_match_a_fresh_solver_run).
"""

from app.db.fixtures.ids import at
from app.schemas import KpiSnapshot

SAMPLE_KPI_SNAPSHOT = KpiSnapshot(
    generated_at=at("07:00"),
    values={
        "deliveriesToday": 22,
        "onTimeDeliveryPct": 92.6,
        "milesSaved": 52.7,
        "fuelCostSavedUsd": 84.32,
        "lateRiskReductionPct": 35,
        "driverEfficiencyPct": 89.3,
        "routeEfficiencyPct": 81.7,
        "avgStopsPerHour": 4.1,
    },
    ranges={
        "onTimeDeliveryPct": "91–94%",
    },
)
