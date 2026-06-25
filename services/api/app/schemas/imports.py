"""Shipment CSV import schemas (camelCase on the wire, like everything else)."""

from enum import StrEnum

from app.schemas.base import ApiModel


class ImportRowStatus(StrEnum):
    VALID = "valid"
    REVIEW = "review"
    DUPLICATE = "duplicate"


class ImportRow(ApiModel):
    row_number: int
    customer_name: str
    address: str
    city: str
    state: str
    zip: str
    delivery_window: str
    package_weight: float | None = None
    priority: str
    special_instructions: str | None = None
    status: ImportRowStatus
    errors: list[str]
    warnings: list[str]


class ImportSummary(ApiModel):
    total_rows: int
    valid_rows: int
    # Everything that is not clean: rows with errors or warnings, including duplicates.
    review_rows: int
    # Subset of review_rows: exact customer+address repeats within the upload.
    duplicate_rows: int
    high_priority_rows: int


class PersistenceResult(ApiModel):
    customers_created: int
    shipments_created: int
    skipped_existing: int
    message: str | None = None


class ShipmentImportResult(ApiModel):
    summary: ImportSummary
    rows: list[ImportRow]
    # Present only when ?persist=true was requested.
    persistence: PersistenceResult | None = None
