"""Optimization-job endpoints (fixture mode: the 22-shipment seeded Erie day)."""

from fastapi.testclient import TestClient

from app.db.fixtures import SAMPLE_KPI_SNAPSHOT, SAMPLE_OPTIMIZATION_JOBS

EXPECTED_SOLVER_STATUS = {
    "distanceMatrix": "generated",
    "timeWindowConstraints": "applied",
    "capacityConstraints": "applied",
    "optimizationStatus": "completed",
    "demoCalibration": "off",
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
    assert job["result"]["totalMilesSaved"] == 52.7
    assert job["result"]["fuelCostSavedUsd"] == 84.32
    assert len(job["shipmentIds"]) == 22


def test_get_seeded_job(client: TestClient) -> None:
    response = client.get("/api/v1/optimization/jobs/opt-2026-0608-morning")

    assert response.status_code == 200
    assert response.json()["solver"] == "google-or-tools"


def test_create_job_reports_real_solver_totals(client: TestClient) -> None:
    response = client.post("/api/v1/optimization/jobs", json={})

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["solver"] == "Google OR-Tools"
    assert body["jobId"]
    assert body["solverStatus"] == EXPECTED_SOLVER_STATUS
    assert body["unassignedShipmentIds"] == []

    # Totals are the solver's own: no pinned display targets.
    assert 0 < body["optimizedMiles"] <= body["baselineMiles"]
    assert body["milesSaved"] == round(body["baselineMiles"] - body["optimizedMiles"], 1)
    assert body["fuelSaved"] == round(body["milesSaved"] * 1.60, 2)
    assert abs(sum(r["totalMiles"] for r in body["routes"]) - body["optimizedMiles"]) < 0.5


def test_fixture_numbers_match_a_fresh_solver_run(client: TestClient) -> None:
    """The bundled KPI snapshot and morning job must agree with what the solver
    actually produces for the 22 fixture shipments, so every screen shows the
    same numbers. If the solver or fixtures change, update both fixtures."""
    body = client.post("/api/v1/optimization/jobs", json={}).json()

    kpis = SAMPLE_KPI_SNAPSHOT.values
    assert kpis["milesSaved"] == body["milesSaved"]
    assert kpis["fuelCostSavedUsd"] == body["fuelSaved"]
    assert kpis["lateRiskReductionPct"] == body["lateRiskReducedPercent"]
    assert kpis["deliveriesToday"] == sum(r["stops"] for r in body["routes"]) == 22

    morning = SAMPLE_OPTIMIZATION_JOBS[0].result
    assert morning is not None
    assert morning.baseline_distance_mi == body["baselineMiles"]
    assert morning.optimized_distance_mi == body["optimizedMiles"]
    assert morning.total_miles_saved == body["milesSaved"]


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
    assert job["resultJson"]["optimizedMiles"] > 0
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
