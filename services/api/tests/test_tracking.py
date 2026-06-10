"""Tracking endpoints."""

from fastapi.testclient import TestClient


def test_fleet_locations(client: TestClient) -> None:
    response = client.get("/api/v1/tracking/fleet")

    assert response.status_code == 200
    pings = response.json()
    assert len(pings) == 4  # one per on_route driver
    marcus = pings[0]
    assert marcus["driverId"] == "drv-marcus-johnson"
    assert marcus["location"] == {"latitude": 42.1352, "longitude": -80.0834}
    assert marcus["headingDeg"] == 145


def test_driver_location(client: TestClient) -> None:
    response = client.get("/api/v1/tracking/drivers/drv-elena-rodriguez")

    assert response.status_code == 200
    assert response.json()["routeId"] == "rt-erp-121"


def test_driver_location_not_found(client: TestClient) -> None:
    # James is 'available' (not on a route) so he has no ping.
    assert client.get("/api/v1/tracking/drivers/drv-james-carter").status_code == 404
