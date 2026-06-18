"""Driver-day view + stop action endpoints (mobile driver app)."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.services import driver_routes

MARCUS = "drv-marcus-johnson"
NEXT_STOP = "shp-2026-0005"  # ERP-104 sequence 3 — first pending stop


@pytest.fixture(autouse=True)
def _reset_overlays() -> Iterator[None]:
    """Stop actions persist in-process in fixture mode; isolate each test."""
    driver_routes.reset_local_state()
    yield
    driver_routes.reset_local_state()


def test_get_driver_route_today(client: TestClient) -> None:
    response = client.get(f"/api/v1/routes/driver/{MARCUS}/today")

    assert response.status_code == 200
    body = response.json()
    assert body["driverName"] == "Marcus Johnson"
    assert body["truckNumber"] == "Truck 04"
    assert body["routeCode"] == "ERP-104"
    assert body["routeStatus"] == "in_progress"
    assert body["stopsTotal"] == 5
    assert body["stopsCompleted"] == 2
    assert body["nextStopSequence"] == 3
    assert body["remainingDistanceMi"] == 8.4

    next_stop = body["stops"][2]
    assert next_stop["shipmentId"] == NEXT_STOP
    assert next_stop["status"] == "pending"
    assert next_stop["customerName"] == "Harbor Logistics"
    assert next_stop["address"] == "100 E Bayfront Pkwy, Erie, PA 16507"
    assert next_stop["contactName"] == "Mike Brennan"
    assert next_stop["priority"] == "priority"
    assert next_stop["parcels"] == 2
    assert next_stop["weightLb"] == 11
    assert next_stop["specialInstructions"].startswith("Bay 4")

    done = body["stops"][0]
    assert done["status"] == "delivered"
    assert done["completedAtIso"] is not None


def test_get_driver_route_today_unknown_driver(client: TestClient) -> None:
    assert client.get("/api/v1/routes/driver/drv-nobody/today").status_code == 404


def test_mark_arrived_then_delivered(driver_client: TestClient) -> None:
    arrived = driver_client.patch(f"/api/v1/stops/{NEXT_STOP}/arrived")
    assert arrived.status_code == 200
    assert arrived.json()["status"] == "arrived"
    assert arrived.json()["arrivedAtIso"] is not None

    delivered = driver_client.patch(f"/api/v1/stops/{NEXT_STOP}/delivered")
    assert delivered.status_code == 200
    body = delivered.json()
    assert body["status"] == "delivered"
    assert body["completedAtIso"] is not None

    day = driver_client.get(f"/api/v1/routes/driver/{MARCUS}/today").json()
    assert day["stopsCompleted"] == 3
    assert day["nextStopSequence"] == 4


def test_mark_failed(driver_client: TestClient) -> None:
    response = driver_client.patch(f"/api/v1/stops/{NEXT_STOP}/failed")

    assert response.status_code == 200
    assert response.json()["status"] == "failed"

    day = driver_client.get(f"/api/v1/routes/driver/{MARCUS}/today").json()
    assert day["stops"][2]["status"] == "failed"


def test_report_delay(driver_client: TestClient) -> None:
    response = driver_client.patch(
        f"/api/v1/stops/{NEXT_STOP}/delay",
        json={"reason": "Loading dock blocked", "delayMinutes": 15},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["atRisk"] is True
    assert body["riskReason"] == "Loading dock blocked (~15 min)"
    assert body["status"] == "pending"  # delay does not complete the stop

    day = driver_client.get(f"/api/v1/routes/driver/{MARCUS}/today").json()
    assert day["stops"][2]["atRisk"] is True


def test_submit_proof_of_delivery(driver_client: TestClient) -> None:
    response = driver_client.post(
        f"/api/v1/stops/{NEXT_STOP}/proof-of-delivery",
        json={
            "photoUrl": "demo://proof-photo",
            "signatureName": "Mike Brennan",
            "checklist": ["Package condition confirmed", "Customer received delivery"],
            "notes": "Left with receiving department.",
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "delivered"
    assert body["completedAtIso"] is not None

    day = driver_client.get(f"/api/v1/routes/driver/{MARCUS}/today").json()
    assert day["stopsCompleted"] == 3


def test_stop_actions_unknown_stop(driver_client: TestClient) -> None:
    assert driver_client.patch("/api/v1/stops/shp-9999-0000/arrived").status_code == 404
    assert driver_client.patch("/api/v1/stops/shp-9999-0000/delivered").status_code == 404
    assert (
        driver_client.post("/api/v1/stops/shp-9999-0000/proof-of-delivery", json={}).status_code
        == 404
    )
