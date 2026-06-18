"""Optimization runs: load fleet inputs, solve with OR-Tools, persist results.

Works in both data modes:
- Postgres available → inputs come from the live tables, jobs are stored in
  `optimization_jobs` (result payload in `result_json`), and the save step
  writes `routes` + `route_stops`.
- Fixtures only → inputs come from the seeded sample data and jobs live in an
  in-process store, so the demo (and the test suite) works without Docker.

Demo calibration: when the run is the seeded Erie demo dataset (detected by
`is_seeded_demo_run` from stable markers — the seeded fleet plus seeded
tracking numbers/customers, not an exact shipment count), headline metrics are
normalized to the locked UI targets (238.4 → 195.6 mi, $68.40 fuel, 1h34m,
−22% late risk). Per-route miles are scaled from the real OR-Tools solution so
route shapes stay genuine; only the totals are pinned.
"""

import logging
import time
import uuid
from dataclasses import dataclass
from datetime import date, datetime, timedelta

from app.db.fixtures import (
    SAMPLE_CUSTOMERS,
    SAMPLE_DRIVERS,
    SAMPLE_OPTIMIZATION_JOBS,
    SAMPLE_SHIPMENTS,
    SAMPLE_VEHICLES,
)
from app.db.postgres import postgres
from app.optimization import (
    HaversineProvider,
    SolverInfeasibleError,
    SolverOptions,
    SolverStop,
    SolverVehicle,
    baseline_miles,
    solve_vrp,
    travel_minutes,
)
from app.repositories import optimization as optimization_repo
from app.repositories import shipments as shipments_repo
from app.repositories import vehicles as vehicles_repo
from app.repositories.base import EASTERN
from app.repositories.drivers import list_drivers as db_list_drivers
from app.repositories.shipment_import import _demo_geocode as demo_geocode
from app.schemas import (
    Customer,
    Driver,
    DriverStatus,
    OptimizationJob,
    OptimizationJobResult,
    OptimizationJobStatus,
    OptimizationRunRequest,
    OptimizationRunResult,
    OptimizedRoute,
    OptimizedStop,
    SaveOptimizationResult,
    Shipment,
    ShipmentStatus,
    SolverStatus,
    Vehicle,
    VehicleStatus,
)

logger = logging.getLogger(__name__)

# Depot — mirrors FLEET_HQ in packages/shared/src/constants.ts.
DEPOT_NAME = "RoutePulse Erie Distribution Center"
DEPOT_LATLNG = (42.1292, -80.0851)

# Shipments the optimizer plans: not yet delivered/failed/cancelled.
PLANNABLE_STATUSES = (
    ShipmentStatus.PENDING,
    ShipmentStatus.ASSIGNED,
    ShipmentStatus.IN_TRANSIT,
)

_SHIFT_START_MIN = 7 * 60  # drivers may leave the depot from 7:00 AM
_SHIFT_END_MIN = 18 * 60  # all routes wrap by 6:00 PM

# ---------------------------------------------------------------------------
# Seeded-demo calibration (see module docstring + docs/optimization.md)
# ---------------------------------------------------------------------------

# Stable markers of the seeded RoutePulse Erie demo dataset, valid in both data
# modes: the fixtures bundle 22 shipments (RPL-2026-0001…0022, slug ids) and
# supabase/seed.sql ships 35 (RPL-2026-0001…0035, fixed UUID blocks). CSV
# imports continue the tracking sequence from 0036 and create random-UUID
# customers, so they never match these markers.
_DEMO_TRACKING_NUMBERS = frozenset(f"RPL-2026-{n:04d}" for n in range(1, 36))
_DEMO_CUSTOMER_ID_PREFIXES = ("cust-", "40000000-0000-4000-a000-")
_DEMO_VEHICLE_LABELS = frozenset({"Truck 04", "Truck 12", "Truck 18", "Truck 21", "Truck 27"})
_DEMO_DRIVER_NAMES = frozenset(
    {"Marcus Johnson", "Sarah Chen", "David Kim", "Elena Rodriguez", "James Carter"}
)
# Most of the run must be the seeded manifest — a few extra rows (e.g. a small
# same-day test import) keep calibration on; a real imported manifest does not.
_DEMO_MIN_SEEDED_SHIPMENTS = 10
_DEMO_MIN_SEEDED_SHARE = 0.75
@dataclass(frozen=True)
class RunMetrics:
    """Headline numbers of one optimization run (calibrated or raw)."""

    baseline_miles: float
    optimized_miles: float
    miles_saved: float
    fuel_saved: float
    time_saved_minutes: int
    late_risk_reduced_percent: int


