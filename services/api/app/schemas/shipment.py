"""Shipment schema — mirrors `Shipment` in packages/shared/src/types.ts."""

from datetime import datetime

from app.schemas.base import ApiModel
from app.schemas.enums import DeliveryPriority, DeliveryRiskLevel, ShipmentStatus


class Shipment(ApiModel):
    id: str
    tracking_number: str
    customer_id: str
    status: ShipmentStatus
    priority: DeliveryPriority
    risk_level: DeliveryRiskLevel
    parcels: int
    weight_lb: float
    service_time_minutes: int
    window_start: datetime
    window_end: datetime
    delivery_notes: str | None = None
