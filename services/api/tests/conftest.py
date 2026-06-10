"""Shared test fixtures.

Endpoint tests assert fixture data, so the app under test must not connect to a
developer's running Postgres/Redis — the env pins below force fixture mode and
must be set before the app (and its cached Settings) is imported.
DB-backed reads are covered separately in tests/test_db_integration.py.
"""

import os

os.environ["DATABASE_ENABLED"] = "false"
os.environ["REDIS_ENABLED"] = "false"

from collections.abc import Iterator  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client
