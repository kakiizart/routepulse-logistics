"""Row Level Security tests against the real seeded Postgres.

These exercise the DEFENSE-IN-DEPTH layer (supabase/migrations/0003–0005) by
connecting as the database `authenticated` / `anon` roles and injecting JWT
claims the way Supabase/PostgREST would — `set local role …` plus
`set_config('request.jwt.claims', …)` — then asserting the role matrix and
tenant isolation hold at the database level, independent of the API.

Skipped automatically when the local database (infra/docker-compose.yml) is not
running, not seeded, or predates the RLS migrations. Everything runs inside one
transaction per test that is always rolled back, so the seeded demo data is
never mutated.
"""

from __future__ import annotations

import asyncio
import contextlib
import json
from collections.abc import Awaitable, Callable

import asyncpg
import pytest

from app.core.config import get_settings

_DSN = get_settings().database_url

# --- Seeded Org A (Erie Logistics Demo) ids, from supabase/seed.sql -----------
ORG_A = "c0000000-0000-4000-a000-000000000001"
ADMIN_A = "10000000-0000-4000-a000-000000000001"
DISPATCHER_A = "10000000-0000-4000-a000-000000000002"
DRIVER_A_USER = "10000000-0000-4000-a000-000000000011"  # Marcus Johnson (ERP-104)
DRIVER_A_ID = "20000000-0000-4000-a000-000000000001"
DRIVER_A2_ID = "20000000-0000-4000-a000-000000000002"  # Sarah Chen (ERP-112)
ROUTE_A_MARCUS = "60000000-0000-4000-a000-000000000104"
STOP_A_MARCUS = "70000000-0000-4000-a000-000000010401"  # ERP-104 stop 1
STOP_A_SARAH = "70000000-0000-4000-a000-000000011201"  # ERP-112 stop 1 (not Marcus)
SHIPMENT_A_MARCUS = "50000000-0000-4000-a000-000000000023"  # on ERP-104
SHIPMENT_A_SARAH = "50000000-0000-4000-a000-000000000006"  # on ERP-112 only

# --- Transient Org B + extra Org A actors, created per test and rolled back ----
ORG_B = "c0000000-0000-4000-a000-0000000000b2"
DISPATCHER_B_USER = "10000000-0000-4000-a000-0000000000b1"
DRIVER_B_USER = "10000000-0000-4000-a000-0000000000b2"
SUSPENDED_A_USER = "10000000-0000-4000-a000-0000000000a9"  # suspended dispatcher in Org A
VEHICLE_B = "30000000-0000-4000-a000-0000000000b1"
DRIVER_B_ID = "20000000-0000-4000-a000-0000000000b1"
CUSTOMER_B = "40000000-0000-4000-a000-0000000000b1"
SHIPMENT_B = "50000000-0000-4000-a000-0000000000b1"
ROUTE_B = "60000000-0000-4000-a000-0000000000b1"
STOP_B = "70000000-0000-4000-a000-0000000000b1"
LOCATION_B = "80000000-0000-4000-a000-0000000000b1"


def _db_ready() -> bool:
    """True only when Postgres is reachable, seeded, AND carries RLS policies."""

    async def probe() -> bool:
        try:
            conn = await asyncio.wait_for(asyncpg.connect(_DSN), timeout=2.0)
        except Exception:  # noqa: BLE001 — unreachable counts as "not ready"
            return False
        try:
            drivers: int = await conn.fetchval("select count(*) from drivers")
            policies: int = await conn.fetchval(
                "select count(*) from pg_policies where schemaname = 'public'"
            )
            return drivers > 0 and policies > 0
        except Exception:  # noqa: BLE001 — missing schema/policies => not ready
            return False
        finally:
            await conn.close()

    return asyncio.run(probe())


pytestmark = pytest.mark.skipif(
    not _db_ready(), reason="Local Postgres not running, not seeded, or missing RLS policies"
)


