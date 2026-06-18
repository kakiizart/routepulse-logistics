"""Shared test fixtures.

Endpoint tests assert fixture data, so the app under test must not connect to a
developer's running Postgres/Redis — the env pins below force fixture mode and
must be set before the app (and its cached Settings) is imported.
DB-backed reads are covered separately in tests/test_db_integration.py.
"""

import os

os.environ["DATABASE_ENABLED"] = "false"
os.environ["REDIS_ENABLED"] = "false"
# Skip JWT verification in unit tests; get_principal returns the dev principal.
os.environ["AUTH_ENABLED"] = "false"

from collections.abc import Iterator  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.auth import Principal, get_principal  # noqa: E402
from app.main import app  # noqa: E402
from app.schemas.enums import UserRole  # noqa: E402


@pytest.fixture(scope="session")
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def driver_client() -> Iterator[TestClient]:
    """TestClient with a driver principal (Marcus Johnson, drv-marcus-johnson).

    Use for endpoints that require the driver role — stop actions, location POST.
    """
    principal = Principal(
        user_id="10000000-0000-4000-a000-000000000011",
        org_id="c0000000-0000-4000-a000-000000000001",
        role=UserRole.DRIVER,
        driver_id="drv-marcus-johnson",
    )
    app.dependency_overrides[get_principal] = lambda: principal
    with TestClient(app) as c:
        yield c
    del app.dependency_overrides[get_principal]
