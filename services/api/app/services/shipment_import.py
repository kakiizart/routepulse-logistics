"""CSV delivery-manifest parsing and validation.

Pure functions over the uploaded file content — no I/O — so the rules are easy
to unit-test. Persistence of clean rows lives in `app.repositories.shipment_import`.
"""

import csv
import io
import re
from dataclasses import dataclass
from datetime import time

from app.db.postgres import postgres
from app.repositories import shipment_import as import_repo
from app.schemas.imports import (
    ImportRow,
    ImportRowStatus,
    ImportSummary,
    PersistenceResult,
    ShipmentImportResult,
)


class ManifestError(Exception):
    """The file as a whole is unusable (not CSV, missing required columns…)."""


# ---------------------------------------------------------------------------
# Header mapping — canonical column -> accepted aliases (normalized form)
# ---------------------------------------------------------------------------

CANONICAL_COLUMNS = (
    "customer_name",
    "address",
    "city",
    "state",
    "zip",
    "delivery_window",
    "package_weight",
    "priority",
    "special_instructions",
)

_ALIASES: dict[str, tuple[str, ...]] = {
    "customer_name": ("customer_name", "customer", "name"),
    "address": ("address", "address_line1", "address_line_1", "street_address", "street"),
    "city": ("city",),
    "state": ("state",),
    "zip": ("zip", "zip_code", "postal_code"),
    "delivery_window": (
        "delivery_window",
        "delivery_time_window",
        "time_window",
        "window",
    ),
    "package_weight": (
        "package_weight",
        "package_weight_lb",
        "weight",
        "weight_lb",
    ),
    "priority": ("priority",),
    "special_instructions": (
        "special_instructions",
        "instructions",
        "notes",
        "delivery_notes",
    ),
}

_ALIAS_TO_CANONICAL = {
    alias: canonical for canonical, aliases in _ALIASES.items() for alias in aliases
}

REQUIRED_COLUMNS = tuple(c for c in CANONICAL_COLUMNS if c != "special_instructions")


def _normalize_header(header: str) -> str:
    """'Package Weight (lb)' -> 'package_weight_lb'."""
    return re.sub(r"[^a-z0-9]+", "_", header.strip().lower()).strip("_")


# ---------------------------------------------------------------------------
# Field validation
# ---------------------------------------------------------------------------

VALID_PRIORITIES = ("low", "normal", "high", "urgent")
HIGH_PRIORITIES = frozenset({"high", "urgent"})

_ZIP_RE = re.compile(r"^\d{5}(-\d{4})?$")
# Erie-area ZIP codes start with 16 (16501–16565 plus surroundings).
_ERIE_ZIP_PREFIX = "16"

# Truck 27 (Ford Transit Connect) is the smallest vehicle in the fleet.
MAX_NORMAL_WEIGHT_LB = 1_500