# ---------------------------------------------------------------------------
# Harness: one rolled-back transaction per test, with role/claims switching
# ---------------------------------------------------------------------------


async def _as(conn: asyncpg.Connection, role: str, sub: str | None = None) -> None:
    """Assume a database role and present JWT claims, Supabase/PostgREST style."""
    await conn.execute(f"set local role {role}")
    claims = "" if sub is None else json.dumps({"sub": sub, "role": role})
    await conn.execute("select set_config('request.jwt.claims', $1, true)", claims)


async def _reset(conn: asyncpg.Connection) -> None:
    await conn.execute("reset role")
    await conn.execute("select set_config('request.jwt.claims', '', true)")


async def _seed_org_b(conn: asyncpg.Connection) -> None:
    """Create a second tenant (Org B) plus a suspended Org A actor, as owner."""
    await conn.execute(
        "insert into organizations (id, name, slug, status) values "
        "($1, 'Org B Logistics', 'org-b-logistics', 'active')",
        ORG_B,
    )
    # auth.users + public.users mirrors (drivers.user_id -> public.users; share uuid).
    for uid, email, role in (
        (DISPATCHER_B_USER, "dispatcher.b@orgb.example", "dispatcher"),
        (DRIVER_B_USER, "driver.b@orgb.example", "driver"),
        (SUSPENDED_A_USER, "suspended.a@orga.example", "dispatcher"),
    ):
        await conn.execute("insert into auth.users (id, email) values ($1, $2)", uid, email)
        await conn.execute(
            "insert into users (id, email, full_name, role) values ($1, $2, $3, $4)",
            uid,
            email,
            email.split("@")[0],
            role,
        )
    await conn.execute(
        "insert into organization_memberships (organization_id, user_id, role, status) values "
        "($1, $2, 'dispatcher', 'active'),"
        "($1, $3, 'driver', 'active'),"
        "($4, $5, 'dispatcher', 'suspended')",
        ORG_B,
        DISPATCHER_B_USER,
        DRIVER_B_USER,
        ORG_A,
        SUSPENDED_A_USER,
    )
    await conn.execute(
        "insert into vehicles (id, organization_id, label, type, make, model, year, "
        "capacity_parcels, capacity_weight_lb, fuel_economy_mpg, status) values "
        "($1, $2, 'B-Truck 01', 'cargo_van', 'Ford', 'Transit', 2022, 80, 3500, 18, 'active')",
        VEHICLE_B,
        ORG_B,
    )
    await conn.execute(
        "insert into drivers (id, organization_id, user_id, full_name, email, phone, status, "
        "vehicle_id, hired_on) values "
        "($1, $2, $3, 'Driver B', 'driver.b@orgb.example', '+1-000-000-0000', 'on_route', $4, "
        "'2024-01-01')",
        DRIVER_B_ID,
        ORG_B,
        DRIVER_B_USER,
        VEHICLE_B,
    )
    await conn.execute(
        "insert into customers (id, organization_id, name, address_line1, city, state, "
        "postal_code, latitude, longitude, contact_phone) values "
        "($1, $2, 'Org B Customer', '1 B St', 'Buffalo', 'NY', '14201', 42.9, -78.8, "
        "'+1-000-000-0001')",
        CUSTOMER_B,
        ORG_B,
    )
    await conn.execute(
        "insert into shipments (id, organization_id, tracking_number, customer_id, parcels, "
        "weight_lb, window_start, window_end) values "
        "($1, $2, 'RPL-B-0001', $3, 1, 10, '2026-06-08 09:00:00-04', '2026-06-08 12:00:00-04')",
        SHIPMENT_B,
        ORG_B,
        CUSTOMER_B,
    )
    await conn.execute(
        "insert into routes (id, organization_id, code, route_date, driver_id, vehicle_id, "
        "status) values ($1, $2, 'ORGB-001', '2026-06-08', $3, $4, 'in_progress')",
        ROUTE_B,
        ORG_B,
        DRIVER_B_ID,
        VEHICLE_B,
    )
    await conn.execute(
        "insert into route_stops (id, route_id, shipment_id, sequence) values ($1, $2, $3, 1)",
        STOP_B,
        ROUTE_B,
        SHIPMENT_B,
    )
    await conn.execute(
        "insert into driver_locations (id, organization_id, driver_id, route_id, latitude, "
        "longitude, heading_deg, recorded_at) values "
        "($1, $2, $3, $4, 42.9, -78.8, 90, '2026-06-08 10:00:00-04')",
        LOCATION_B,
        ORG_B,
        DRIVER_B_ID,
        ROUTE_B,
    )


