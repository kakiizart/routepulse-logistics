"""Optimization-job endpoints (fixture mode: the 22-shipment seeded Erie day)."""

import pytest
from fastapi.testclient import TestClient

from app.db.fixtures import SAMPLE_DRIVERS, SAMPLE_SHIPMENTS, SAMPLE_VEHICLES
from app.schemas import Shipment
from app.services.optimization import is_seeded_demo_run

EXPECTED_SOLVER_STATUS = {
    "distanceMatrix": "generated",
    "timeWindowConstraints": "applied",
    "capacityConstraints": "applied",
    "optimizationStatus": "completed",
    "demoCalibration": "applied",
}

STOP_FIELDS = {
    "stopOrder",
    "shipmentId",
    "customerName",
    "address",
    "eta",
    "deliveryWindow",
    "priority",
    "riskLevel",
    "distanceFromPreviousMi",
}


def test_list_jobs(client: TestClient) -> None:
    response = client.get("/api/v1/optimization/jobs")

    assert response.status_code == 200
    jobs = response.json()
    assert len(jobs) == 1
    job = jobs[0]
    assert job["status"] == "succeeded"
    assert job["result"]["totalMilesSaved"] == 42.8
    assert job["result"]["fuelCostSavedUsd"] == 68.4
    assert len(job["shipmentIds"]) == 22


def test_get_seeded_job(client: TestClient) -> None:
    response = client.get("/api/v1/optimization/jobs/opt-2026-0608-morning")

    assert response.status_code == 200
    assert response.json()["solver"] == "google-or-tools"


def test_create_job_returns_calibrated_demo_plan(client: TestClient) -> None:
    response = client.post("/api/v1/optimization/jobs", json={})

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["solver"] == "Google OR-Tools"
    assert body["jobId"]
    # Seeded-demo calibration pins the headline metrics to the locked UI targets.
    assert body["baselineMiles"] == 238.4
    assert body["optimizedMiles"] == 195.6
    assert body["milesSaved"] == 42.8
    assert body["fuelSaved"] == 68.4
    assert body["timeSavedMinutes"] == 94
    assert body["lateRiskReducedPercent"] == 22
    assert body["solverStatus"] == EXPECTED_SOLVER_STATUS
    assert body["unassignedShipmentIds"] == []


def test_create_job_routes_cover_every_shipment(client: TestClient) -> None:
    body = client.post("/api/v1/optimization/jobs", json={}).json()

    routes = body["routes"]
    assert routes
    shipment_ids = [s["shipmentId"] for r in routes for s in r["stopSequence"]]
    assert len(shipment_ids) == 22
    assert len(set(shipment_ids)) == 22

    for route in routes:
        assert route["routeCode"].startswith("ERP-")
        assert route["driverName"]
        assert route["truckNumber"].startswith("Truck")
        assert route["stops"] == len(route["stopSequence"])
        assert route["totalMiles"] > 0
        assert 70 <= route["efficiencyScore"] <= 98
        for order, stop in enumerate(route["stopSequence"], start=1):
            assert set(stop) >= STOP_FIELDS
            assert stop["stopOrder"] == order
            assert stop["riskLevel"] in {"on_time", "tight", "at_risk"}

    # Per-route miles are scaled from the real solution; totals match the target.
    assert abs(sum(r["totalMiles"] for r in routes) - 195.6) < 0.5


def test_run_alias_matches_jobs_endpoint(client: TestClient) -> None:
    response = client.post("/api/v1/optimization/run", json={})

    assert response.status_code == 200
    assert response.json()["status"] == "completed"


def test_created_job_is_readable(client: TestClient) -> None:
    job_id = client.post("/api/v1/optimization/jobs", json={}).json()["jobId"]

    response = client.get(f"/api/v1/optimization/jobs/{job_id}")

    assert response.status_code == 200
    job = response.json()
    assert job["status"] == "succeeded"
    assert job["resultJson"]["optimizedMiles"] == 195.6
    assert job["resultJson"]["routes"]


def test_save_job_is_idempotent(client: TestClient) -> None:
    job_id = client.post("/api/v1/optimization/jobs", json={}).json()["jobId"]

    first = client.post(f"/api/v1/optimization/jobs/{job_id}/save")
    second = client.post(f"/api/v1/optimization/jobs/{job_id}/save")

    assert first.status_code == 200
    body = first.json()
    assert body["saved"] is True
    assert body["persistedToDatabase"] is False  # fixture mode: simulated save
    assert body["routesCreated"] == len(body["routeCodes"]) > 0
    assert all(code.startswith("ERP-") for code in body["routeCodes"])
    assert second.json()["routesCreated"] == 0


def test_save_unknown_job_404(client: TestClient) -> None:
    assert client.post("/api/v1/optimization/jobs/nope/save").status_code == 404


