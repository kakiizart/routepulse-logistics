"""Shipment CSV import: parsing, validation, duplicates, and the endpoint."""

import pytest
from fastapi.testclient import TestClient

from app.schemas.imports import ImportRowStatus
from app.services.shipment_import import (
    ManifestError,
    parse_manifest,
    parse_time_window,
    validate_rows,
)

HEADER = (
    "Customer Name,Address,City,State,ZIP,Delivery Time Window,"
    "Package Weight,Priority,Special Instructions"
)


def csv_bytes(*rows: str, header: str = HEADER) -> bytes:
    return ("\n".join([header, *rows]) + "\n").encode()


VALID_ROW = (
    "Bayfront Medical Supply,235 W Bayfront Pkwy,Erie,PA,16507,08:30 - 10:30,86,high,Use rear dock"
)


# ---------------------------------------------------------------------------
# Parsing
# ---------------------------------------------------------------------------


def test_parse_canonical_headers() -> None:
    rows = parse_manifest(csv_bytes(VALID_ROW))

    assert len(rows) == 1
    assert rows[0]["customer_name"] == "Bayfront Medical Supply"
    assert rows[0]["zip"] == "16507"
    assert rows[0]["special_instructions"] == "Use rear dock"


def test_parse_flexible_snake_case_headers() -> None:
    header = (
        "customer_name,address,city,state,zip,delivery_window,"
        "package_weight,priority,special_instructions"
    )
    rows = parse_manifest(csv_bytes(VALID_ROW, header=header))

    assert rows[0]["delivery_window"] == "08:30 - 10:30"


def test_parse_alias_headers_and_bom() -> None:
    header = "Customer,Street Address,City,State,Postal Code,Time Window,Weight (lb),Priority,Notes"
    content = b"\xef\xbb\xbf" + csv_bytes(VALID_ROW, header=header)
    rows = parse_manifest(content)

    assert rows[0]["customer_name"] == "Bayfront Medical Supply"
    assert rows[0]["package_weight"] == "86"


def test_parse_skips_blank_lines() -> None:
    rows = parse_manifest(
        csv_bytes(VALID_ROW, "", ",,,,,,,,", VALID_ROW.replace("Bayfront", "Harbor"))
    )

    assert len(rows) == 2


def test_missing_columns_raise_manifest_error() -> None:
    with pytest.raises(ManifestError, match="missing required columns.*zip"):
        parse_manifest(b"Customer Name,Address\nAcme,123 Main St\n")


def test_empty_file_raises_manifest_error() -> None:
    with pytest.raises(ManifestError, match="empty"):
        parse_manifest(b"")


def test_parse_time_window_formats() -> None:
    assert parse_time_window("08:30 - 10:30") is not None
    assert parse_time_window("9:00 AM - 11:00 AM") is not None
    assert parse_time_window("9 to 11") is not None
    assert parse_time_window("13:00–15:00") is not None  # en dash
    assert parse_time_window("morning") is None
    assert parse_time_window("25:00 - 26:00") is None


# ---------------------------------------------------------------------------
# Validation rules
# ---------------------------------------------------------------------------


def test_clean_row_is_valid() -> None:
    rows, clean = validate_rows(parse_manifest(csv_bytes(VALID_ROW)))

    assert rows[0].status is ImportRowStatus.VALID
    assert rows[0].errors == []
    assert rows[0].warnings == []
    assert len(clean) == 1
    assert clean[0].weight_lb == 86.0


def test_required_field_errors() -> None:
    rows, clean = validate_rows(parse_manifest(csv_bytes(",,Erie,,16507,08:30 - 10:30,86,high,")))

    row = rows[0]
    assert row.status is ImportRowStatus.REVIEW
    joined = " ".join(row.errors)
    assert "Customer Name is required" in joined
    assert "Address is required" in joined
    assert "State is required" in joined
    assert clean == []


def test_invalid_zip_priority_weight_window() -> None:
    bad = "Acme Co,123 Main St,Erie,PA,ABC12,sometime,heavy,asap,"
    rows, _ = validate_rows(parse_manifest(csv_bytes(bad)))

    joined = " ".join(rows[0].errors)
    assert "not a valid US ZIP" in joined
    assert "not recognized" in joined  # window
    assert "not a number" in joined  # weight
    assert "Priority 'asap' is invalid" in joined