def _run(body: Callable[[asyncpg.Connection], Awaitable[None]]) -> None:
    """Connect, seed Org B, run `body`, then ALWAYS roll back and disconnect."""

    async def runner() -> None:
        conn = await asyncpg.connect(_DSN)
        tr = conn.transaction()
        await tr.start()
        try:
            await _seed_org_b(conn)
            await body(conn)
        finally:
            with contextlib.suppress(Exception):
                await tr.rollback()
            await conn.close()

    asyncio.run(runner())


# ---------------------------------------------------------------------------
# Cross-tenant isolation
# ---------------------------------------------------------------------------


def test_dispatcher_a_cannot_read_org_b_drivers() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DISPATCHER_A)
        rows = await conn.fetch("select organization_id from drivers")
        await _reset(conn)
        orgs = {str(r["organization_id"]) for r in rows}
        assert orgs == {ORG_A}  # only its own tenant — Org B is invisible
        assert len(rows) == 5

    _run(body)


def test_dispatcher_a_cannot_read_org_b_shipments() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DISPATCHER_A)
        orgs = {
            str(r["organization_id"])
            for r in await conn.fetch("select organization_id from shipments")
        }
        await _reset(conn)
        assert ORG_B not in orgs
        assert orgs == {ORG_A}

    _run(body)


def test_dispatcher_b_only_sees_org_b() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DISPATCHER_B_USER)
        rows = await conn.fetch("select organization_id from drivers")
        await _reset(conn)
        assert {str(r["organization_id"]) for r in rows} == {ORG_B}

    _run(body)


# ---------------------------------------------------------------------------
# Driver scoping
# ---------------------------------------------------------------------------


def test_driver_a_reads_only_own_route() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        codes = {r["code"] for r in await conn.fetch("select code from routes")}
        await _reset(conn)
        assert codes == {"ERP-104"}  # own route only — not ERP-112 or Org B's

    _run(body)


def test_driver_a_reads_assigned_shipment_not_others() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        ids = {str(r["id"]) for r in await conn.fetch("select id from shipments")}
        await _reset(conn)
        assert SHIPMENT_A_MARCUS in ids
        assert SHIPMENT_A_SARAH not in ids  # on another driver's route
        assert SHIPMENT_B not in ids  # other tenant

    _run(body)


def test_driver_a_cannot_read_other_driver_locations() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        driver_ids = {
            str(r["driver_id"])
            for r in await conn.fetch("select driver_id from driver_locations")
        }
        await _reset(conn)
        assert driver_ids <= {DRIVER_A_ID}  # only own pings
        assert DRIVER_A2_ID not in driver_ids  # not a peer in the same org
        assert DRIVER_B_ID not in driver_ids  # not another tenant's driver

    _run(body)


def test_driver_a_can_update_own_stop() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        status = await conn.execute(
            "update route_stops set delivery_status = 'arrived', arrived_at = now() "
            "where id = $1",
            STOP_A_MARCUS,
        )
        await _reset(conn)
        assert status == "UPDATE 1"

    _run(body)


def test_driver_a_cannot_update_unassigned_stop() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        # Sarah's stop is invisible to Marcus, so the UPDATE matches zero rows.
        status = await conn.execute(
            "update route_stops set delivery_status = 'arrived' where id = $1",
            STOP_A_SARAH,
        )
        await _reset(conn)
        assert status == "UPDATE 0"

    _run(body)


