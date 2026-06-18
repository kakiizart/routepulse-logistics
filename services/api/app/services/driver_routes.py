"""Driver-day view + stop actions (mobile driver app).

Data paths, in degradation order:
- Postgres available → stop actions update `route_stops` / `shipments` and POD
  rows land in `proof_of_delivery_assets`.
- Fixtures only → actions are kept in an in-process overlay keyed by
  (route id, shipment id), so the demo stays interactive without Docker. The
  bundled fixtures themselves are never mutated (other endpoints and the test
  suite read them).
"""

from dataclasses import dataclass, field
from datetime import datetime

from app.db.postgres import postgres
from app.repositories import stops as stops_repo
from app.repositories.base import EASTERN
from app.schemas import (
    Customer,
    DelayReportRequest,
    DriverRouteToday,
    DriverStopDetail,
    ProofOfDeliveryRequest,
    Route,
    RouteStop,
    Shipment,
    StopActionResult,
)
from app.services import drivers as drivers_service
from app.services import routes as routes_service
from app.services import shipments as shipments_service
from app.services import vehicles as vehicles_service

_DELIVERED_STATUSES = ("delivered", "failed")


class StopNotFoundError(Exception):
    pass


@dataclass
class _StopOverlay:
    """Fixture-mode driver actions for one stop (in-process, demo only)."""

    status: str | None = None
    arrived_at: datetime | None = None
    completed_at: datetime | None = None
    at_risk: bool = False
    risk_reason: str | None = None
    proof: list[ProofOfDeliveryRequest] = field(default_factory=list)


_LOCAL_OVERLAYS: dict[tuple[str, str], _StopOverlay] = {}


def reset_local_state() -> None:
    """Test hook: drop fixture-mode driver actions."""
    _LOCAL_OVERLAYS.clear()


def _overlay(route_id: str, shipment_id: str) -> _StopOverlay:
    return _LOCAL_OVERLAYS.setdefault((route_id, shipment_id), _StopOverlay())


# ---------------------------------------------------------------------------
# Driver-day view
# ---------------------------------------------------------------------------


def _route_for_driver(routes: list[Route], driver_id: str) -> Route | None:
    """Today's route for a driver; an in-progress route wins over others."""
    candidates = [r for r in routes if r.driver_id == driver_id]
    in_progress = [r for r in candidates if r.status.value == "in_progress"]
    chosen = in_progress or candidates
    return chosen[0] if chosen else None


def _base_status(stop: RouteStop) -> str:
    if stop.completed_at_iso is not None:
        return "delivered"
    if stop.arrived_at_iso is not None:
        return "arrived"
    return "pending"


def _short_address(customer: Customer) -> str:
    a = customer.address
    return f"{a.line1}, {a.city}, {a.state} {a.postal_code}"


def _stop_detail(
    stop: RouteStop,
    shipment: Shipment,
    customer: Customer,
    flags: tuple[str, bool, str | None] | None,
    overlay: _StopOverlay | None,
) -> DriverStopDetail:
    status = _base_status(stop)
    arrived_at, completed_at = stop.arrived_at_iso, stop.completed_at_iso
    at_risk, risk_reason = False, None
    if flags is not None:  # Postgres flags
        db_status, at_risk, risk_reason = flags
        if db_status in ("arrived", "delivered", "failed"):
            status = db_status
    if overlay is not None:  # fixture-mode actions
        status = overlay.status or status
        arrived_at = overlay.arrived_at or arrived_at
        completed_at = overlay.completed_at or completed_at
        at_risk = at_risk or overlay.at_risk
        risk_reason = overlay.risk_reason or risk_reason
    return DriverStopDetail(
        shipment_id=stop.shipment_id,
        sequence=stop.sequence,
        status=status,
        eta_iso=stop.eta_iso,
        arrived_at_iso=arrived_at,
        completed_at_iso=completed_at,
        distance_from_previous_mi=stop.distance_from_previous_mi,
        at_risk=at_risk,
        risk_reason=risk_reason,
        customer_name=customer.name,
        address=_short_address(customer),
        location=customer.location,
        contact_name=customer.contact_name,
        contact_phone=customer.contact_phone,
        window_start_iso=shipment.window_start,
        window_end_iso=shipment.window_end,
        priority=shipment.priority,
        parcels=shipment.parcels,
        weight_lb=shipment.weight_lb,
        special_instructions=customer.delivery_instructions,
        delivery_notes=shipment.delivery_notes,
    )


