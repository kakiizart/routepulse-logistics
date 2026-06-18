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


def test_bad_token_rejected_on_data_route(client: TestClient) -> None:
    """When auth is enabled, a garbage JWT must be rejected on every data route, not just /auth/me."""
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

    try:
        # Invalid bearer token
        assert client.get(
            "/api/v1/drivers", headers={"Authorization": "Bearer not.a.jwt"}
        ).status_code == 401
        # Missing Authorization header entirely
        assert client.get("/api/v1/drivers").status_code == 401
        # Wrong scheme
        assert client.get(
            "/api/v1/shipments", headers={"Authorization": "Basic dXNlcjpwYXNz"}
        ).status_code == 401
    finally:
        _cfg.get_settings = old_get
        _auth_core.get_settings = old_get


def test_expired_token_returns_401(client: TestClient) -> None:
    """An expired JWT (valid signature, past exp) must be rejected with an informative detail."""
    import time

    import jwt as pyjwt

    import app.core.auth as _auth_core
    import app.core.config as _cfg

    original = _cfg.get_settings()
    _SECRET = "task-19-expired-token-test-secret"

    class _AuthOn:
        auth_enabled = True
        jwt_secret = _SECRET
        jwt_algorithm = "HS256"
        jwt_audience = "authenticated"
        service_account_key = ""
        dev_auth_user_id = original.dev_auth_user_id
        dev_auth_org_id = original.dev_auth_org_id
        dev_auth_role = original.dev_auth_role

    old_get = _cfg.get_settings
    _cfg.get_settings = lambda: _AuthOn()  # type: ignore[assignment]
    _auth_core.get_settings = lambda: _AuthOn()  # type: ignore[assignment]

    expired_token = pyjwt.encode(
        {"sub": "user-123", "exp": int(time.time()) - 3600, "aud": "authenticated"},
        _SECRET,
        algorithm="HS256",
    )

    try:
        response = client.get(
            "/api/v1/drivers", headers={"Authorization": f"Bearer {expired_token}"}
        )
        assert response.status_code == 401
        assert "expired" in response.json()["detail"].lower()
    finally:
        _cfg.get_settings = old_get
        _auth_core.get_settings = old_get


def test_service_account_key_bypasses_jwt(client: TestClient) -> None:
    """A caller presenting the service_account_key as a bearer token skips JWT verification."""
    import app.core.auth as _auth_core
    import app.core.config as _cfg

    original = _cfg.get_settings()
    _SA_KEY = "task-19-service-account-key-test-12345"

    class _AuthOnWithSA:
        auth_enabled = True
        jwt_secret = "irrelevant"
        jwt_algorithm = "HS256"
        jwt_audience = "authenticated"
        service_account_key = _SA_KEY
        dev_auth_user_id = original.dev_auth_user_id
        dev_auth_org_id = original.dev_auth_org_id
        dev_auth_role = original.dev_auth_role

    old_get = _cfg.get_settings
    _cfg.get_settings = lambda: _AuthOnWithSA()  # type: ignore[assignment]
    _auth_core.get_settings = lambda: _AuthOnWithSA()  # type: ignore[assignment]

    try:
        # SA key bypasses JWT — fixture data is returned (DB not required).
        response = client.get(
            "/api/v1/drivers", headers={"Authorization": f"Bearer {_SA_KEY}"}
        )
        assert response.status_code == 200
        # /auth/me confirms the principal is a service account.
        me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {_SA_KEY}"}).json()
        assert me["isServiceAccount"] is True
        assert me["role"] == "admin"
    finally:
        _cfg.get_settings = old_get
        _auth_core.get_settings = old_get