_TIME_PART = r"(\d{1,2})(?::(\d{2}))?\s*(am|pm)?"
_WINDOW_RE = re.compile(
    rf"^\s*{_TIME_PART}\s*(?:-|–|—|to)\s*{_TIME_PART}\s*$",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class ParsedShipment:
    """A clean row, normalized and ready to persist."""

    row_number: int
    customer_name: str
    address: str
    city: str
    state: str
    zip: str
    window_start: time
    window_end: time
    weight_lb: float
    priority: str
    special_instructions: str | None


def parse_time_window(raw: str) -> tuple[time, time] | None:
    """Accepts '08:30 - 10:30', '8:30am–10:30am', '9 to 11', … Returns None if unparseable."""
    match = _WINDOW_RE.match(raw)
    if match is None:
        return None
    parts: list[time] = []
    for hour_s, minute_s, meridiem in (match.groups()[:3], match.groups()[3:]):
        hour = int(hour_s)
        minute = int(minute_s) if minute_s else 0
        if meridiem:
            if not 1 <= hour <= 12:
                return None
            hour = hour % 12 + (12 if meridiem.lower() == "pm" else 0)
        if hour > 23 or minute > 59:
            return None
        parts.append(time(hour, minute))
    return parts[0], parts[1]


def _parse_weight(raw: str) -> float | None:
    cleaned = re.sub(r"(?i)\s*lbs?\.?\s*$", "", raw.strip())
    try:
        return float(cleaned)
    except ValueError:
        return None


# ---------------------------------------------------------------------------
# Manifest parsing + validation
# ---------------------------------------------------------------------------


def parse_manifest(content: bytes) -> list[dict[str, str]]:
    """Decode + parse the CSV into canonical-keyed dicts, one per data row."""
    text = content.decode("utf-8-sig", errors="replace")
    reader = csv.reader(io.StringIO(text))
    try:
        header_row = next(reader)
    except StopIteration:
        raise ManifestError("The file is empty.") from None

    column_for_index: dict[int, str] = {}
    for index, header in enumerate(header_row):
        canonical = _ALIAS_TO_CANONICAL.get(_normalize_header(header))
        if canonical is not None and canonical not in column_for_index.values():
            column_for_index[index] = canonical

    missing = [c for c in REQUIRED_COLUMNS if c not in column_for_index.values()]
    if missing:
        raise ManifestError(
            "CSV is missing required columns: " + ", ".join(missing) + ". "
            "Expected headers like: Customer Name, Address, City, State, ZIP, "
            "Delivery Time Window, Package Weight, Priority, Special Instructions."
        )

    rows: list[dict[str, str]] = []
    for raw in reader:
        if not any(cell.strip() for cell in raw):
            continue  # skip blank lines
        row = {canonical: "" for canonical in CANONICAL_COLUMNS}
        for index, canonical in column_for_index.items():
            if index < len(raw):
                row[canonical] = raw[index].strip()
        rows.append(row)
    return rows


def validate_rows(raw_rows: list[dict[str, str]]) -> tuple[list[ImportRow], list[ParsedShipment]]:
    """Validate every row; never raises for row-level problems."""
    results: list[ImportRow] = []
    clean: list[ParsedShipment] = []
    seen: dict[tuple[str, str], int] = {}  # (name, address) lowercase -> first row number

    for row_number, row in enumerate(raw_rows, start=1):
        errors: list[str] = []
        warnings: list[str] = []

        name = row["customer_name"]
        address = row["address"]
        city = row["city"]
        state = row["state"].upper()
        zip_code = row["zip"]
        window_raw = row["delivery_window"]
        weight_raw = row["package_weight"]
        priority = row["priority"].strip().lower()
        instructions = row["special_instructions"] or None

        # Required fields
        if not name:
            errors.append("Customer Name is required.")
        if not address:
            errors.append("Address is required.")
        if not city:
            errors.append("City is required.")
        if not state:
            errors.append("State is required.")

        # ZIP
        if not zip_code:
            errors.append("ZIP is required.")
        elif not _ZIP_RE.match(zip_code):
            errors.append(f"ZIP '{zip_code}' is not a valid US ZIP code.")
        elif not zip_code.startswith(_ERIE_ZIP_PREFIX):
            warnings.append(f"ZIP {zip_code} is outside the Erie, PA service area.")

        if state and state != "PA":
            warnings.append(f"State {state} is outside the Erie, PA service area.")

        # Time window
        window: tuple[time, time] | None = None
        if not window_raw:
            errors.append("Delivery Time Window is required.")
        else:
            window = parse_time_window(window_raw)
            if window is None:
                errors.append(
                    f"Delivery Time Window '{window_raw}' is not recognized "
                    "(expected e.g. '08:30 - 10:30' or '9:00 AM - 11:00 AM')."
                )
            elif window[1] <= window[0]:
                errors.append(f"Delivery Time Window '{window_raw}' ends before it starts.")

        # Weight
        weight: float | None = None
        if not weight_raw:
            errors.append("Package Weight is required.")
        else:
            weight = _parse_weight(weight_raw)
            if weight is None:
                errors.append(f"Package Weight '{weight_raw}' is not a number.")
            elif weight <= 0:
                errors.append("Package Weight must be a positive number.")
                weight = None
            elif weight > MAX_NORMAL_WEIGHT_LB:
                warnings.append(
                    f"Package Weight {weight:g} lb exceeds normal vehicle capacity "
                    f"({MAX_NORMAL_WEIGHT_LB:,} lb) — may need a dedicated box truck."
                )

        # Priority
        if not priority:
            errors.append("Priority is required.")
        elif priority not in VALID_PRIORITIES:
            errors.append(
                f"Priority '{row['priority']}' is invalid "
                f"(must be one of: {', '.join(VALID_PRIORITIES)})."
            )

        # Suspicious addresses
        if address:
            if not any(ch.isdigit() for ch in address):
                warnings.append("Address has no street number — verify before routing.")
            elif len(address) < 8:
                warnings.append("Address looks incomplete — verify before routing.")

        # Duplicates within the upload
        duplicate_of: int | None = None
        if name and address:
            key = (name.lower(), address.lower())
            if key in seen:
                duplicate_of = seen[key]
                errors.append(f"Duplicate of row {duplicate_of} (same customer and address).")
            else:
                seen[key] = row_number

        if duplicate_of is not None:
            status = ImportRowStatus.DUPLICATE
        elif errors or warnings:
            status = ImportRowStatus.REVIEW
        else:
            status = ImportRowStatus.VALID

        results.append(
            ImportRow(
                row_number=row_number,
                customer_name=name,
                address=address,
                city=city,
                state=state,
                zip=zip_code,
                delivery_window=window_raw,
                package_weight=weight,
                priority=priority,
                special_instructions=instructions,
                status=status,
                errors=errors,
                warnings=warnings,
            )
        )

        if status is ImportRowStatus.VALID and window is not None and weight is not None:
            clean.append(
                ParsedShipment(
                    row_number=row_number,
                    customer_name=name,
                    address=address,
                    city=city,
                    state=state,
                    zip=zip_code,
                    window_start=window[0],
                    window_end=window[1],
                    weight_lb=weight,
                    priority=priority,
                    special_instructions=instructions,
                )
            )

    return results, clean


def summarize(rows: list[ImportRow]) -> ImportSummary:
    valid = sum(1 for r in rows if r.status is ImportRowStatus.VALID)
    duplicates = sum(1 for r in rows if r.status is ImportRowStatus.DUPLICATE)
    return ImportSummary(
        total_rows=len(rows),
        valid_rows=valid,
        review_rows=len(rows) - valid,
        duplicate_rows=duplicates,
        high_priority_rows=sum(1 for r in rows if r.priority in HIGH_PRIORITIES),
    )


async def import_manifest(
    content: bytes, persist: bool = False, org_id: str | None = None
) -> ShipmentImportResult:
    """Validate the uploaded manifest; optionally persist the clean rows."""
    rows, clean = validate_rows(parse_manifest(content))

    persistence: PersistenceResult | None = None
    if persist:
        if postgres.available:
            persistence = await import_repo.persist_shipments(clean, org_id)
        else:
            persistence = PersistenceResult(
                customers_created=0,
                shipments_created=0,
                skipped_existing=0,
                message="Database unavailable — validation only, nothing was saved.",
            )

    return ShipmentImportResult(summary=summarize(rows), rows=rows, persistence=persistence)
