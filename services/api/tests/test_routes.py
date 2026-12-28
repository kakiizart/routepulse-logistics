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
    assert body["totalDistanceMi"] == 19.0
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


def test_fixture_route_miles_match_their_stops() -> None:
    """Each seeded route's mileage is the road-adjusted distance of driving its
    stops in order from the depot and back, the same measure the optimizer uses."""
    from app.db.fixtures import SAMPLE_CUSTOMERS, SAMPLE_ROUTES, SAMPLE_SHIPMENTS
    from app.optimization.distance import road_miles
    from app.services.optimization import DEPOT_LATLNG, _stop_latlng

    shipments = {s.id: s for s in SAMPLE_SHIPMENTS}
    customers = {c.id: c for c in SAMPLE_CUSTOMERS}
    for route in SAMPLE_ROUTES:
        points = [DEPOT_LATLNG]
        for stop in sorted(route.stops, key=lambda s: s.sequence):
            shipment = shipments[stop.shipment_id]
            points.append(_stop_latlng(shipment, customers[shipment.customer_id]))
        points.append(DEPOT_LATLNG)
        miles = sum(road_miles(points[i], points[i + 1]) for i in range(len(points) - 1))
        assert route.total_distance_mi == round(miles, 1), route.code
