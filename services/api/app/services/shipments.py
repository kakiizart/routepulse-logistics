"""Shipment reads."""

from app.db.fixtures import SAMPLE_CUSTOMERS, SAMPLE_SHIPMENTS
from app.db.postgres import postgres
from app.repositories import shipments as shipments_repo
from app.schemas import Customer, DeliveryPriority, Shipment, ShipmentStatus


async def list_shipments(
    org_id: str | None = None,
    status: ShipmentStatus | None = None,
    priority: DeliveryPriority | None = None,
) -> list[Shipment]:
    if postgres.available:
        return await shipments_repo.list_shipments(org_id, status=status, priority=priority)
    shipments = SAMPLE_SHIPMENTS
    if status is not None:
        shipments = [s for s in shipments if s.status == status]
    if priority is not None:
        shipments = [s for s in shipments if s.priority == priority]
    return shipments


async def get_shipment(shipment_id: str, org_id: str | None = None) -> Shipment | None:
    if postgres.available:
        return await shipments_repo.get_shipment(shipment_id, org_id)
    return next((s for s in SAMPLE_SHIPMENTS if s.id == shipment_id), None)


async def get_customer(customer_id: str, org_id: str | None = None) -> Customer | None:
    if postgres.available:
        return await shipments_repo.get_customer(customer_id, org_id)
    return next((c for c in SAMPLE_CUSTOMERS if c.id == customer_id), None)
