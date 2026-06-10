"""Route-optimization engine: distance matrix + OR-Tools VRP solver."""

from app.optimization.distance import (
    AVERAGE_SPEED_MPH,
    HaversineProvider,
    build_distance_matrix,
    haversine_miles,
    road_miles,
    travel_minutes,
)
from app.optimization.solver import (
    PlannedRoute,
    PlannedStop,
    SolverInfeasibleError,
    SolverOptions,
    SolverSolution,
    SolverStop,
    SolverVehicle,
    baseline_miles,
    solve_vrp,
)

__all__ = [
    "AVERAGE_SPEED_MPH",
    "HaversineProvider",
    "PlannedRoute",
    "PlannedStop",
    "SolverInfeasibleError",
    "SolverOptions",
    "SolverSolution",
    "SolverStop",
    "SolverVehicle",
    "baseline_miles",
    "build_distance_matrix",
    "haversine_miles",
    "road_miles",
    "solve_vrp",
    "travel_minutes",
]
