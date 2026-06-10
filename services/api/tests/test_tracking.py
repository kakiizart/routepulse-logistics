"""Live-tracking endpoints + WebSocket stream.

The suite runs in fixture mode (Postgres/Redis pinned off in conftest), which
is also the graceful-degradation path: latest pings live in the in-process
store and WebSocket fanout is direct instead of Redis pub/sub. Read-only
assertions on fixture coordinates run before the ingest tests that move
drivers around.
"""

from fastapi.testclient import TestClient

FLEET_FIELDS = {
    "driverId",
    "driverName",
    "truckNumber",
    "routeId",
    "routeCode",
    "lat",
    "lng",
    "speed",
    "heading",
    "status",
    "lastUpdated",
    "completedStops",
    "totalStops",
    "riskLevel",
}

EVENT_FIELDS = {
    "event",
    "driverId",
    "driverName",
    "routeId",
    "routeCode",
    "truckNumber",
    "lat",
    "lng",
    "speed",
    "heading",
    "riskLevel",
    "recordedAt",
}


def test_fleet_status_shape(client: TestClient) -> None:
    response = client.get("/api/v1/tracking/fleet")

    assert response.status_code == 200
    fleet = response.json()
    assert len(fleet) == 4  # one per on_route driver with a recorded ping
    for row in fleet:
        assert set(row) >= FLEET_FIELDS
        assert row["riskLevel"] in {"on_time", "at_risk", "delayed"}

    marcus = next(r for r in fleet if r["driverId"] == "drv-marcus-johnson")
    assert marcus["driverName"] == "Marcus Johnson"
    assert marcus["truckNumber"] == "Truck 04"
    assert marcus["routeCode"] == "ERP-104"
    assert marcus["lat"] == 42.1352
    assert marcus["lng"] == -80.0834
    assert marcus["status"] == "on_route"
    assert marcus["completedStops"] == 2
    assert marcus["totalStops"] == 5
    assert marcus["riskLevel"] == "on_time"

    sarah = next(r for r in fleet if r["routeCode"] == "ERP-112")
    assert sarah["riskLevel"] == "at_risk"


def test_driver_location(client: TestClient) -> None:
    response = client.get("/api/v1/tracking/drivers/drv-elena-rodriguez")

    assert response.status_code == 200
    assert response.json()["routeId"] == "rt-erp-121"


def test_driver_location_not_found(client: TestClient) -> None:
    # James is 'available' (not on a route) so he has no ping.
    assert client.get("/api/v1/tracking/drivers/drv-james-carter").status_code == 404


# ---------------------------------------------------------------------------
# Ingest (these mutate the in-process latest-location store)
# ---------------------------------------------------------------------------


def test_post_location_roundtrip(client: TestClient) -> None:
    body = {
        "routeId": "rt-erp-104",
        "lat": 42.1258,
        "lng": -80.0831,
        "speed": 28,
        "heading": 94,
        "recordedAt": "2026-06-08T11:22:10-04:00",
    }

    response = client.post("/api/v1/drivers/drv-marcus-johnson/location", json=body)

    assert response.status_code == 200
    saved = response.json()
    assert saved["driverId"] == "drv-marcus-johnson"
    assert saved["routeId"] == "rt-erp-104"
    assert saved["location"] == {"latitude": 42.1258, "longitude": -80.0831}
    assert saved["speedMph"] == 28
    assert saved["headingDeg"] == 94
    assert saved["recordedAt"] == "2026-06-08T11:22:10-04:00"

    # The latest-location read and fleet view now reflect the new ping.
    latest = client.get("/api/v1/tracking/drivers/drv-marcus-johnson").json()
    assert latest["location"] == {"latitude": 42.1258, "longitude": -80.0831}
    marcus = next(
        r
        for r in client.get("/api/v1/tracking/fleet").json()
        if r["driverId"] == "drv-marcus-johnson"
    )
    assert (marcus["lat"], marcus["lng"]) == (42.1258, -80.0831)
    assert marcus["speed"] == 28


def test_post_location_defaults_recorded_at(client: TestClient) -> None:
    response = client.post(
        "/api/v1/drivers/drv-elena-rodriguez/location",
        json={"lat": 42.09, "lng": -80.1},
    )

    assert response.status_code == 200
    assert response.json()["recordedAt"] is not None


def test_post_location_unknown_driver_404(client: TestClient) -> None:
    response = client.post("/api/v1/drivers/drv-nobody/location", json={"lat": 42.1, "lng": -80.1})

    assert response.status_code == 404


def test_post_location_unknown_route_400(client: TestClient) -> None:
    response = client.post(
        "/api/v1/drivers/drv-marcus-johnson/location",
        json={"routeId": "rt-nope", "lat": 42.1, "lng": -80.1},
    )

    assert response.status_code == 400


def test_post_location_rejects_invalid_coordinates(client: TestClient) -> None:
    response = client.post(
        "/api/v1/drivers/drv-marcus-johnson/location", json={"lat": 123.0, "lng": -80.1}
    )

    assert response.status_code == 422


# ---------------------------------------------------------------------------
# WebSocket stream
# ---------------------------------------------------------------------------


def test_websocket_snapshot_and_location_event(client: TestClient) -> None:
    with client.websocket_connect("/api/v1/ws/dispatch/live-tracking") as websocket:
        snapshot = websocket.receive_json()
        assert snapshot["event"] == "fleet_snapshot"
        assert len(snapshot["fleet"]) == 4
        assert set(snapshot["fleet"][0]) >= FLEET_FIELDS

        # Ping/pong keep-alive.
        websocket.send_text("ping")
        assert websocket.receive_json() == {"event": "pong"}

        # A posted ping is fanned out to connected dispatchers.
        client.post(
            "/api/v1/drivers/drv-david-kim/location",
            json={
                "routeId": "rt-erp-118",
                "lat": 42.12,
                "lng": -80.155,
                "speed": 31,
                "heading": 92,
            },
        )
        event = websocket.receive_json()
        assert event["event"] == "driver_location_updated"
        assert set(event) >= EVENT_FIELDS
        assert event["driverId"] == "drv-david-kim"
        assert event["driverName"] == "David Kim"
        assert event["routeCode"] == "ERP-118"
        assert event["truckNumber"] == "Truck 18"
        assert (event["lat"], event["lng"]) == (42.12, -80.155)
        assert event["riskLevel"] == "on_time"
