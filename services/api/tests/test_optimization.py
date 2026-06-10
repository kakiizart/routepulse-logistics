"""Optimization-job endpoints."""

from fastapi.testclient import TestClient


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


def test_get_job(client: TestClient) -> None:
    response = client.get("/api/v1/optimization/jobs/opt-2026-0608-morning")

    assert response.status_code == 200
    assert response.json()["solver"] == "google-or-tools"


def test_create_job_not_implemented(client: TestClient) -> None:
    assert client.post("/api/v1/optimization/jobs").status_code == 501
