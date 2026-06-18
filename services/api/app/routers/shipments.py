"""Shipment endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status

from app.core.auth import Principal, require_dispatcher_or_admin
from app.schemas import Customer, DeliveryPriority, Shipment, ShipmentStatus
from app.schemas.imports import ShipmentImportResult
from app.services import shipment_import as import_service
from app.services import shipments as shipment_service
from app.services.shipment_import import ManifestError

router = APIRouter(prefix="/shipments", tags=["shipments"])

_MAX_MANIFEST_BYTES = 5 * 1024 * 1024  # 5 MB is plenty for a day's manifest


@router.post("/import", response_model=ShipmentImportResult)
async def import_shipments(
    file: UploadFile,
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
    persist: bool = False,
) -> ShipmentImportResult:
    """Validate an uploaded CSV delivery manifest; persist clean rows with ?persist=true."""
    content = await file.read()
    if len(content) > _MAX_MANIFEST_BYTES:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Manifest exceeds the 5 MB upload limit.",
        )
    try:
        return await import_service.import_manifest(
            content, persist=persist, org_id=principal.org_id
        )
    except ManifestError as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("", response_model=list[Shipment])
async def list_shipments(
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
    status: ShipmentStatus | None = None,
    priority: DeliveryPriority | None = None,
) -> list[Shipment]:
    return await shipment_service.list_shipments(principal.org_id, status=status, priority=priority)


@router.get("/{shipment_id}", response_model=Shipment)
async def get_shipment(
    shipment_id: str,
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> Shipment:
    shipment = await shipment_service.get_shipment(shipment_id, principal.org_id)
    if shipment is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail=f"Shipment {shipment_id} not found."
        )
    return shipment


@router.get("/{shipment_id}/customer", response_model=Customer)
async def get_shipment_customer(
    shipment_id: str,
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> Customer:
    shipment = await shipment_service.get_shipment(shipment_id, principal.org_id)
    if shipment is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail=f"Shipment {shipment_id} not found."
        )
    customer = await shipment_service.get_customer(shipment.customer_id, principal.org_id)
    if customer is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail=f"Customer {shipment.customer_id} not found."
        )
    return customer