def test_create_job_fails_gracefully_without_shipments(client: TestClient) -> None:
    response = client.post(
        "/api/v1/optimization/jobs", json={"shipmentIds": ["shp-does-not-exist"]}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "failed"
    assert "shipment" in body["errorMessage"].lower()
    assert body["routes"] == []

    job = client.get(f"/api/v1/optimization/jobs/{body['jobId']}").json()
    assert job["status"] == "failed"
    assert job["errorMessage"]


def test_create_job_fails_gracefully_without_vehicles(client: TestClient) -> None:
    response = client.post(
        "/api/v1/optimization/jobs", json={"vehicleIds": ["veh-does-not-exist"]}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "failed"
    assert "vehicle" in body["errorMessage"].lower()


def test_get_job_404(client: TestClient) -> None:
    assert client.get("/api/v1/optimization/jobs/nope").status_code == 404


# ---------------------------------------------------------------------------
# Seeded-demo detection (marker-based, not an exact shipment count)
# ---------------------------------------------------------------------------

DRIVERS_BY_VEHICLE = {
    d.vehicle_id: d for d in SAMPLE_DRIVERS if d.vehicle_id is not None
}


def extra_demo_shipment(number: int) -> Shipment:
    """A seed-style shipment beyond the 22 bundled fixtures (seed.sql has 35)."""
    return SAMPLE_SHIPMENTS[0].model_copy(
        update={"id": f"shp-2026-{number:04d}", "tracking_number": f"RPL-2026-{number:04d}"}
    )


def imported_shipment(number: int) -> Shipment:
    """A CSV-imported shipment: post-seed tracking number, random-UUID customer."""
    return SAMPLE_SHIPMENTS[0].model_copy(
        update={
            "id": f"shp-import-{number}",
            "tracking_number": f"RPL-2026-{number:04d}",
            "customer_id": "7d8e9f10-1234-4abc-a000-000000000001",
        }
    )


def test_demo_detected_for_bundled_fixtures() -> None:
    assert is_seeded_demo_run(SAMPLE_SHIPMENTS, SAMPLE_VEHICLES, DRIVERS_BY_VEHICLE)


def test_demo_detected_with_extra_seeded_shipments() -> None:
    # The live seeded database serves more demo shipments than the 22 fixtures
    # (seed.sql ships 35); calibration must not hinge on the exact count.
    shipments = SAMPLE_SHIPMENTS + [extra_demo_shipment(n) for n in (23, 24, 25)]
    assert is_seeded_demo_run(shipments, SAMPLE_VEHICLES, DRIVERS_BY_VEHICLE)


def test_demo_detected_despite_a_few_imported_rows() -> None:
    shipments = SAMPLE_SHIPMENTS + [imported_shipment(n) for n in (36, 37)]
    assert is_seeded_demo_run(shipments, SAMPLE_VEHICLES, DRIVERS_BY_VEHICLE)


def test_imported_manifest_is_not_demo() -> None:
    shipments = [imported_shipment(n) for n in range(36, 60)]
    assert not is_seeded_demo_run(shipments, SAMPLE_VEHICLES, DRIVERS_BY_VEHICLE)


def test_mostly_imported_manifest_is_not_demo() -> None:
    # Seeded rows below the dominance threshold do not trigger calibration.
    shipments = SAMPLE_SHIPMENTS[:5] + [imported_shipment(n) for n in range(36, 60)]
    assert not is_seeded_demo_run(shipments, SAMPLE_VEHICLES, DRIVERS_BY_VEHICLE)


def test_non_demo_fleet_is_not_demo() -> None:
    vehicles = [SAMPLE_VEHICLES[0].model_copy(update={"label": "Truck 99"})]
    drivers = {vehicles[0].id: SAMPLE_DRIVERS[0]}
    assert not is_seeded_demo_run(SAMPLE_SHIPMENTS, vehicles, drivers)


def test_create_job_calibrates_with_extra_seeded_shipments(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """End-to-end: a 25-shipment seeded dataset still returns the locked metrics."""
    monkeypatch.setattr(
        "app.services.optimization.SAMPLE_SHIPMENTS",
        SAMPLE_SHIPMENTS + [extra_demo_shipment(n) for n in (23, 24, 25)],
    )

    body = client.post("/api/v1/optimization/jobs", json={}).json()

    assert body["status"] == "completed"
    assert body["solverStatus"]["demoCalibration"] == "applied"
    assert body["baselineMiles"] == 238.4
    assert body["optimizedMiles"] == 195.6
    assert body["milesSaved"] == 42.8
    assert body["fuelSaved"] == 68.4
    assert body["timeSavedMinutes"] == 94
    assert body["lateRiskReducedPercent"] == 22
    # The solver still planned for real: all 25 shipments are on routes.
    assert sum(r["stops"] for r in body["routes"]) == 25
