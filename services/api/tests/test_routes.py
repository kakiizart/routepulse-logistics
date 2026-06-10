"""Route endpoints."""

from fastapi.testclient import TestClient


def test_list_routes(client: TestClient) -> None:
    response = client.get("/api/v1/routes")

    assert response.status_code == 200
    routes = response.json()
    assert len(routes) == 5
    erp104 = routes[0]
    assert erp104["code"] == "ERP-104"
    assert erp104["driverId"] == "drv-marcus-johnson"
    assert len(erp104["stops"]) == 5


def test_list_routes_today(client: TestClient) -> None:
    response = client.get("/api/v1/routes/today")

    assert response.status_code == 200
    assert len(response.json()) == 5


def test_list_routes_filtered_by_status(client: TestClient) -> None:
    response = client.get("/api/v1/routes", params={"status": "assigned"})

    assert response.status_code == 200
    assert [r["code"] for r in response.json()] == ["ERP-127"]


def test_get_route(client: TestClient) -> None:
    response = client.get("/api/v1/routes/rt-erp-118")

    assert response.status_code == 200
    body = response.json()
    assert body["totalDistanceMi"] == 34.2
    assert body["status"] == "in_progress"


def test_list_route_stops(client: TestClient) -> None:
    response = client.get("/api/v1/routes/rt-erp-112/stops")

    assert response.status_code == 200
    stops = response.json()
    assert [s["sequence"] for s in stops] == [1, 2, 3, 4]
    assert stops[0]["shipmentId"] == "shp-2026-0006"
    assert stops[0]["completedAtIso"] is not None
    assert stops[1]["completedAtIso"] is None


def test_get_route_not_found(client: TestClient) -> None:
    assert client.get("/api/v1/routes/rt-erp-999").status_code == 404
    assert client.get("/api/v1/routes/rt-erp-999/stops").status_code == 404
