"""Stop action endpoints (mobile driver app).

`{stop_id}` is the stop's shipment id — see app/schemas/driver_route.py.
"""

from fastapi import APIRouter, HTTPException, status

from app.schemas import DelayReportRequest, ProofOfDeliveryRequest, StopActionResult
from app.services import driver_routes as driver_route_service

router = APIRouter(prefix="/stops", tags=["stops"])


def _not_found(exc: driver_route_service.StopNotFoundError) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, detail=str(exc))


@router.patch("/{stop_id}/arrived", response_model=StopActionResult)
async def stop_arrived(stop_id: str) -> StopActionResult:
    try:
        return await driver_route_service.mark_arrived(stop_id)
    except driver_route_service.StopNotFoundError as exc:
        raise _not_found(exc) from exc


@router.patch("/{stop_id}/delivered", response_model=StopActionResult)
async def stop_delivered(stop_id: str) -> StopActionResult:
    try:
        return await driver_route_service.mark_delivered(stop_id)
    except driver_route_service.StopNotFoundError as exc:
        raise _not_found(exc) from exc


@router.patch("/{stop_id}/failed", response_model=StopActionResult)
async def stop_failed(stop_id: str) -> StopActionResult:
    try:
        return await driver_route_service.mark_failed(stop_id)
    except driver_route_service.StopNotFoundError as exc:
        raise _not_found(exc) from exc


@router.patch("/{stop_id}/delay", response_model=StopActionResult)
async def stop_delay(stop_id: str, report: DelayReportRequest) -> StopActionResult:
    try:
        return await driver_route_service.report_delay(stop_id, report)
    except driver_route_service.StopNotFoundError as exc:
        raise _not_found(exc) from exc


@router.post("/{stop_id}/proof-of-delivery", response_model=StopActionResult)
async def stop_proof_of_delivery(
    stop_id: str, proof: ProofOfDeliveryRequest
) -> StopActionResult:
    try:
        return await driver_route_service.submit_proof_of_delivery(stop_id, proof)
    except driver_route_service.StopNotFoundError as exc:
        raise _not_found(exc) from exc
