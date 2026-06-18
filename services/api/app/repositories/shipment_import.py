"""Persistence for imported shipments: create customers + shipments from clean rows.

Idempotency contract (demo-grade):
- Customers match on (lower(name), lower(address_line1), organization_id).
- A shipment is skipped when the same customer already has one with the same
  window start and weight on the import date, so re-uploading a manifest does
  not duplicate work.
"""

import hashlib
import uuid
from datetime import date, datetime, time
from typing import TYPE_CHECKING

from app.db.postgres import postgres
from app.repositories.base import EASTERN, org_uuid
from app.schemas.imports import PersistenceResult

if TYPE_CHECKING:
    from app.services.shipment_import import ParsedShipment

# CSV import vocabulary -> shipment priority enum (see docs/shipment-import.md).
PRIORITY_MAP = {
    "low": "standard",
    "normal": "standard",
    "high": "priority",
    "urgent": "critical",
}

# Imported customers have no geocode yet; place them deterministically near the
# Erie distribution center (42.1292, -80.0851) until a geocoding pass exists.
_ERIE_CENTER = (42.1292, -80.0851)
_CONTACT_PHONE_PLACEHOLDER = "+1-814-555-0000"


def _demo_geocode(name: str, address: str) -> tuple[float, float]:
    digest = hashlib.md5(f"{name}|{address}".lower().encode()).hexdigest()
    lat_offset = (int(digest[:6], 16) % 600 - 300) / 10_000  # ±0.03°
    lng_offset = (int(digest[6:12], 16) % 600 - 300) / 10_000
    return _ERIE_CENTER[0] + lat_offset, _ERIE_CENTER[1] + lng_offset


async def _find_or_create_customer(
    row: "ParsedShipment", org_id: str | None
) -> tuple[uuid.UUID, bool]:
    org = org_uuid(org_id)
    existing = await postgres.fetchval(
        """
        select id from customers
        where lower(name) = $1
          and lower(address_line1) = $2
          and ($3::uuid is null or organization_id = $3::uuid)
        """,
        row.customer_name.lower(),
        row.address.lower(),
        org,
    )
    if existing is not None:
        return existing, False

    latitude, longitude = _demo_geocode(row.customer_name, row.address)
    created: uuid.UUID = await postgres.fetchval(
        """
        insert into customers
          (name, address_line1, city, state, postal_code, country,
           latitude, longitude, contact_phone, delivery_instructions, organization_id)
        values ($1, $2, $3, $4, $5, 'US', $6, $7, $8, $9, $10)
        returning id
        """,
        row.customer_name,
        row.address,
        row.city,
        row.state,
        row.zip,
        latitude,
        longitude,
        _CONTACT_PHONE_PLACEHOLDER,
        row.special_instructions,
        org,
    )
    return created, True


async def _next_tracking_number() -> int:
    value = await postgres.fetchval(
        r"""
        select coalesce(max((substring(tracking_number from 'RPL-\d{4}-(\d+)'))::int), 0)
        from shipments
        """
    )
    return int(value) + 1


def _window_timestamps(window_start: time, window_end: time) -> tuple[datetime, datetime]:
    today = date.today()
    return (
        datetime.combine(today, window_start, tzinfo=EASTERN),
        datetime.combine(today, window_end, tzinfo=EASTERN),
    )


async def persist_shipments(rows: list["ParsedShipment"], org_id: str | None) -> PersistenceResult:
    org = org_uuid(org_id)
    customers_created = 0
    shipments_created = 0
    skipped = 0
    next_number = await _next_tracking_number()

    for row in rows:
        customer_id, created = await _find_or_create_customer(row, org_id)
        if created:
            customers_created += 1

        window_start, window_end = _window_timestamps(row.window_start, row.window_end)
        exists = await postgres.fetchval(
            """
            select 1 from shipments
            where customer_id = $1
              and window_start = $2
              and weight_lb = $3
              and ($4::uuid is null or organization_id = $4::uuid)
            """,
            customer_id,
            window_start,
            row.weight_lb,
            org,
        )
        if exists:
            skipped += 1
            continue

        await postgres.execute(
            """
            insert into shipments
              (tracking_number, customer_id, status, priority, risk_level, parcels,
               weight_lb, service_time_minutes, window_start, window_end,
               delivery_notes, organization_id)
            values ($1, $2, 'pending', $3, 'low', 1, $4, 5, $5, $6, $7, $8)
            """,
            f"RPL-{date.today().year}-{next_number:04d}",
            customer_id,
            PRIORITY_MAP[row.priority],
            row.weight_lb,
            window_start,
            window_end,
            row.special_instructions,
            org,
        )
        next_number += 1
        shipments_created += 1

    return PersistenceResult(
        customers_created=customers_created,
        shipments_created=shipments_created,
        skipped_existing=skipped,
        message=None,
    )
