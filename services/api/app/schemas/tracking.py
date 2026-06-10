"""Live-tracking schemas — mirror `DriverLocation` in packages/shared/src/types.ts."""

from datetime import datetime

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
