"""Repository tests against the real seeded Postgres.

Skipped automatically when the local database (infra/docker-compose.yml) is not
running. Expectations follow supabase/seed.sql — note the seed is richer than
the shared fixtures (35 shipments, ERP-104 with 18 stops).
"""

import asyncio
from collections.abc import Awaitable, Callable
from typing import TypeVar

import pytest

from app.db.postgres import postgres
from app.repositories import analytics as analytics_repo
from app.repositories import drivers as drivers_repo
from app.repositories import routes as routes_repo
from app.repositories import shipments as shipments_repo
from app.repositories import vehicles as vehicles_repo
from app.schemas import DeliveryPriority, DriverStatus

# Erie Logistics Demo org from supabase/seed.sql
_ORG_A = "c0000000-0000-4000-a000-000000000001"

T = TypeVar("T")


def run_with_db(query: Callable[[], Awaitable[T]]) -> T:
    """Connect → run → disconnect inside one event loop (asyncio.run per test)."""

    async def runner() -> T:
        if not await postgres.connect():
            pytest.skip("Postgres is not reachable")
        try:
            return await query()
        finally:
            await postgres.disconnect()

    return asyncio.run(runner())


def _db_ready() -> bool:
    async def probe() -> bool:
        if not await postgres.connect():
            return False
        try:
            count: int = await postgres.fetchval("select count(*) from drivers")
            return count > 0
        except Exception:  # noqa: BLE001 — schema/seed missing counts as not ready
            return False
        finally:
            await postgres.disconnect()

    return asyncio.run(probe())


pytestmark = pytest.mark.skipif(not _db_ready(), reason="Local Postgres not running or not seeded")


def test_list_drivers_from_db() -> None:
    drivers = run_with_db(lambda: drivers_repo.list_drivers(_ORG_A))

    assert len(drivers) == 5
    assert drivers[0].full_name == "Marcus Johnson"
    assert drivers[0].status == DriverStatus.ON_ROUTE
    assert drivers[0].vehicle_id is not None


def test_filter_drivers_by_status_from_db() -> None:
    drivers = run_with_db(lambda: drivers_repo.list_drivers(_ORG_A, status=DriverStatus.AVAILABLE))

    assert [d.full_name for d in drivers] == ["James Carter"]


def test_list_vehicles_from_db() -> None:
    vehicles = run_with_db(lambda: vehicles_repo.list_vehicles(_ORG_A))

    assert [v.label for v in vehicles] == [
        "Truck 04",
        "Truck 12",
        "Truck 18",
        "Truck 21",
        "Truck 27",
    ]
    assert all(v.active for v in vehicles)


def test_list_shipments_from_db() -> None:
    shipments = run_with_db(lambda: shipments_repo.list_shipments(_ORG_A))

    assert len(shipments) == 35  # 22 shared + 13 ERP-104 fill stops
    assert shipments[0].tracking_number == "RPL-2026-0001"
    # The locked Stop-7 demo values
    assert shipments[0].parcels == 4
    assert shipments[0].weight_lb == 86.0
    assert shipments[0].window_start.isoformat() == "2026-06-08T11:00:00-04:00"


def test_filter_shipments_from_db() -> None:
    critical = run_with_db(
        lambda: shipments_repo.list_shipments(_ORG_A, priority=DeliveryPriority.CRITICAL)
    )

    assert {s.tracking_number for s in critical} == {"RPL-2026-0007", "RPL-2026-0010"}


def test_routes_with_stops_from_db() -> None:
    routes = run_with_db(lambda: routes_repo.list_routes(_ORG_A))

    # Saving an optimization run adds routes, so assert the seeded set is
    # present rather than that it is the entire table.
    codes = [r.code for r in routes]
    assert {"ERP-104", "ERP-112", "ERP-118", "ERP-121", "ERP-127"} <= set(codes)
    erp104 = next(r for r in routes if r.code == "ERP-104")
    assert erp104.total_distance_mi == 40.2
    assert len(erp104.stops) == 18
    assert [s.sequence for s in erp104.stops] == list(range(1, 19))
    completed = [s for s in erp104.stops if s.completed_at_iso is not None]
    assert len(completed) == 6
    # Stop 7 (Bayfront Medical Supply) is en route with the locked ETA
    stop7 = erp104.stops[6]
    assert stop7.eta_iso.isoformat() == "2026-06-08T11:18:00-04:00"
    assert stop7.completed_at_iso is None


def test_get_route_by_id_from_db() -> None:
    route = run_with_db(
        lambda: routes_repo.get_route("60000000-0000-4000-a000-000000000104", _ORG_A)
    )

    assert route is not None
    assert route.code == "ERP-104"


def test_get_route_invalid_id_returns_none() -> None:
    route = run_with_db(lambda: routes_repo.get_route("not-a-uuid", _ORG_A))

    assert route is None


def test_daily_kpi_snapshot_from_db() -> None:
    snapshot = run_with_db(lambda: analytics_repo.get_daily_kpi_snapshot(_ORG_A))

    assert snapshot is not None
    assert snapshot.values["deliveriesToday"] == 124
    assert snapshot.values["onTimeDeliveryPct"] == 92.6
    assert snapshot.values["milesSaved"] == 42.8
    assert snapshot.values["fuelCostSavedUsd"] == 68.4
    assert snapshot.ranges == {"onTimeDeliveryPct": "91–94%"}
