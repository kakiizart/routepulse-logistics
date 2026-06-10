"""Optimization-job schemas — mirror packages/shared/src/types.ts.

`OptimizationJob`/`OptimizationJobResult` match the database rows and the shared
TS types. The `OptimizationRun*` models are the OR-Tools run payload: the POST
/optimization/jobs response and the JSON stored in `optimization_jobs.result_json`.
"""

from datetime import datetime

from pydantic import Field

from app.schemas.base import ApiModel
from app.schemas.enums import OptimizationJobStatus


class OptimizationJobResult(ApiModel):
    route_ids: list[str]
    baseline_distance_mi: float
    optimized_distance_mi: float
    total_miles_saved: float
    fuel_cost_saved_usd: float
    runtime_ms: int


# ---------------------------------------------------------------------------
# OR-Tools run request / response
# ---------------------------------------------------------------------------


class OptimizationRunRequest(ApiModel):
    """POST /optimization/jobs body. Every field has a demo-sensible default."""

    objective: str = "minimize_distance"  # minimize_distance | minimize_duration | balance_workload
    respect_time_windows: bool = True
    balance_workload: bool = True
    avoid_overloaded_vehicles: bool = True
    prioritize_high_priority: bool = True
    # Blended operating cost per mile (matches FUEL_COST_USD_PER_MILE in shared).
    fuel_cost_per_mile: float = Field(default=1.6, gt=0)
    max_route_duration_hours: float = Field(default=8.0, gt=0, le=14)
    # Optional explicit selection; defaults to all plannable shipments / active fleet.
    shipment_ids: list[str] | None = None
    vehicle_ids: list[str] | None = None


class OptimizedStop(ApiModel):
    stop_order: int
    shipment_id: str
    customer_name: str
    address: str
    eta: datetime
    delivery_window: str
    priority: str
    risk_level: str  # on_time | tight | at_risk
    distance_from_previous_mi: float


class OptimizedRoute(ApiModel):
    route_code: str
    driver_id: str
    driver_name: str
    vehicle_id: str
    truck_number: str
    stops: int
    total_miles: float
    efficiency_score: int
    duration_minutes: int
    start_time: datetime
    end_time: datetime
    stop_sequence: list[OptimizedStop]


class SolverStatus(ApiModel):
    distance_matrix: str = "generated"
    time_window_constraints: str = "applied"
    capacity_constraints: str = "applied"
    optimization_status: str = "completed"
    demo_calibration: str = "off"  # "applied" when seeded-demo targets are used


class OptimizationRunResult(ApiModel):
    """Solver run summary — POST response body and `result_json` content."""

    job_id: str
    # Run outcome: "completed" | "failed" (the locked UI vocabulary). Distinct
    # from OptimizationJob.status, whose lifecycle vocabulary ("queued" |
    # "running" | "succeeded" | "failed") mirrors the optimization_jobs CHECK
    # constraint and packages/shared types. Intentional: a run *completes*; the
    # job record that tracked it *succeeded*.
    status: str
    solver: str = "Google OR-Tools"
    planning_date: str = ""
    baseline_miles: float = 0.0
    optimized_miles: float = 0.0
    miles_saved: float = 0.0
    fuel_saved: float = 0.0
    time_saved_minutes: int = 0
    late_risk_reduced_percent: int = 0
    unassigned_shipment_ids: list[str] = Field(default_factory=list)
    routes: list[OptimizedRoute] = Field(default_factory=list)
    solver_status: SolverStatus = Field(default_factory=SolverStatus)
    error_message: str | None = None


class SaveOptimizationResult(ApiModel):
    """POST /optimization/jobs/{id}/save response."""

    job_id: str
    saved: bool
    persisted_to_database: bool
    routes_created: int
    shipments_assigned: int
    route_codes: list[str]
    message: str


class OptimizationJob(ApiModel):
    id: str
    status: OptimizationJobStatus
    solver: str = "google-or-tools"
    requested_by: str
    requested_at: datetime
    started_at: datetime | None = None
    completed_at: datetime | None = None
    shipment_ids: list[str]
    vehicle_ids: list[str]
    result: OptimizationJobResult | None = None
    result_json: OptimizationRunResult | None = None
    error_message: str | None = None