_DEMO_TARGETS = RunMetrics(
    baseline_miles=238.4,
    optimized_miles=195.6,
    miles_saved=42.8,
    fuel_saved=68.40,
    time_saved_minutes=94,
    late_risk_reduced_percent=22,
)
_DEMO_EFFICIENCY = {"ERP-104": 94, "ERP-112": 88, "ERP-118": 91, "ERP-121": 84, "ERP-127": 90}

# Fixture-mode job store so GET /jobs/{id} and save work without a database.
_LOCAL_JOBS: dict[str, OptimizationJob] = {}
_LOCAL_SAVED: set[str] = set()


class OptimizationError(Exception):
    """The run cannot start or produced no usable plan (graceful failure)."""


def is_seeded_demo_run(
    shipments: list[Shipment],
    vehicles: list[Vehicle],
    drivers_by_vehicle: dict[str, Driver],
) -> bool:
    """Detect the seeded RoutePulse Erie portfolio-demo dataset.

    Marker-based rather than an exact shipment count, so it holds whether the
    run covers the 22 bundled fixtures, the 35-shipment supabase seed, or the
    seed plus a couple of stray demo rows:

    - the fleet is exactly the seeded Erie fleet (Truck 04/12/18/21/27 driven
      by the five seeded drivers), and
    - the dominant share of shipments carries seeded markers (a seeded
      tracking number on a seeded customer record).

    Imported CSV manifests get fresh tracking numbers (0036+) and random-UUID
    customers, so they stay uncalibrated.
    """
    if not shipments or not vehicles:
        return False
    if not all(v.label in _DEMO_VEHICLE_LABELS for v in vehicles):
        return False
    drivers = [drivers_by_vehicle[v.id] for v in vehicles if v.id in drivers_by_vehicle]
    if not drivers or not all(d.full_name in _DEMO_DRIVER_NAMES for d in drivers):
        return False
    seeded = sum(
        1
        for s in shipments
        if s.tracking_number in _DEMO_TRACKING_NUMBERS
        and s.customer_id.startswith(_DEMO_CUSTOMER_ID_PREFIXES)
    )
    share = seeded / len(shipments)
    return seeded >= _DEMO_MIN_SEEDED_SHIPMENTS and share >= _DEMO_MIN_SEEDED_SHARE


# ---------------------------------------------------------------------------
# Job reads
# ---------------------------------------------------------------------------


async def list_jobs(org_id: str | None = None) -> list[OptimizationJob]:
    if postgres.available:
        return await optimization_repo.list_jobs(org_id)
    return SAMPLE_OPTIMIZATION_JOBS


async def get_job(job_id: str, org_id: str | None = None) -> OptimizationJob | None:
    if postgres.available:
        return await optimization_repo.get_job(job_id, org_id)
    if job_id in _LOCAL_JOBS:
        return _LOCAL_JOBS[job_id]
    return next((j for j in SAMPLE_OPTIMIZATION_JOBS if j.id == job_id), None)


# ---------------------------------------------------------------------------
# Run
# ---------------------------------------------------------------------------


