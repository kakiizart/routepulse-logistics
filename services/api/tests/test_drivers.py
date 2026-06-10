"""Driver endpoints."""

from fastapi.testclient import TestClient


def test_list_drivers(client: TestClient) -> None:
    response = client.get("/api/v1/drivers")

    assert response.status_code == 200
    drivers = response.json()
    assert len(drivers) == 5
    marcus = drivers[0]
    # camelCase wire format matching packages/shared types
    assert marcus["fullName"] == "Marcus Johnson"
    assert marcus["vehicleId"] == "veh-truck-04"
    assert marcus["onTimeRatePct"] == 94.2


def test_list_drivers_filtered_by_status(client: TestClient) -> None:
    response = client.get("/api/v1/drivers", params={"status": "available"})

    assert response.status_code == 200
    drivers = response.json()
    assert [d["id"] for d in drivers] == ["drv-james-carter"]


def test_get_driver(client: TestClient) -> None:
    response = client.get("/api/v1/drivers/drv-sarah-chen")

    assert response.status_code == 200
    assert response.json()["email"] == "sarah.chen@routepulse.example"


def test_get_driver_not_found(client: TestClient) -> None:
    assert client.get("/api/v1/drivers/drv-nobody").status_code == 404