def test_driver_a_can_insert_own_location() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        status = await conn.execute(
            "insert into driver_locations (organization_id, driver_id, latitude, longitude, "
            "heading_deg, recorded_at) values ($1, $2, 42.1, -80.1, 90, now())",
            ORG_A,
            DRIVER_A_ID,
        )
        await _reset(conn)
        assert status == "INSERT 0 1"

    _run(body)


def test_driver_a_cannot_spoof_location_as_other_driver() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        with pytest.raises(asyncpg.PostgresError):
            await conn.execute(
                "insert into driver_locations (organization_id, driver_id, latitude, longitude, "
                "heading_deg, recorded_at) values ($1, $2, 42.1, -80.1, 90, now())",
                ORG_A,
                DRIVER_A2_ID,  # not the authenticated driver -> WITH CHECK fails
            )

    _run(body)


# ---------------------------------------------------------------------------
# Privilege boundaries
# ---------------------------------------------------------------------------


def test_driver_cannot_run_optimization() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        # No driver policy on optimization_jobs -> read is empty, insert is denied.
        assert await conn.fetch("select id from optimization_jobs") == []
        with pytest.raises(asyncpg.PostgresError):
            await conn.execute(
                "insert into optimization_jobs (organization_id, requested_by) values ($1, $2)",
                ORG_A,
                DRIVER_A_USER,
            )

    _run(body)


def test_driver_cannot_import_shipments() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DRIVER_A_USER)
        with pytest.raises(asyncpg.PostgresError):
            await conn.execute(
                "insert into shipments (organization_id, tracking_number, customer_id, parcels, "
                "weight_lb, window_start, window_end) values "
                "($1, 'RPL-HACK-1', $2, 1, 5, '2026-06-08 09:00:00-04', "
                "'2026-06-08 12:00:00-04')",
                ORG_A,
                SHIPMENT_A_MARCUS,  # any customer id; the INSERT is denied before FK checks
            )

    _run(body)


def test_dispatcher_cannot_forge_foreign_org_on_insert() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DISPATCHER_A)
        with pytest.raises(asyncpg.PostgresError):
            await conn.execute(
                "insert into drivers (organization_id, full_name, email, phone, hired_on) "
                "values ($1, 'Mole', 'mole@orgb.example', '+1-000-000-0002', '2024-01-01')",
                ORG_B,  # dispatcher of A cannot create a row in B
            )

    _run(body)


def test_dispatcher_cannot_move_row_to_foreign_org() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", DISPATCHER_A)
        with pytest.raises(asyncpg.PostgresError):
            await conn.execute(
                "update drivers set organization_id = $1 where id = $2",
                ORG_B,  # WITH CHECK on the new row rejects the tenant move
                DRIVER_A_ID,
            )

    _run(body)


# ---------------------------------------------------------------------------
# Suspended + anonymous
# ---------------------------------------------------------------------------


def test_suspended_membership_is_denied() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", SUSPENDED_A_USER)
        rows = await conn.fetch("select id from drivers")
        await _reset(conn)
        assert rows == []  # suspended membership => no org access

    _run(body)


def test_anonymous_is_denied() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "anon")
        assert await conn.fetch("select id from drivers") == []
        assert await conn.fetch("select id from shipments") == []
        assert await conn.fetch("select id from routes") == []
        await _reset(conn)

    _run(body)


# ---------------------------------------------------------------------------
# Admin
# ---------------------------------------------------------------------------


def test_admin_reads_org_memberships() -> None:
    async def body(conn: asyncpg.Connection) -> None:
        await _as(conn, "authenticated", ADMIN_A)
        orgs = {
            str(r["organization_id"])
            for r in await conn.fetch("select organization_id from organization_memberships")
        }
        await _reset(conn)
        assert ORG_A in orgs  # admin sees its own org's roster
        assert ORG_B not in orgs  # but never another tenant's

    _run(body)
