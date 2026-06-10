"""Optimization-job schemas — mirror packages/shared/src/types.ts."""

from datetime import datetime

from app.schemas.base import ApiModel
from app.schemas.enums import OptimizationJobStatus


class OptimizationJobResult(ApiModel):
    route_ids: list[str]
    baseline_distance_mi: float
    optimized_distance_mi: float
    total_miles_saved: float
    fuel_cost_saved_usd: float
    runtime_ms: int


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
    error_message: str | None = None
