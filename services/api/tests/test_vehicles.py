"""Vehicle endpoints."""

from fastapi.testclient import TestClient


def test_list_vehicles(client: TestClient) -> None:
    response = client.get("/api/v1/vehicles")

    assert response.status_code == 200
    vehicles = response.json()
    assert len(vehicles) == 5
    truck04 = vehicles[0]
    assert truck04["label"] == "Truck 04"
    assert truck04["capacityParcels"] == 80
    assert truck04["active"] is True


def test_get_vehicle(client: TestClient) -> None:
    response = client.get("/api/v1/vehicles/veh-truck-21")

    assert response.status_code == 200
    body = response.json()
    assert body["make"] == "Isuzu"
    assert body["type"] == "box_truck"


def test_get_vehicle_not_found(client: TestClient) -> None:
    assert client.get("/api/v1/vehicles/veh-truck-99").status_code == 404
