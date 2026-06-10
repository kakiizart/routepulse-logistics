"""Unit tests for the optimization engine (distance helpers + OR-Tools solver).

Synthetic instances use coordinates around Erie, PA and wide-open time windows
unless a test is specifically about windows. All inputs are fixed, and the
solver is configured deterministically, so assertions are exact.
"""

import pytest

from app.optimization import (
    SolverInfeasibleError,
    SolverOptions,
    SolverStop,
    SolverVehicle,
    baseline_miles,
    build_distance_matrix,
    haversine_miles,
    solve_vrp,
    travel_minutes,
)

DEPOT = (42.1292, -80.0851)  # RoutePulse Erie Distribution Center
PRESQUE_ISLE_PHARMACY = (42.1493, -80.1078)
PITTSBURGH = (40.4406, -79.9959)

WIDE_WINDOW = (8 * 60, 16 * 60)
SHIFT = (7 * 60, 18 * 60)


def make_stop(
    stop_id: str,
    latlng: tuple[float, float],
    parcels: int = 2,
    weight_lb: float = 10.0,
    window: tuple[int, int] = WIDE_WINDOW,
    priority: str = "standard",
) -> SolverStop:
    return SolverStop(
        id=stop_id,
        latitude=latlng[0],
        longitude=latlng[1],
        parcels=parcels,
        weight_lb=weight_lb,
        service_minutes=5,
        window_start_min=window[0],
        window_end_min=window[1],
        priority=priority,
    )


def make_vehicle(vehicle_id: str, parcels: int = 100, weight_lb: int = 5000) -> SolverVehicle:
    return SolverVehicle(
        id=vehicle_id,
        capacity_parcels=parcels,
        capacity_weight_lb=weight_lb,
        shift_start_min=SHIFT[0],
        shift_end_min=SHIFT[1],
    )


# Four stops boxed around the depot (~2–4 road miles each).
STOPS = [
    make_stop("a", (42.1428, -80.0901)),
    make_stop("b", (42.0639, -80.0948)),
    make_stop("c", (42.1493, -80.1078)),
    make_stop("d", (42.1212, -80.1654)),
]


# ---------------------------------------------------------------------------
# Distance helpers
# ---------------------------------------------------------------------------


def test_haversine_zero_for_identical_points() -> None:
    assert haversine_miles(DEPOT, DEPOT) == 0.0


def test_haversine_is_symmetric() -> None:
    assert haversine_miles(DEPOT, PRESQUE_ISLE_PHARMACY) == haversine_miles(
        PRESQUE_ISLE_PHARMACY, DEPOT
    )


def test_haversine_known_distances() -> None:
    # Depot → Presque Isle Pharmacy: short hop across town.
    assert 1.5 < haversine_miles(DEPOT, PRESQUE_ISLE_PHARMACY) < 2.5
    # Erie → Pittsburgh: ~117 straight-line miles.
    assert 110 < haversine_miles(DEPOT, PITTSBURGH) < 125


def test_distance_matrix_shape_and_symmetry() -> None:
    points = [DEPOT] + [(s.latitude, s.longitude) for s in STOPS]
    matrix = build_distance_matrix(points)

    assert len(matrix) == 5
    assert all(len(row) == 5 for row in matrix)
    assert all(matrix[i][i] == 0.0 for i in range(5))
    assert all(matrix[i][j] == matrix[j][i] for i in range(5) for j in range(5))
    assert all(matrix[i][j] > 0 for i in range(5) for j in range(5) if i != j)


def test_travel_minutes_scales_with_distance() -> None:
    assert travel_minutes(28.0) == 60.0  # blended urban speed: 28 mph
    assert travel_minutes(0.0) == 0.0


def test_baseline_splits_stops_across_vehicles() -> None:
    points = [DEPOT] + [(s.latitude, s.longitude) for s in STOPS]
    matrix = build_distance_matrix(points)

    one_vehicle = baseline_miles(matrix, len(STOPS), 1)
    two_vehicles = baseline_miles(matrix, len(STOPS), 2)
    assert one_vehicle > 0
    assert two_vehicles > 0
    assert baseline_miles(matrix, 0, 2) == 0.0


# ---------------------------------------------------------------------------
# Solver
# ---------------------------------------------------------------------------


def solve(stops: list[SolverStop], vehicles: list[SolverVehicle], **overrides: object):
    points = [DEPOT] + [(s.latitude, s.longitude) for s in stops]
    matrix = build_distance_matrix(points)
    options = SolverOptions(**overrides)  # type: ignore[arg-type]
    return solve_vrp(matrix, stops, vehicles, options)


def test_solver_visits_every_stop_exactly_once() -> None:
    solution = solve(STOPS, [make_vehicle("v1"), make_vehicle("v2")])

    planned = [ps.stop.id for route in solution.routes for ps in route.stops]
    assert sorted(planned) == ["a", "b", "c", "d"]
    assert solution.dropped_stop_ids == []
    assert solution.total_miles > 0
    for route in solution.routes:
        assert route.total_miles > 0
        assert route.duration_minutes > 0


def test_solver_respects_vehicle_capacity() -> None:
    # 4 stops × 10 parcels with 20-parcel vehicles: no vehicle may carry > 2 stops.
    stops = [make_stop(s.id, (s.latitude, s.longitude), parcels=10) for s in STOPS]
    vehicles = [make_vehicle("v1", parcels=20), make_vehicle("v2", parcels=20)]

    solution = solve(stops, vehicles)

    assert solution.dropped_stop_ids == []
    assert len(solution.routes) == 2
    for route in solution.routes:
        assert sum(ps.stop.parcels for ps in route.stops) <= 20


def test_solver_respects_time_windows() -> None:
    # One stop only deliverable late in the day; arrival must land in its window.
    stops = [
        make_stop("a", (42.1428, -80.0901)),
        make_stop("late", (42.0639, -80.0948), window=(14 * 60, 15 * 60)),
    ]
    solution = solve(stops, [make_vehicle("v1")])

    late = next(ps for r in solution.routes for ps in r.stops if ps.stop.id == "late")
    assert 14 * 60 <= late.arrival_min <= 15 * 60


def test_solver_raises_on_empty_inputs() -> None:
    with pytest.raises(SolverInfeasibleError):
        solve([], [make_vehicle("v1")])
    with pytest.raises(SolverInfeasibleError):
        solve(STOPS, [])
