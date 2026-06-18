"""Driver endpoints."""

from fastapi.testclient import TestClient


# ---------------------------------------------------------------------------
# Happy-path
# ---------------------------------------------------------------------------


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


# ---------------------------------------------------------------------------
# RBAC / API-layer isolation
# ---------------------------------------------------------------------------


def test_driver_list_scoped_to_own_record(driver_client: TestClient) -> None:
    """A driver principal must only see their own record in the driver list.

    This verifies the API-layer RBAC filter (app/routers/drivers.py line ~27)
    which restricts driver-role callers to their own profile — regardless of
    what data the DB or fixture returns for the org.
    """
    response = driver_client.get("/api/v1/drivers")

    assert response.status_code == 200
    drivers = response.json()
    assert len(drivers) == 1
    assert drivers[0]["id"] == "drv-marcus-johnson"


def test_driver_cannot_view_another_drivers_profile(driver_client: TestClient) -> None:
    """A driver must receive 403 when requesting another driver's profile by id.

    This is the primary API-layer horizontal-privilege check for the driver
    role. The equivalent DB-layer check is in test_rls.py (requires live DB).
    """
    response = driver_client.get("/api/v1/drivers/drv-sarah-chen")

    assert response.status_code == 403
    assert "own profile" in response.json()["detail"].lower()


def test_driver_cannot_access_analytics(driver_client: TestClient) -> None:
    """Analytics endpoints are restricted to dispatcher/admin; drivers must receive 403."""
    assert driver_client.get("/api/v1/analytics/kpis").status_code == 403
    assert driver_client.get("/api/v1/analytics/overview").status_code == 403


def test_driver_cannot_access_shipments(driver_client: TestClient) -> None:
    """Shipment list/detail are restricted to dispatcher/admin; drivers must receive 403."""
    assert driver_client.get("/api/v1/shipments").status_code == 403


def test_driver_cannot_trigger_optimization(driver_client: TestClient) -> None:
    """Optimization jobs are restricted to dispatcher/admin; drivers must receive 403."""
    assert driver_client.get("/api/v1/optimization/jobs").status_code == 403
    assert driver_client.post("/api/v1/optimization/jobs").status_code == 403


def test_dispatcher_can_list_all_drivers(client: TestClient) -> None:
    """A dispatcher principal receives all drivers (org-scoped in fixture mode = all fixtures)."""
    response = client.get("/api/v1/drivers")

    assert response.status_code == 200
    assert len(response.json()) == 5