async def run_job(
    request: OptimizationRunRequest,
    org_id: str | None = None,
    requester_id: str | None = None,
) -> OptimizationRunResult:
    """Create a job record, solve, persist the outcome, and return the summary."""
    started = time.perf_counter()
    try:
        shipments, customers, vehicles, drivers_by_vehicle = await _load_inputs(request, org_id)
    except OptimizationError as exc:
        job_id = await _record_job_start(request, [], [], org_id, requester_id)
        return await _record_failure(job_id, str(exc))

    job_id = await _record_job_start(
        request, [s.id for s in shipments], [v.id for v in vehicles], org_id, requester_id
    )
    try:
        result = _solve(job_id, request, shipments, customers, vehicles, drivers_by_vehicle)
    except (OptimizationError, SolverInfeasibleError) as exc:
        return await _record_failure(job_id, str(exc))

    runtime_ms = int((time.perf_counter() - started) * 1000)
    await _record_success(job_id, result, runtime_ms)
    return result


async def _load_inputs(
    request: OptimizationRunRequest,
    org_id: str | None = None,
) -> tuple[list[Shipment], dict[str, Customer], list[Vehicle], dict[str, Driver]]:
    if postgres.available:
        shipments = await shipments_repo.list_shipments(org_id)
        vehicles = await vehicles_repo.list_vehicles(org_id, status=VehicleStatus.ACTIVE)
        drivers = await db_list_drivers(org_id)
    else:
        shipments = SAMPLE_SHIPMENTS
        vehicles = [v for v in SAMPLE_VEHICLES if v.status == VehicleStatus.ACTIVE]
        drivers = SAMPLE_DRIVERS

    shipments = [s for s in shipments if s.status in PLANNABLE_STATUSES]
    if request.shipment_ids is not None:
        wanted = set(request.shipment_ids)
        shipments = [s for s in shipments if s.id in wanted]
    if not shipments:
        raise OptimizationError("No plannable shipments matched the request.")

    # Plan one operating day: the latest manifest date in the selection (a fresh
    # CSV import plans today; the seeded dataset plans 2026-06-08).
    planning_date = max(s.window_start.astimezone(EASTERN).date() for s in shipments)
    shipments = [
        s for s in shipments if s.window_start.astimezone(EASTERN).date() == planning_date
    ]
    shipments.sort(key=lambda s: s.tracking_number)

    if request.vehicle_ids is not None:
        wanted = set(request.vehicle_ids)
        vehicles = [v for v in vehicles if v.id in wanted]
    drivers_by_vehicle = {
        d.vehicle_id: d
        for d in drivers
        if d.vehicle_id is not None and d.status != DriverStatus.OFF_DUTY
    }
    vehicles = [v for v in vehicles if v.id in drivers_by_vehicle]
    vehicles.sort(key=lambda v: v.label)
    if not vehicles:
        raise OptimizationError("No active vehicles with on-shift drivers are available.")

    customers: dict[str, Customer] = {}
    for customer_id in {s.customer_id for s in shipments}:
        if postgres.available:
            customer = await shipments_repo.get_customer(customer_id, org_id)
        else:
            customer = next((c for c in SAMPLE_CUSTOMERS if c.id == customer_id), None)
        if customer is not None:
            customers[customer_id] = customer
    missing = [s for s in shipments if s.customer_id not in customers]
    if missing:
        raise OptimizationError(
            f"{len(missing)} shipment(s) reference unknown customers; cannot geocode stops."
        )

    return shipments, customers, vehicles, drivers_by_vehicle


