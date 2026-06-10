"""Shipment endpoints."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import Customer, DeliveryPriority, Shipment, ShipmentStatus
from app.services import shipments as shipment_service

router = APIRouter(prefix="/shipments", tags=["shipments"])


@router.get("", response_model=list[Shipment])
async def list_shipments(
    status: ShipmentStatus | None = None,
    priority: DeliveryPriority | None = None,
) -> list[Shipment]:
    return await shipment_service.list_shipments(status=status, priority=priority)


@router.get("/{shipment_id}", response_model=Shipment)
async def get_shipment(shipment_id: str) -> Shipment:
    shipment = await shipment_service.get_shipment(shipment_id)
    if shipment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Shipment {shipment_id} not found.")
    return shipment


@router.get("/{shipment_id}/customer", response_model=Customer)
async def get_shipment_customer(shipment_id: str) -> Customer:
    shipment = await shipment_service.get_shipment(shipment_id)
    if shipment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Shipment {shipment_id} not found.")
    customer = await shipment_service.get_customer(shipment.customer_id)
    if customer is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail=f"Customer {shipment.customer_id} not found."
        )
    return customer
