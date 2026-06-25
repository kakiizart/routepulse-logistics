"""Driver schema — mirrors `Driver` in packages/shared/src/types.ts."""

from datetime import date

from app.schemas.base import ApiModel
from app.schemas.enums import DriverStatus


class Driver(ApiModel):
    id: str
    full_name: str
    email: str
    phone: str
    status: DriverStatus
    vehicle_id: str | None = None
    hired_on: date
    on_time_rate_pct: float
    avg_stops_per_hour: float


class CreateDriverRequest(ApiModel):
    name: str
    email: str
    phone: str | None = None
