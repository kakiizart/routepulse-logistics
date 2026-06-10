"""Live-tracking schemas.

`DriverLocation` mirrors `DriverLocation` in packages/shared/src/types.ts.
The ingest/fleet/event models are API-only shapes consumed by the dispatcher
web app (camelCase on the wire like everything else).
"""

from datetime import datetime

from pydantic import Field

from app.schemas.base import ApiModel
from app.schemas.common import LatLng


class DriverLocation(ApiModel):
    driver_id: str
    route_id: str | None = None
    location: LatLng
    heading_deg: int
    speed_mph: float
    battery_pct: int | None = None
    recorded_at: datetime


class LocationUpdateRequest(ApiModel):
    """POST /drivers/{id}/location body — one GPS ping from a driver device."""

    route_id: str | None = None
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    speed: float = Field(default=0, ge=0, description="Miles per hour.")
    heading: int = Field(default=0, ge=0, le=359, description="Degrees clockwise from north.")
    battery_pct: int | None = Field(default=None, ge=0, le=100)
    recorded_at: datetime | None = None  # defaults to the server clock (Eastern)


class FleetDriverStatus(ApiModel):
    """One row of GET /tracking/fleet — latest position + route progress."""

    driver_id: str
    driver_name: str
    truck_number: str | None = None
    route_id: str | None = None
    route_code: str | None = None
    lat: float
    lng: float
    speed: float
    heading: int
    status: str  # driver status: available | on_route | on_break | off_duty
    last_updated: datetime
    completed_stops: int = 0
    total_stops: int = 0
    risk_level: str = "on_time"  # on_time | at_risk | delayed


class DriverLocationEvent(ApiModel):
    """WebSocket fanout payload for one GPS ping."""

    event: str = "driver_location_updated"
    driver_id: str
    driver_name: str
    route_id: str | None = None
    route_code: str | None = None
    truck_number: str | None = None
    lat: float
    lng: float
    speed: float
    heading: int
    risk_level: str = "on_time"
    recorded_at: datetime
