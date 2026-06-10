"""Shipment + customer reads from Postgres."""

import asyncpg

from app.db.postgres import postgres
from app.repositories.base import eastern, parse_uuid
from app.schemas import (
    Address,
    Customer,
    DeliveryPriority,
    DeliveryRiskLevel,
    LatLng,
    Shipment,
    ShipmentStatus,
)

_SELECT = """
select id, tracking_number, customer_id, status, priority, risk_level, parcels,
       weight_lb, service_time_minutes, window_start, window_end, delivery_notes
from shipments
"""

_SELECT_CUSTOMER = """
select id, name, address_line1, address_line2, city, state, postal_code, country,
       latitude, longitude, contact_name, contact_phone, contact_email,
       delivery_instructions
from customers
"""


def _to_shipment(row: asyncpg.Record) -> Shipment:
    return Shipment(
        id=str(row["id"]),
        tracking_number=row["tracking_number"],
        customer_id=str(row["customer_id"]),
        status=ShipmentStatus(row["status"]),
        priority=DeliveryPriority(row["priority"]),
        risk_level=DeliveryRiskLevel(row["risk_level"]),
        parcels=row["parcels"],
        weight_lb=float(row["weight_lb"]),
        service_time_minutes=row["service_time_minutes"],
        window_start=eastern(row["window_start"]),
        window_end=eastern(row["window_end"]),
        delivery_notes=row["delivery_notes"],
    )


def _to_customer(row: asyncpg.Record) -> Customer:
    return Customer(
        id=str(row["id"]),
        name=row["name"],
        address=Address(
            line1=row["address_line1"],
            line2=row["address_line2"],
            city=row["city"],
            state=row["state"],
            postal_code=row["postal_code"],
            country=row["country"],
        ),
        location=LatLng(latitude=float(row["latitude"]), longitude=float(row["longitude"])),
        contact_name=row["contact_name"],
        contact_phone=row["contact_phone"],
        contact_email=row["contact_email"],
        delivery_instructions=row["delivery_instructions"],
    )


async def list_shipments(
    status: ShipmentStatus | None = None,
    priority: DeliveryPriority | None = None,
) -> list[Shipment]:
    clauses: list[str] = []
    params: list[str] = []
    if status is not None:
        params.append(status.value)
        clauses.append(f"status = ${len(params)}")
    if priority is not None:
        params.append(priority.value)
        clauses.append(f"priority = ${len(params)}")
    where = f"where {' and '.join(clauses)} " if clauses else ""
    rows = await postgres.fetch(_SELECT + where + "order by tracking_number", *params)
    return [_to_shipment(row) for row in rows]


async def get_shipment(shipment_id: str) -> Shipment | None:
    key = parse_uuid(shipment_id)
    if key is None:
        return None
    rows = await postgres.fetch(_SELECT + "where id = $1", key)
    return _to_shipment(rows[0]) if rows else None


async def get_customer(customer_id: str) -> Customer | None:
    key = parse_uuid(customer_id)
    if key is None:
        return None
    rows = await postgres.fetch(_SELECT_CUSTOMER + "where id = $1", key)
    return _to_customer(rows[0]) if rows else None
