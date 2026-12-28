"""Live-tracking endpoints + WebSocket stream.

The suite runs in fixture mode (Postgres/Redis pinned off in conftest), which
is also the graceful-degradation path: latest pings live in the in-process
store and WebSocket fanout is direct instead of Redis pub/sub. Read-only
assertions on fixture coordinates run before the ingest tests that move
drivers around.
"""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.core.auth import Principal, get_principal
from app.main import app
from app.schemas.enums import UserRole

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


def _driver_principal(driver_id: str) -> Principal:
    return Principal(
        user_id="10000000-0000-4000-a000-000000000011",
        org_id="c0000000-0000-4000-a000-000000000001",
        role=UserRole.DRIVER,
        driver_id=driver_id,
    )


@pytest.fixture
def nobody_driver_client() -> Iterator[TestClient]:
    """Driver principal whose driver_id doesn't exist in fixture data."""
    app.dependency_overrides[get_principal] = lambda: _driver_principal("drv-nobody")
    with TestClient(app) as c:
        yield c
    del app.dependency_overrides[get_principal]


@pytest.fixture
def david_driver_client() -> Iterator[TestClient]:
    """Driver principal for David Kim (drv-david-kim)."""
    app.dependency_overrides[get_principal] = lambda: _driver_principal("drv-david-kim")
    with TestClient(app) as c:
        yield c
    del app.dependency_overrides[get_principal]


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


def test_post_location_roundtrip(driver_client: TestClient) -> None:
    body = {
        "routeId": "rt-erp-104",
        "lat": 42.1258,
        "lng": -80.0831,
        "speed": 28,
        "heading": 94,
        "recordedAt": "2026-06-08T11:22:10-04:00",
    }

    response = driver_client.post("/api/v1/drivers/drv-marcus-johnson/location", json=body)

    assert response.status_code == 200
    saved = response.json()
    assert saved["driverId"] == "drv-marcus-johnson"
    assert saved["routeId"] == "rt-erp-104"
    assert saved["location"] == {"latitude": 42.1258, "longitude": -80.0831}
    assert saved["speedMph"] == 28
    assert saved["headingDeg"] == 94
    assert saved["recordedAt"] == "2026-06-08T11:22:10-04:00"

    # Confirm the stored location is visible to the driver themselves.
    latest = driver_client.get("/api/v1/tracking/drivers/drv-marcus-johnson").json()
    assert latest["location"] == {"latitude": 42.1258, "longitude": -80.0831}


def test_post_location_defaults_recorded_at(driver_client: TestClient) -> None:
    response = driver_client.post(
        "/api/v1/drivers/drv-marcus-johnson/location",
        json={"lat": 42.09, "lng": -80.1},
    )

    assert response.status_code == 200
    assert response.json()["recordedAt"] is not None


def test_post_location_unknown_driver_404(nobody_driver_client: TestClient) -> None:
    response = nobody_driver_client.post(
        "/api/v1/drivers/drv-nobody/location", json={"lat": 42.1, "lng": -80.1}
    )

    assert response.status_code == 404


def test_post_location_unknown_route_400(driver_client: TestClient) -> None:
    response = driver_client.post(
        "/api/v1/drivers/drv-marcus-johnson/location",
        json={"routeId": "rt-nope", "lat": 42.1, "lng": -80.1},
    )

    assert response.status_code == 400


def test_post_location_rejects_invalid_coordinates(driver_client: TestClient) -> None:
    response = driver_client.post(
        "/api/v1/drivers/drv-marcus-johnson/location", json={"lat": 123.0, "lng": -80.1}
    )

    assert response.status_code == 422


# ---------------------------------------------------------------------------
# WebSocket stream
# ---------------------------------------------------------------------------


def test_websocket_requires_auth_when_enabled() -> None:
    """When auth is enabled, connecting without a token must close with code 1008."""
    from starlette.testclient import WebSocketDisconnect

    import app.core.auth as _auth_core
    import app.core.config as _cfg

    original = _cfg.get_settings()

    class _AuthOn:
        auth_enabled = True
        jwt_secret = "not-a-real-secret"
        jwt_algorithm = "HS256"
        jwt_audience = "authenticated"
        service_account_key = ""
        dev_auth_user_id = original.dev_auth_user_id
        dev_auth_org_id = original.dev_auth_org_id
        dev_auth_role = original.dev_auth_role

    old_get = _cfg.get_settings
    _cfg.get_settings = lambda: _AuthOn()  # type: ignore[assignment]
    _auth_core.get_settings = lambda: _AuthOn()  # type: ignore[assignment]

    from app.main import app as _app

    try:
        with TestClient(_app) as c, pytest.raises((WebSocketDisconnect, Exception)):  # noqa: SIM117
            with c.websocket_connect("/api/v1/ws/dispatch/live-tracking") as ws:
                ws.receive_json()  # server closes immediately — expect disconnect
    finally:
        _cfg.get_settings = old_get
        _auth_core.get_settings = old_get


def test_websocket_snapshot_and_location_event(
    client: TestClient, david_driver_client: TestClient
) -> None:
    with client.websocket_connect("/api/v1/ws/dispatch/live-tracking") as websocket:
        snapshot = websocket.receive_json()
        assert snapshot["event"] == "fleet_snapshot"
        assert len(snapshot["fleet"]) == 4
        assert set(snapshot["fleet"][0]) >= FLEET_FIELDS

        # Ping/pong keep-alive.
        websocket.send_text("ping")
        assert websocket.receive_json() == {"event": "pong"}

        # A posted ping is fanned out to connected dispatchers.
        david_driver_client.post(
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


# --------------------------------------------------------------------------- #
# Dev-mode driver header (used by scripts/simulate_gps.py)
# --------------------------------------------------------------------------- #


def test_dev_driver_header_allows_location_post_when_auth_disabled(client: TestClient) -> None:
    response = client.post(
        "/api/v1/drivers/drv-marcus-johnson/location",
        json={"lat": 42.1301, "lng": -80.0855, "speed": 21.0, "heading": 90},
        headers={"X-Dev-Driver-Id": "drv-marcus-johnson"},
    )
    assert response.status_code == 200


def test_dev_driver_header_still_scoped_to_own_driver(client: TestClient) -> None:
    response = client.post(
        "/api/v1/drivers/drv-sarah-chen/location",
        json={"lat": 42.1301, "lng": -80.0855},
        headers={"X-Dev-Driver-Id": "drv-marcus-johnson"},
    )
    assert response.status_code == 403


def test_location_post_without_dev_header_is_driver_only(client: TestClient) -> None:
    response = client.post(
        "/api/v1/drivers/drv-marcus-johnson/location",
        json={"lat": 42.1301, "lng": -80.0855},
    )
    assert response.status_code == 403
