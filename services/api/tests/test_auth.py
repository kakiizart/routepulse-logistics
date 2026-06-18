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


def test_me_returns_principal(client: TestClient) -> None:
    # AUTH_ENABLED=false (pinned in conftest) returns the dev principal.
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "dispatcher"
    assert data["orgId"] == "c0000000-0000-4000-a000-000000000001"
    assert data["isServiceAccount"] is False


def test_me_requires_auth_when_enabled(client: TestClient) -> None:
    # Temporarily enable auth to verify the 401 path.  We monkey-patch the
    # cached settings rather than mutating os.environ (which can't be read by
    # an already-cached Settings instance).
    from app.core import auth as auth_module
    from app.core.config import get_settings

    original = get_settings()

    class _AuthOn:
        auth_enabled = True
        jwt_secret = "not-a-real-secret"
        jwt_algorithm = "HS256"
        jwt_audience = "authenticated"
        service_account_key = ""
        dev_auth_user_id = original.dev_auth_user_id
        dev_auth_org_id = original.dev_auth_org_id
        dev_auth_role = original.dev_auth_role

    import app.core.auth as _auth_core
    import app.core.config as _cfg

    old_get = _cfg.get_settings
    _cfg.get_settings = lambda: _AuthOn()  # type: ignore[assignment]
    _auth_core.get_settings = lambda: _AuthOn()  # type: ignore[assignment]

    try:
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401
    finally:
        _cfg.get_settings = old_get
        _auth_core.get_settings = old_get
