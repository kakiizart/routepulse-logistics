"""The morning OR-Tools run — mirror the optimization_jobs block of seed.sql.

238.4 → 195.6 mi = 42.8 mi saved ≈ 18% less distance, $68.40 fuel saved.
"""

from app.db.fixtures.ids import ROUTE_IDS, VEHICLE_IDS, ts
from app.schemas import OptimizationJob, OptimizationJobResult, OptimizationJobStatus

_SHIPMENT_IDS = [f"shp-2026-{n:04d}" for n in range(1, 23)]

SAMPLE_OPTIMIZATION_JOBS: list[OptimizationJob] = [
    OptimizationJob(
        id="opt-2026-0608-morning",
        status=OptimizationJobStatus.SUCCEEDED,
        requested_by="usr-alex-rivera",
        requested_at=ts("2026-06-08T06:50:00-04:00"),
        started_at=ts("2026-06-08T06:50:05-04:00"),
        completed_at=ts("2026-06-08T06:50:07-04:00"),
        shipment_ids=_SHIPMENT_IDS,
        vehicle_ids=list(VEHICLE_IDS.values()),
        result=OptimizationJobResult(
            route_ids=list(ROUTE_IDS.values()),
            baseline_distance_mi=238.4,
            optimized_distance_mi=195.6,
            total_miles_saved=42.8,
            fuel_cost_saved_usd=68.40,
            runtime_ms=2340,
        ),
    ),
]