def test_negative_weight_rejected() -> None:
    rows, _ = validate_rows(
        parse_manifest(csv_bytes("Acme Co,123 Main St,Erie,PA,16507,08:00 - 10:00,-5,low,"))
    )

    assert any("positive" in e for e in rows[0].errors)
    assert rows[0].package_weight is None


def test_window_end_before_start_rejected() -> None:
    rows, _ = validate_rows(
        parse_manifest(csv_bytes("Acme Co,123 Main St,Erie,PA,16507,14:00 - 12:00,10,low,"))
    )

    assert any("ends before it starts" in e for e in rows[0].errors)


def test_warnings_heavy_package_and_out_of_area() -> None:
    heavy = "Acme Co,123 Main St,Buffalo,NY,14201,08:00 - 10:00,2200,low,"
    rows, clean = validate_rows(parse_manifest(csv_bytes(heavy)))

    row = rows[0]
    assert row.status is ImportRowStatus.REVIEW
    assert row.errors == []
    joined = " ".join(row.warnings)
    assert "exceeds normal vehicle capacity" in joined
    assert "ZIP 14201 is outside the Erie, PA service area" in joined
    assert "State NY is outside the Erie, PA service area" in joined
    assert clean == []  # warning rows are not persisted


def test_suspicious_address_warning() -> None:
    rows, _ = validate_rows(
        parse_manifest(csv_bytes("Acme Co,Main Street,Erie,PA,16507,08:00 - 10:00,10,low,"))
    )

    assert any("no street number" in w for w in rows[0].warnings)


# ---------------------------------------------------------------------------
# Duplicate detection
# ---------------------------------------------------------------------------


def test_duplicate_rows_detected_case_insensitively() -> None:
    rows, clean = validate_rows(
        parse_manifest(
            csv_bytes(
                VALID_ROW,
                VALID_ROW.upper().replace("08:30 - 10:30", "08:30 - 10:30"),
            )
        )
    )

    assert rows[0].status is ImportRowStatus.VALID
    assert rows[1].status is ImportRowStatus.DUPLICATE
    assert any("Duplicate of row 1" in e for e in rows[1].errors)
    assert len(clean) == 1


def test_same_customer_different_address_is_not_duplicate() -> None:
    rows, _ = validate_rows(
        parse_manifest(
            csv_bytes(VALID_ROW, VALID_ROW.replace("235 W Bayfront Pkwy", "500 State St"))
        )
    )

    assert rows[1].status is ImportRowStatus.VALID


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------


def test_import_endpoint_response_shape(client: TestClient) -> None:
    content = csv_bytes(
        VALID_ROW,
        "Erie Dental Group,4520 Peach St,Erie,PA,16509,09:00 - 11:00,18,urgent,Front desk signs",
        "Acme Co,123 Main St,Erie,PA,BAD,08:00 - 10:00,10,low,",
        VALID_ROW,  # duplicate of row 1
    )
    response = client.post(
        "/api/v1/shipments/import",
        files={"file": ("manifest.csv", content, "text/csv")},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["summary"] == {
        "totalRows": 4,
        "validRows": 2,
        "reviewRows": 2,
        "duplicateRows": 1,
        "highPriorityRows": 3,  # rows 1, 2 and the duplicate of row 1
    }
    first = body["rows"][0]
    # camelCase wire format
    assert first["customerName"] == "Bayfront Medical Supply"
    assert first["deliveryWindow"] == "08:30 - 10:30"
    assert first["packageWeight"] == 86.0
    assert first["status"] == "valid"
    assert first["errors"] == []
    assert first["warnings"] == []
    assert body["rows"][3]["status"] == "duplicate"
    # persist not requested -> no persistence block
    assert body["persistence"] is None


def test_import_endpoint_rejects_unusable_file(client: TestClient) -> None:
    response = client.post(
        "/api/v1/shipments/import",
        files={"file": ("manifest.csv", b"not,a,manifest\n1,2,3\n", "text/csv")},
    )

    assert response.status_code == 400
    assert "missing required columns" in response.json()["detail"]


def test_import_endpoint_persist_without_db_reports_message(client: TestClient) -> None:
    response = client.post(
        "/api/v1/shipments/import?persist=true",
        files={"file": ("manifest.csv", csv_bytes(VALID_ROW), "text/csv")},
    )

    assert response.status_code == 200
    persistence = response.json()["persistence"]
    assert persistence["shipmentsCreated"] == 0
    assert "Database unavailable" in persistence["message"]
