"""Analytics endpoints."""

from fastapi.testclient import TestClient


def test_kpis(client: TestClient) -> None:
    response = client.get("/api/v1/analytics/kpis")

    assert response.status_code == 200
    body = response.json()
    assert body["values"]["deliveriesToday"] == 124
    assert body["values"]["onTimeDeliveryPct"] == 92.6
    assert body["values"]["milesSaved"] == 42.8
    assert body["values"]["fuelCostSavedUsd"] == 68.4
    assert body["ranges"]["onTimeDeliveryPct"] == "91–94%"


def test_overview(client: TestClient) -> None:
    response = client.get("/api/v1/analytics/overview")

    assert response.status_code == 200
    body = response.json()
    assert body["operatingDate"] == "2026-06-08"
    assert body["fleet"]["driversTotal"] == 5
    assert body["fleet"]["driversByStatus"]["on_route"] == 4
    assert body["fleet"]["vehiclesActive"] == 5
    assert body["shipments"]["total"] == 22
    assert body["shipments"]["atRisk"] == 2
    assert body["routes"]["total"] == 5
    assert body["routes"]["stopsTotal"] == 22
    assert body["routes"]["stopsCompleted"] == 6
    assert body["kpis"]["values"]["deliveriesToday"] == 124