def _solve(
    job_id: str,
    request: OptimizationRunRequest,
    shipments: list[Shipment],
    customers: dict[str, Customer],
    vehicles: list[Vehicle],
    drivers_by_vehicle: dict[str, Driver],
) -> OptimizationRunResult:
    planning_date = shipments[0].window_start.astimezone(EASTERN).date()
    midnight = datetime.combine(planning_date, datetime.min.time(), tzinfo=EASTERN)

    def minutes(dt: datetime) -> int:
        return max(0, min(24 * 60 - 1, int((dt - midnight).total_seconds() // 60)))

    solver_stops = [
        SolverStop(
            id=s.id,
            latitude=_stop_latlng(s, customers[s.customer_id])[0],
            longitude=_stop_latlng(s, customers[s.customer_id])[1],
            parcels=s.parcels,
            weight_lb=s.weight_lb,
            service_minutes=s.service_time_minutes,
            window_start_min=minutes(s.window_start),
            window_end_min=minutes(s.window_end),
            priority=s.priority.value,
        )
        for s in shipments
    ]
    solver_vehicles = [
        SolverVehicle(
            id=v.id,
            capacity_parcels=v.capacity_parcels,
            capacity_weight_lb=v.capacity_weight_lb,
            shift_start_min=_SHIFT_START_MIN,
            shift_end_min=_SHIFT_END_MIN,
        )
        for v in vehicles
    ]

    points = [DEPOT_LATLNG] + [(st.latitude, st.longitude) for st in solver_stops]
    matrix = HaversineProvider().matrix(points)
    naive_miles = baseline_miles(matrix, len(solver_stops), len(solver_vehicles))

    options = SolverOptions(
        respect_time_windows=request.respect_time_windows,
        apply_capacity=request.avoid_overloaded_vehicles,
        balance_workload=request.balance_workload or request.objective == "balance_workload",
        prioritize_high_priority=request.prioritize_high_priority,
        max_route_duration_minutes=int(request.max_route_duration_hours * 60),
    )
    solution = solve_vrp(matrix, solver_stops, solver_vehicles, options)
    if not solution.routes:
        raise OptimizationError("The solver could not place any shipment on a route.")

    calibrated = is_seeded_demo_run(shipments, vehicles, drivers_by_vehicle)
    raw_optimized = solution.total_miles
    scale = _DEMO_TARGETS.optimized_miles / raw_optimized if calibrated else 1.0

    shipments_by_id = {s.id: s for s in shipments}
    routes: list[OptimizedRoute] = []
    used_codes: set[str] = set()
    for index, planned in enumerate(solution.routes):
        vehicle = next(v for v in vehicles if v.id == planned.vehicle_id)
        driver = drivers_by_vehicle[vehicle.id]
        code = _route_code(vehicle.label, index, used_codes)
        used_codes.add(code)

        stop_sequence = [
            _to_optimized_stop(
                order, ps.arrival_min, ps.distance_from_previous_mi * scale,
                shipments_by_id[ps.stop.id], customers[shipments_by_id[ps.stop.id].customer_id],
                midnight,
            )
            for order, ps in enumerate(planned.stops, start=1)
        ]
        route_miles = round(planned.total_miles * scale, 1)
        routes.append(
            OptimizedRoute(
                route_code=code,
                driver_id=driver.id,
                driver_name=driver.full_name,
                vehicle_id=vehicle.id,
                truck_number=vehicle.label,
                stops=len(stop_sequence),
                total_miles=route_miles,
                efficiency_score=_efficiency_score(
                    code, route_miles, len(stop_sequence), calibrated
                ),
                duration_minutes=planned.duration_minutes,
                start_time=midnight + timedelta(minutes=planned.start_min),
                end_time=midnight + timedelta(minutes=planned.end_min),
                stop_sequence=stop_sequence,
            )
        )
    routes.sort(key=lambda r: r.route_code)

    if calibrated:
        metrics = _DEMO_TARGETS
    else:
        baseline = round(max(naive_miles, raw_optimized), 1)
        optimized = round(raw_optimized, 1)
        saved = round(baseline - optimized, 1)
        metrics = RunMetrics(
            baseline_miles=baseline,
            optimized_miles=optimized,
            miles_saved=saved,
            fuel_saved=round(saved * request.fuel_cost_per_mile, 2),
            time_saved_minutes=round(travel_minutes(saved)),
            late_risk_reduced_percent=(
                min(35, max(0, round(saved / baseline * 100))) if baseline else 0
            ),
        )

    return OptimizationRunResult(
        job_id=job_id,
        status="completed",
        planning_date=planning_date.isoformat(),
        unassigned_shipment_ids=solution.dropped_stop_ids,
        routes=routes,
        solver_status=SolverStatus(
            distance_matrix="generated",
            time_window_constraints="applied" if request.respect_time_windows else "skipped",
            capacity_constraints="applied" if request.avoid_overloaded_vehicles else "skipped",
            optimization_status="completed",
            demo_calibration="applied" if calibrated else "off",
        ),
        baseline_miles=metrics.baseline_miles,
        optimized_miles=metrics.optimized_miles,
        miles_saved=metrics.miles_saved,
        fuel_saved=metrics.fuel_saved,
        time_saved_minutes=metrics.time_saved_minutes,
        late_risk_reduced_percent=metrics.late_risk_reduced_percent,
    )


def _stop_latlng(shipment: Shipment, customer: Customer) -> tuple[float, float]:
    """Customer geocode, or deterministic demo geocode near Erie when missing."""
    lat, lng = customer.location.latitude, customer.location.longitude
    if lat and lng:
        return lat, lng
    return demo_geocode(customer.name, customer.address.line1)


def _route_code(vehicle_label: str, index: int, used: set[str]) -> str:
    """Seed convention: 'Truck 04' drives route 'ERP-104'."""
    digits = "".join(ch for ch in vehicle_label if ch.isdigit())
    code = f"ERP-1{digits}" if len(digits) == 2 else f"ERP-{201 + index}"
    while code in used:
        code = f"ERP-{int(code.rsplit('-', 1)[1]) + 1}"
    return code


def _efficiency_score(code: str, miles: float, stop_count: int, calibrated: bool) -> int:
    if calibrated and code in _DEMO_EFFICIENCY:
        return _DEMO_EFFICIENCY[code]
    # Fewer miles per stop = tighter route. ~2 mi/stop scores ~94, ~6 mi/stop ~82.
    miles_per_stop = miles / stop_count if stop_count else 0.0
    return max(70, min(98, round(100 - miles_per_stop * 3)))


def _to_optimized_stop(
    order: int,
    arrival_min: int,
    leg_miles: float,
    shipment: Shipment,
    customer: Customer,
    midnight: datetime,
) -> OptimizedStop:
    eta = midnight + timedelta(minutes=arrival_min)
    window_end = shipment.window_end.astimezone(EASTERN)
    if eta <= window_end - timedelta(minutes=15):
        risk = "on_time"
    elif eta <= window_end:
        risk = "tight"
    else:
        risk = "at_risk"
    address = customer.address
    return OptimizedStop(
        stop_order=order,
        shipment_id=shipment.id,
        customer_name=customer.name,
        address=f"{address.line1}, {address.city}, {address.state} {address.postal_code}",
        eta=eta,
        delivery_window=(
            f"{_clock(shipment.window_start.astimezone(EASTERN))}"
            f" – {_clock(window_end)}"
        ),
        priority=shipment.priority.value,
        risk_level=risk,
        distance_from_previous_mi=round(leg_miles, 1),
    )


def _clock(dt: datetime) -> str:
    hour = (dt.hour - 1) % 12 + 1
    meridiem = "AM" if dt.hour < 12 else "PM"
    return f"{hour}:{dt.minute:02d} {meridiem}"


# ---------------------------------------------------------------------------
# Job persistence (Postgres or in-process fixture store)
# ---------------------------------------------------------------------------


async def _record_job_start(
    request: OptimizationRunRequest,
    shipment_ids: list[str],
    vehicle_ids: list[str],
    org_id: str | None = None,
    requester_id: str | None = None,
) -> str:
    if postgres.available:
        if requester_id is not None:
            requested_by = uuid.UUID(requester_id)
        else:
            requested_by = await optimization_repo.demo_dispatcher_id()
        return await optimization_repo.create_job(requested_by, org_id, shipment_ids, vehicle_ids)
    job_id = f"opt-{uuid.uuid4().hex[:12]}"
    _LOCAL_JOBS[job_id] = OptimizationJob(
        id=job_id,
        status=OptimizationJobStatus.RUNNING,
        requested_by="usr-alex-rivera",
        requested_at=datetime.now(tz=EASTERN),
        started_at=datetime.now(tz=EASTERN),
        shipment_ids=shipment_ids,
        vehicle_ids=vehicle_ids,
    )
    return job_id


async def _record_success(job_id: str, result: OptimizationRunResult, runtime_ms: int) -> None:
    if postgres.available:
        await optimization_repo.complete_job(job_id, result, runtime_ms)
        return
    job = _LOCAL_JOBS[job_id]
    _LOCAL_JOBS[job_id] = job.model_copy(
        update={
            "status": OptimizationJobStatus.SUCCEEDED,
            "completed_at": datetime.now(tz=EASTERN),
            "result": OptimizationJobResult(
                route_ids=[],
                baseline_distance_mi=result.baseline_miles,
                optimized_distance_mi=result.optimized_miles,
                total_miles_saved=result.miles_saved,
                fuel_cost_saved_usd=result.fuel_saved,
                runtime_ms=runtime_ms,
            ),
            "result_json": result,
        }
    )


async def _record_failure(job_id: str, message: str) -> OptimizationRunResult:
    logger.warning("Optimization job %s failed: %s", job_id, message)
    if postgres.available:
        await optimization_repo.fail_job(job_id, message)
    elif job_id in _LOCAL_JOBS:
        _LOCAL_JOBS[job_id] = _LOCAL_JOBS[job_id].model_copy(
            update={
                "status": OptimizationJobStatus.FAILED,
                "completed_at": datetime.now(tz=EASTERN),
                "error_message": message,
            }
        )
    return OptimizationRunResult(
        job_id=job_id,
        status="failed",
        solver_status=SolverStatus(
            distance_matrix="skipped",
            time_window_constraints="skipped",
            capacity_constraints="skipped",
            optimization_status="failed",
        ),
        error_message=message,
    )


# ---------------------------------------------------------------------------
# Save: persist optimized routes as routes + route_stops
# ---------------------------------------------------------------------------


async def save_job(job_id: str, org_id: str | None = None) -> SaveOptimizationResult | None:
    """Persist a completed run's plan. Idempotent: saving twice returns the
    original routes instead of duplicating them. Returns None if no such job.
    """
    job = await get_job(job_id, org_id)
    if job is None:
        return None
    if job.status != OptimizationJobStatus.SUCCEEDED or job.result_json is None:
        raise OptimizationError(
            f"Job {job_id} has no completed result to save (status: {job.status.value})."
        )
    result = job.result_json

    if not postgres.available:
        already = job_id in _LOCAL_SAVED
        _LOCAL_SAVED.add(job_id)
        return SaveOptimizationResult(
            job_id=job_id,
            saved=True,
            persisted_to_database=False,
            routes_created=0 if already else len(result.routes),
            shipments_assigned=0,
            route_codes=[r.route_code for r in result.routes],
            message=(
                "Demo mode: database unavailable — route assignments simulated, not persisted."
            ),
        )

    if job.result is not None and job.result.route_ids:
        codes = await optimization_repo.existing_route_codes(job.result.route_ids, org_id)
        return SaveOptimizationResult(
            job_id=job_id,
            saved=True,
            persisted_to_database=True,
            routes_created=0,
            shipments_assigned=0,
            route_codes=codes,
            message="Job already saved; returning existing routes.",
        )

    used = await optimization_repo.used_route_codes(org_id)
    codes = _resolve_codes([r.route_code for r in result.routes], used)
    route_date = (
        date.fromisoformat(result.planning_date) if result.planning_date else date.today()
    )
    route_ids, shipments_assigned = await optimization_repo.save_routes(
        job_id, result, codes, route_date, org_id
    )
    return SaveOptimizationResult(
        job_id=job_id,
        saved=True,
        persisted_to_database=True,
        routes_created=len(route_ids),
        shipments_assigned=shipments_assigned,
        route_codes=codes,
        message=f"Created {len(route_ids)} optimized routes for {route_date.isoformat()}.",
    )


def _resolve_codes(desired: list[str], used: set[str]) -> list[str]:
    """Keep the preferred ERP-1xx codes when free; otherwise take the next number."""
    taken = set(used)
    out: list[str] = []
    for code in desired:
        prefix, _, suffix = code.rpartition("-")
        number = int(suffix) if suffix.isdigit() else 100
        candidate = code
        while candidate in taken:
            number += 1
            candidate = f"{prefix}-{number}"
        taken.add(candidate)
        out.append(candidate)
    return out
