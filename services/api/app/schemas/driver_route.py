"""Driver-day schemas — the composite view + stop actions for the mobile driver app.

API-only shapes (camelCase on the wire, like everything else). The `{stop_id}`
path parameter on the stop-action endpoints is the stop's **shipment id**:
route stops are keyed by (route, shipment) and the wire-format `RouteStop`
exposes `shipmentId`, not the database row uuid.
"""

from datetime import date, datetime

from pydantic import Field

from app.schemas.base import ApiModel
from app.schemas.common import LatLng
from app.schemas.enums import DeliveryPriority, RouteStatus

# Driver-facing stop lifecycle (subset of the route_stops delivery_status CHECK).
STOP_STATUSES = ("pending", "arrived", "delivered", "failed")


class DriverStopDetail(ApiModel):
    """One stop on the driver's route, enriched with shipment + customer data."""

    shipment_id: str
    sequence: int
    status: str  # pending | arrived | delivered | failed
    eta_iso: datetime
    arrived_at_iso: datetime | None = None
    completed_at_iso: datetime | None = None
    distance_from_previous_mi: float
    at_risk: bool = False
    risk_reason: str | None = None
    customer_name: str
    address: str
    location: LatLng
    contact_name: str | None = None
    contact_phone: str
    window_start_iso: datetime
    window_end_iso: datetime
    priority: DeliveryPriority
    parcels: int
    weight_lb: float
    special_instructions: str | None = None
    delivery_notes: str | None = None


class DriverRouteToday(ApiModel):
    """GET /routes/driver/{driver_id}/today — the driver app's whole day in one call."""

    driver_id: str
    driver_name: str
    truck_number: str | None = None
    route_id: str
    route_code: str
    route_status: RouteStatus
    date: date
    total_distance_mi: float
    remaining_distance_mi: float
    estimated_duration_minutes: int
    start_time_iso: datetime
    end_time_iso: datetime
    stops_total: int
    stops_completed: int
    next_stop_sequence: int | None = None
    stops: list[DriverStopDetail]


class StopActionResult(ApiModel):
    """Updated stop state after a driver action."""

    shipment_id: str
    route_id: str
    sequence: int
    status: str
    arrived_at_iso: datetime | None = None
    completed_at_iso: datetime | None = None
    at_risk: bool = False
    risk_reason: str | None = None


class DelayReportRequest(ApiModel):
    """PATCH /stops/{stop_id}/delay body."""

    reason: str | None = None
    delay_minutes: int = Field(default=0, ge=0, le=480)


class ProofOfDeliveryRequest(ApiModel):
    """POST /stops/{stop_id}/proof-of-delivery body.

    MVP: photo/signature are placeholder values (no real upload yet); checklist
    items and notes are stored as proof_of_delivery_assets when Postgres is up.
    """

    photo_url: str | None = None
    signature_name: str | None = None
    checklist: list[str] = Field(default_factory=list)
    notes: str | None = None
