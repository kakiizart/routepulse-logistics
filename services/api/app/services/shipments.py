"""Shipment reads."""

from app.db.fixtures import SAMPLE_CUSTOMERS, SAMPLE_SHIPMENTS
from app.schemas import Customer, DeliveryPriority, Shipment, ShipmentStatus


def list_shipments(
    status: ShipmentStatus | None = None,
    priority: DeliveryPriority | None = None,
) -> list[Shipment]:
    shipments = SAMPLE_SHIPMENTS
    if status is not None:
        shipments = [s for s in shipments if s.status == status]
    if priority is not None:
        shipments = [s for s in shipments if s.priority == priority]
    return shipments


def get_shipment(shipment_id: str) -> Shipment | None:
    return next((s for s in SAMPLE_SHIPMENTS if s.id == shipment_id), None)


def get_customer(customer_id: str) -> Customer | None:
    return next((c for c in SAMPLE_CUSTOMERS if c.id == customer_id), None)
