"""Auth endpoints (demo implementation)."""

from fastapi.testclient import TestClient


def test_login_known_user(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "alex.rivera@routepulse.example", "password": "anything"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["tokenType"] == "bearer"
    assert body["accessToken"]
    assert body["user"]["role"] == "dispatcher"


def test_login_unknown_user(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "x"},
    )

    assert response.status_code == 401


def test_me(client: TestClient) -> None:
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 200
    assert response.json()["email"] == "alex.rivera@routepulse.example"
