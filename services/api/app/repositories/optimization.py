"""Optimization-job persistence: job rows + saving solved routes to Postgres."""

import json
import uuid
from datetime import date

import asyncpg

from app.db.postgres import postgres
from app.repositories.base import eastern, eastern_or_none, org_uuid, parse_uuid
from app.schemas import (
    OptimizationJob,
    OptimizationJobResult,
    OptimizationJobStatus,
    OptimizationRunResult,
)

_SELECT = """
select id, status, solver, requested_by, requested_at, started_at, completed_at,
       shipment_ids, vehicle_ids, route_ids, baseline_distance_mi, optimized_distance_mi,
       total_miles_saved, fuel_cost_saved_usd, runtime_ms, error_message, result_json
from optimization_jobs
"""


def _to_job(row: asyncpg.Record) -> OptimizationJob:
    result = None
    if row["status"] == "succeeded" and row["baseline_distance_mi"] is not None:
        result = OptimizationJobResult(
            route_ids=[str(rid) for rid in row["route_ids"]],
            baseline_distance_mi=float(row["baseline_distance_mi"]),
            optimized_distance_mi=float(row["optimized_distance_mi"]),
            total_miles_saved=float(row["total_miles_saved"]),
            fuel_cost_saved_usd=float(row["fuel_cost_saved_usd"]),
            runtime_ms=row["runtime_ms"],
        )
    result_json = None
    if row["result_json"] is not None:
        result_json = OptimizationRunResult.model_validate(json.loads(row["result_json"]))
    return OptimizationJob(
        id=str(row["id"]),
        status=OptimizationJobStatus(row["status"]),
        solver=row["solver"],
        requested_by=str(row["requested_by"]),
        requested_at=eastern(row["requested_at"]),
        started_at=eastern_or_none(row["started_at"]),
        completed_at=eastern_or_none(row["completed_at"]),
        shipment_ids=[str(sid) for sid in row["shipment_ids"]],
        vehicle_ids=[str(vid) for vid in row["vehicle_ids"]],
        result=result,
        result_json=result_json,
        error_message=row["error_message"],
    )


async def list_jobs(org_id: str | None) -> list[OptimizationJob]:
    rows = await postgres.fetch(
        _SELECT
        + "where ($1::uuid is null or organization_id = $1::uuid) order by requested_at desc",
        org_uuid(org_id),
    )
    return [_to_job(row) for row in rows]


async def get_job(job_id: str, org_id: str | None) -> OptimizationJob | None:
    key = parse_uuid(job_id)
    if key is None:
        return None
    org = org_uuid(org_id)
    rows = await postgres.fetch(
        _SELECT + "where id = $1 and ($2::uuid is null or organization_id = $2::uuid)",
        key,
        org,
    )
    return _to_job(rows[0]) if rows else None


async def demo_dispatcher_id() -> uuid.UUID:
    """Requested-by for solver runs until real auth lands: the seeded dispatcher."""
    value: uuid.UUID | None = await postgres.fetchval(
        "select id from users where role = 'dispatcher' order by email limit 1"
    )
    if value is None:
        value = await postgres.fetchval("select id from users order by email limit 1")
    if value is None:
        raise RuntimeError("No users seeded; cannot attribute the optimization job.")
    return value


async def create_job(
    requested_by: uuid.UUID,
    org_id: str | None,
    shipment_ids: list[str],
    vehicle_ids: list[str],
) -> str:
    job_id: uuid.UUID = await postgres.fetchval(
        """
        insert into optimization_jobs
          (status, requested_by, started_at, shipment_ids, vehicle_ids, organization_id)
        values ('running', $1, now(), $2, $3, $4)
        returning id
        """,
        requested_by,
        [uuid.UUID(s) for s in shipment_ids],
        [uuid.UUID(v) for v in vehicle_ids],
        org_uuid(org_id),
    )
    return str(job_id)


async def complete_job(job_id: str, result: OptimizationRunResult, runtime_ms: int) -> None:
    await postgres.execute(
        """
        update optimization_jobs
        set status = 'succeeded', completed_at = now(),
            baseline_distance_mi = $2, optimized_distance_mi = $3, total_miles_saved = $4,
            fuel_cost_saved_usd = $5, runtime_ms = $6, result_json = $7::jsonb
        where id = $1
        """,
        uuid.UUID(job_id),
        result.baseline_miles,
        result.optimized_miles,
        result.miles_saved,
        result.fuel_saved,
        runtime_ms,
        result.model_dump_json(by_alias=True),
    )


async def fail_job(job_id: str, error_message: str) -> None:
    await postgres.execute(
        """
        update optimization_jobs
        set status = 'failed', completed_at = now(), error_message = $2
        where id = $1
        """,
        uuid.UUID(job_id),
        error_message,
    )


async def existing_route_codes(route_ids: list[str], org_id: str | None) -> list[str]:
    org = org_uuid(org_id)
    rows = await postgres.fetch(
        "select code from routes"
        " where id = any($1) and ($2::uuid is null or organization_id = $2::uuid)"
        " order by code",
        [uuid.UUID(r) for r in route_ids],
        org,
    )
    return [row["code"] for row in rows]


async def used_route_codes(org_id: str | None) -> set[str]:
    org = org_uuid(org_id)
    rows = await postgres.fetch(
        "select code from routes"
        " where ($1::uuid is null or organization_id = $1::uuid)",
        org,
    )
    return {row["code"] for row in rows}


async def save_routes(
    job_id: str,
    result: OptimizationRunResult,
    route_codes: list[str],
    route_date: date,
    org_id: str | None,
) -> tuple[list[str], int]:
    """Insert routes + route_stops for a solved job and mark shipments assigned.

    Runs in one transaction; returns (route_ids, shipments_assigned).
    """
    org = org_uuid(org_id)
    route_ids: list[uuid.UUID] = []
    shipments_assigned = 0

    async with postgres.pool.acquire() as conn, conn.transaction():
        for route, code in zip(result.routes, route_codes, strict=True):
            share = route.total_miles / result.optimized_miles if result.optimized_miles else 0.0
            route_id: uuid.UUID = await conn.fetchval(
                """
                insert into routes
                  (code, route_date, driver_id, vehicle_id, status, baseline_distance_mi,
                   total_distance_mi, estimated_duration_minutes, start_time, end_time,
                   organization_id)
                values ($1, $2, $3, $4, 'optimized', $5, $6, $7, $8, $9, $10)
                returning id
                """,
                code,
                route_date,
                uuid.UUID(route.driver_id),
                uuid.UUID(route.vehicle_id),
                round(result.baseline_miles * share, 1),
                round(route.total_miles, 1),
                route.duration_minutes,
                route.start_time,
                route.end_time,
                org,
            )
            route_ids.append(route_id)

            for stop in route.stop_sequence:
                await conn.execute(
                    """
                    insert into route_stops
                      (route_id, shipment_id, sequence, eta, distance_from_previous_mi)
                    values ($1, $2, $3, $4, $5)
                    """,
                    route_id,
                    uuid.UUID(stop.shipment_id),
                    stop.stop_order,
                    stop.eta,
                    round(stop.distance_from_previous_mi, 1),
                )

            assigned: str = await conn.execute(
                """
                update shipments set status = 'assigned'
                where id = any($1) and status = 'pending'
                """,
                [uuid.UUID(s.shipment_id) for s in route.stop_sequence],
            )
            shipments_assigned += int(assigned.split()[-1])

        await conn.execute(
            "update optimization_jobs set route_ids = $2 where id = $1",
            uuid.UUID(job_id),
            route_ids,
        )

    return [str(rid) for rid in route_ids], shipments_assigned
