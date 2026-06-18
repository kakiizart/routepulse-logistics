"""Smoke tests for /health and /health/live."""

from fastapi.testclient import TestClient


def test_health_ok(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "routepulse-api"
    assert "version" in body
    assert "environment" in body
    assert "database" in body
    assert "redis" in body


def test_liveness_ok(client: TestClient) -> None:
    response = client.get("/health/live")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