async def get_driver_route_today(
    driver_id: str, org_id: str | None = None
) -> DriverRouteToday | None:
    driver = await drivers_service.get_driver(driver_id, org_id)
    if driver is None:
        return None
    route = _route_for_driver(await routes_service.list_routes_today(org_id), driver_id)
    if route is None:
        return None
    vehicle = (
        await vehicles_service.get_vehicle(driver.vehicle_id, org_id) if driver.vehicle_id else None
    )

    db_flags = await stops_repo.stop_flags(route.id) if postgres.available else {}
    details: list[DriverStopDetail] = []
    for stop in sorted(route.stops, key=lambda s: s.sequence):
        shipment = await shipments_service.get_shipment(stop.shipment_id, org_id)
        if shipment is None:
            continue
        customer = await shipments_service.get_customer(shipment.customer_id, org_id)
        if customer is None:
            continue
        details.append(
            _stop_detail(
                stop,
                shipment,
                customer,
                db_flags.get(stop.shipment_id),
                _LOCAL_OVERLAYS.get((route.id, stop.shipment_id)),
            )
        )

    completed = [d for d in details if d.status in _DELIVERED_STATUSES]
    remaining_mi = sum(
        d.distance_from_previous_mi for d in details if d.status not in _DELIVERED_STATUSES
    )
    next_stop = next((d for d in details if d.status not in _DELIVERED_STATUSES), None)
    return DriverRouteToday(
        driver_id=driver.id,
        driver_name=driver.full_name,
        truck_number=vehicle.label if vehicle else None,
        route_id=route.id,
        route_code=route.code,
        route_status=route.status,
        date=route.date,
        total_distance_mi=route.total_distance_mi,
        remaining_distance_mi=round(remaining_mi, 1),
        estimated_duration_minutes=route.estimated_duration_minutes,
        start_time_iso=route.start_time_iso,
        end_time_iso=route.end_time_iso,
        stops_total=len(details),
        stops_completed=len(completed),
        next_stop_sequence=next_stop.sequence if next_stop else None,
        stops=details,
    )


# ---------------------------------------------------------------------------
# Stop actions
# ---------------------------------------------------------------------------


async def _find_fixture_stop(
    shipment_id: str, org_id: str | None = None
) -> tuple[Route, RouteStop] | None:
    for route in await routes_service.list_routes_today(org_id):
        for stop in route.stops:
            if stop.shipment_id == shipment_id:
                return route, stop
    return None


def _overlay_result(route: Route, stop: RouteStop, overlay: _StopOverlay) -> StopActionResult:
    return StopActionResult(
        shipment_id=stop.shipment_id,
        route_id=route.id,
        sequence=stop.sequence,
        status=overlay.status or _base_status(stop),
        arrived_at_iso=overlay.arrived_at or stop.arrived_at_iso,
        completed_at_iso=overlay.completed_at or stop.completed_at_iso,
        at_risk=overlay.at_risk,
        risk_reason=overlay.risk_reason,
    )


async def _fixture_action(
    shipment_id: str, org_id: str | None = None
) -> tuple[Route, RouteStop, _StopOverlay]:
    found = await _find_fixture_stop(shipment_id, org_id)
    if found is None:
        raise StopNotFoundError(f"Stop {shipment_id} not found on today's routes.")
    route, stop = found
    return route, stop, _overlay(route.id, stop.shipment_id)


def _now() -> datetime:
    return datetime.now(tz=EASTERN)


async def mark_arrived(shipment_id: str, org_id: str | None = None) -> StopActionResult:
    if postgres.available:
        result = await stops_repo.mark_arrived(shipment_id, org_id)
        if result is None:
            raise StopNotFoundError(f"Stop {shipment_id} not found.")
        return result
    route, stop, overlay = await _fixture_action(shipment_id, org_id)
    overlay.status = "arrived"
    overlay.arrived_at = _now()
    return _overlay_result(route, stop, overlay)


async def mark_delivered(shipment_id: str, org_id: str | None = None) -> StopActionResult:
    if postgres.available:
        result = await stops_repo.mark_delivered(shipment_id, org_id)
        if result is None:
            raise StopNotFoundError(f"Stop {shipment_id} not found.")
        return result
    route, stop, overlay = await _fixture_action(shipment_id, org_id)
    overlay.status = "delivered"
    overlay.arrived_at = overlay.arrived_at or _now()
    overlay.completed_at = _now()
    return _overlay_result(route, stop, overlay)


async def mark_failed(shipment_id: str, org_id: str | None = None) -> StopActionResult:
    if postgres.available:
        result = await stops_repo.mark_failed(shipment_id, org_id)
        if result is None:
            raise StopNotFoundError(f"Stop {shipment_id} not found.")
        return result
    route, stop, overlay = await _fixture_action(shipment_id, org_id)
    overlay.status = "failed"
    overlay.completed_at = _now()
    return _overlay_result(route, stop, overlay)


async def report_delay(
    shipment_id: str, report: DelayReportRequest, org_id: str | None = None
) -> StopActionResult:
    reason = report.reason or "Driver reported a delay."
    if report.delay_minutes:
        reason = f"{reason} (~{report.delay_minutes} min)"
    if postgres.available:
        result = await stops_repo.report_delay(shipment_id, reason, org_id)
        if result is None:
            raise StopNotFoundError(f"Stop {shipment_id} not found.")
        return result
    route, stop, overlay = await _fixture_action(shipment_id, org_id)
    overlay.at_risk = True
    overlay.risk_reason = reason
    return _overlay_result(route, stop, overlay)


async def submit_proof_of_delivery(
    shipment_id: str, proof: ProofOfDeliveryRequest, org_id: str | None = None
) -> StopActionResult:
    if postgres.available:
        result = await stops_repo.save_proof_of_delivery(shipment_id, proof, org_id)
        if result is None:
            raise StopNotFoundError(f"Stop {shipment_id} not found.")
        return result
    route, stop, overlay = await _fixture_action(shipment_id, org_id)
    overlay.proof.append(proof)
    overlay.status = "delivered"
    overlay.arrived_at = overlay.arrived_at or _now()
    overlay.completed_at = _now()
    return _overlay_result(route, stop, overlay)
