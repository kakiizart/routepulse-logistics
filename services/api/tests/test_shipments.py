"""Shipment endpoints."""

from fastapi.testclient import TestClient


def test_list_shipments(client: TestClient) -> None:
    response = client.get("/api/v1/shipments")

    assert response.status_code == 200
    shipments = response.json()
    assert len(shipments) == 22
    first = shipments[0]
    assert first["trackingNumber"] == "RPL-2026-0001"
    assert first["customerId"] == "cust-bayfront-medical"
    assert first["windowStart"] == "2026-06-08T08:30:00-04:00"


def test_list_shipments_filtered(client: TestClient) -> None:
    response = client.get("/api/v1/shipments", params={"priority": "critical"})

    assert response.status_code == 200
    ids = {s["id"] for s in response.json()}
    assert ids == {"shp-2026-0007", "shp-2026-0010"}


def test_get_shipment(client: TestClient) -> None:
    response = client.get("/api/v1/shipments/shp-2026-0010")

    assert response.status_code == 200
    body = response.json()
    assert body["riskLevel"] == "high"
    assert body["deliveryNotes"].startswith("Schedule II prescription")


def test_get_shipment_customer(client: TestClient) -> None:
    response = client.get("/api/v1/shipments/shp-2026-0010/customer")

    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Presque Isle Pharmacy"
    assert body["address"]["postalCode"] == "16505"


def test_get_shipment_not_found(client: TestClient) -> None:
    assert client.get("/api/v1/shipments/shp-0000-9999").status_code == 404
