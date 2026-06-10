"""Route + RouteStop schemas — mirror packages/shared/src/types.ts."""

from datetime import date, datetime

from app.schemas.base import ApiModel
from app.schemas.enums import RouteStatus


class RouteStop(ApiModel):
    shipment_id: str
    sequence: int
    eta_iso: datetime
    arrived_at_iso: datetime | None = None
    completed_at_iso: datetime | None = None
    distance_from_previous_mi: float


class Route(ApiModel):
    id: str
    code: str
    date: date
    driver_id: str
    vehicle_id: str
    status: RouteStatus
    stops: list[RouteStop]
    total_distance_mi: float
    estimated_duration_minutes: int
    start_time_iso: datetime
    end_time_iso: datetime
