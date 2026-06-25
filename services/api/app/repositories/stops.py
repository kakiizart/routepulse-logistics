"""Route-stop writes (driver actions) + stop-flag reads from Postgres.

Stops are addressed by shipment id (unique per route); when a shipment appears
on routes from several days, the most recent route wins.
"""

import json
import uuid
from typing import Any

import asyncpg

from app.db.postgres import postgres
from app.repositories.base import eastern_or_none, org_uuid, parse_uuid
from app.schemas import ProofOfDeliveryRequest, StopActionResult

_FIND_STOP = """
select rs.id, rs.route_id, rs.shipment_id, rs.sequence, rs.delivery_status,
       rs.arrived_at, rs.completed_at, rs.at_risk, rs.risk_reason, r.driver_id
from route_stops rs
join routes r on r.id = rs.route_id
where rs.shipment_id = $1
  and ($2::uuid is null or r.organization_id = $2::uuid)
order by r.route_date desc
limit 1
"""

_RETURNING = """
returning id, route_id, shipment_id, sequence, delivery_status,
          arrived_at, completed_at, at_risk, risk_reason
"""


def _to_result(row: asyncpg.Record) -> StopActionResult:
    return StopActionResult(
        shipment_id=str(row["shipment_id"]),
        route_id=str(row["route_id"]),
        sequence=row["sequence"],
        status=row["delivery_status"],
        arrived_at_iso=eastern_or_none(row["arrived_at"]),
        completed_at_iso=eastern_or_none(row["completed_at"]),
        at_risk=row["at_risk"],
        risk_reason=row["risk_reason"],
    )


async def _find_stop(shipment_id: str, org_id: str | None) -> asyncpg.Record | None:
    key = parse_uuid(shipment_id)
    if key is None:
        return None
    rows = await postgres.fetch(_FIND_STOP, key, org_uuid(org_id))
    return rows[0] if rows else None


async def _update(stop_id: uuid.UUID, set_clause: str, *args: Any) -> StopActionResult:
    rows = await postgres.fetch(
        f"update route_stops set {set_clause} where id = $1 {_RETURNING}",
        stop_id,
        *args,
    )
    return _to_result(rows[0])


async def _set_shipment_status(shipment_id: uuid.UUID, status: str) -> None:
    await postgres.execute("update shipments set status = $2 where id = $1", shipment_id, status)


async def mark_arrived(shipment_id: str, org_id: str | None) -> StopActionResult | None:
    row = await _find_stop(shipment_id, org_id)
    if row is None:
        return None
    return await _update(row["id"], "delivery_status = 'arrived', arrived_at = now()")


async def mark_delivered(shipment_id: str, org_id: str | None) -> StopActionResult | None:
    row = await _find_stop(shipment_id, org_id)
    if row is None:
        return None
    result = await _update(
        row["id"],
        "delivery_status = 'delivered', completed_at = now(), "
        "arrived_at = coalesce(arrived_at, now())",
    )
    await _set_shipment_status(row["shipment_id"], "delivered")
    return result


async def mark_failed(shipment_id: str, org_id: str | None) -> StopActionResult | None:
    row = await _find_stop(shipment_id, org_id)
    if row is None:
        return None
    result = await _update(row["id"], "delivery_status = 'failed', completed_at = now()")
    await _set_shipment_status(row["shipment_id"], "failed")
    return result


async def report_delay(
    shipment_id: str, reason: str, org_id: str | None
) -> StopActionResult | None:
    row = await _find_stop(shipment_id, org_id)
    if row is None:
        return None
    return await _update(row["id"], "at_risk = true, risk_reason = $2", reason)


async def save_proof_of_delivery(
    shipment_id: str, proof: ProofOfDeliveryRequest, org_id: str | None
) -> StopActionResult | None:
    """Store POD assets for the stop, then mark it delivered."""
    row = await _find_stop(shipment_id, org_id)
    if row is None:
        return None
    stop_id, driver_id = row["id"], row["driver_id"]
    assets: list[tuple[str, str | None, str | None, str | None]] = []
    if proof.photo_url:
        assets.append(("photo", proof.photo_url, None, None))
    if proof.signature_name:
        assets.append(("signature", f"signature:{proof.signature_name}", None, None))
    if proof.checklist:
        assets.append(("checklist", None, json.dumps({"items": proof.checklist}), None))
    if proof.notes:
        assets.append(("note", None, None, proof.notes))
    for asset_type, storage_path, payload, notes in assets:
        await postgres.execute(
            """
            insert into proof_of_delivery_assets
              (route_stop_id, asset_type, storage_path, payload, notes, captured_by)
            values ($1, $2, $3, $4::jsonb, $5, $6)
            """,
            stop_id,
            asset_type,
            storage_path,
            payload,
            notes,
            driver_id,
        )
    return await mark_delivered(shipment_id, org_id)


async def stop_flags(route_id: str) -> dict[str, tuple[str, bool, str | None]]:
    """delivery_status / at_risk / risk_reason per shipment id for one route.

    The wire-format `RouteStop` does not carry these columns; the driver view does.
    """
    key = parse_uuid(route_id)
    if key is None:
        return {}
    rows = await postgres.fetch(
        "select shipment_id, delivery_status, at_risk, risk_reason"
        " from route_stops where route_id = $1",
        key,
    )
    return {
        str(r["shipment_id"]): (r["delivery_status"], r["at_risk"], r["risk_reason"])
        for r in rows
    }
