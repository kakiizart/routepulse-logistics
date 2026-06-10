"""Google OR-Tools CVRPTW solver for RoutePulse.

Solves a capacitated vehicle-routing problem with time windows over a
pre-built mileage matrix (index 0 = depot). The module is framework-free:
plain dataclasses in, plain dataclasses out, so it is unit-testable without
FastAPI or a database.

Determinism: PATH_CHEAPEST_ARC first solution + GREEDY_DESCENT local search
(terminates at a local minimum instead of a wall-clock limit), so the same
inputs always yield the same plan — required for stable tests and demo output.
"""

from dataclasses import dataclass, field

from ortools.constraint_solver import pywrapcp, routing_enums_pb2

from app.optimization.distance import travel_minutes

# Cost units: hundredths of a mile (OR-Tools needs integers).
_MILES_SCALE = 100

# Drop penalties by priority (cost units). A full Erie tour costs ~25_000 units,
# so even "standard" stops are only dropped when constraints make them infeasible;
# critical/express stops are effectively mandatory.
_DROP_PENALTY = {
    "critical": 50_000_000,
    "express": 50_000_000,
    "priority": 5_000_000,
    "standard": 500_000,
}

_SOLVER_TIME_LIMIT_SECONDS = 10  # safety net; the demo instance solves in <1s


@dataclass(frozen=True)
class SolverStop:
    """One delivery to plan. Times are minutes since the planning day's midnight."""

    id: str
    latitude: float
    longitude: float
    parcels: int
    weight_lb: float
    service_minutes: int
    window_start_min: int
    window_end_min: int
    priority: str = "standard"


@dataclass(frozen=True)
class SolverVehicle:
    id: str
    capacity_parcels: int
    capacity_weight_lb: int
    shift_start_min: int
    shift_end_min: int


@dataclass(frozen=True)
class SolverOptions:
    respect_time_windows: bool = True
    apply_capacity: bool = True
    balance_workload: bool = True
    prioritize_high_priority: bool = True
    max_route_duration_minutes: int = 480


@dataclass(frozen=True)
class PlannedStop:
    stop: SolverStop
    arrival_min: int
    distance_from_previous_mi: float


@dataclass(frozen=True)
class PlannedRoute:
    vehicle_id: str
    stops: list[PlannedStop]
    total_miles: float
    start_min: int
    end_min: int

    @property
    def duration_minutes(self) -> int:
        return self.end_min - self.start_min


@dataclass(frozen=True)
class SolverSolution:
    routes: list[PlannedRoute]
    dropped_stop_ids: list[str] = field(default_factory=list)

    @property
    def total_miles(self) -> float:
        return sum(r.total_miles for r in self.routes)


class SolverInfeasibleError(Exception):
    """OR-Tools could not find any feasible assignment."""


def baseline_miles(matrix: list[list[float]], stop_count: int, vehicle_count: int) -> float:
    """Naive pre-optimization plan: stops in manifest order, split into contiguous
    chunks across the fleet, each vehicle driving depot → chunk → depot. This is
    the "before" a dispatcher hand-assigning the manifest would roughly produce.
    """
    if stop_count == 0 or vehicle_count == 0:
        return 0.0
    chunk = -(-stop_count // vehicle_count)  # ceil division
    total = 0.0
    for start in range(0, stop_count, chunk):
        nodes = list(range(start + 1, min(start + chunk, stop_count) + 1))
        previous = 0
        for node in nodes:
            total += matrix[previous][node]
            previous = node
        total += matrix[previous][0]
    return total


def solve_vrp(
    matrix: list[list[float]],
    stops: list[SolverStop],
    vehicles: list[SolverVehicle],
    options: SolverOptions,
) -> SolverSolution:
    """Solve the routing problem. `matrix[0]` is the depot row; `stops[i]`
    corresponds to matrix node ``i + 1``.
    """
    if not stops:
        raise SolverInfeasibleError("No stops to plan.")
    if not vehicles:
        raise SolverInfeasibleError("No vehicles available.")

    node_count = len(stops) + 1
    manager = pywrapcp.RoutingIndexManager(node_count, len(vehicles), 0)
    routing = pywrapcp.RoutingModel(manager)

    def distance_units(from_index: int, to_index: int) -> int:
        # IndexToNode is untyped (SWIG); pin the node ids so mypy keeps the
        # matrix lookup as float instead of Any.
        f: int = manager.IndexToNode(from_index)
        t: int = manager.IndexToNode(to_index)
        return round(matrix[f][t] * _MILES_SCALE)

    transit_callback = routing.RegisterTransitCallback(distance_units)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback)

    # Distance dimension: per-route mileage, optionally balanced across the fleet.
    routing.AddDimension(transit_callback, 0, 10_000 * _MILES_SCALE, True, "Distance")
    if options.balance_workload:
        routing.GetDimensionOrDie("Distance").SetGlobalSpanCostCoefficient(8)

    if options.apply_capacity:
        _add_capacity(routing, manager, stops, vehicles, "Parcels", "parcels")
        _add_capacity(routing, manager, stops, vehicles, "Weight", "weight_lb")

    _add_time_dimension(routing, manager, matrix, stops, vehicles, options)

    # Disjunctions let the solver drop a stop (at a steep, priority-weighted
    # cost) instead of failing outright when constraints are tight.
    for i in range(len(stops)):
        priority = stops[i].priority if options.prioritize_high_priority else "standard"
        penalty = _DROP_PENALTY.get(priority, _DROP_PENALTY["standard"])
        routing.AddDisjunction([manager.NodeToIndex(i + 1)], penalty)

    params = pywrapcp.DefaultRoutingSearchParameters()
    params.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    params.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GREEDY_DESCENT
    params.time_limit.FromSeconds(_SOLVER_TIME_LIMIT_SECONDS)

    assignment = routing.SolveWithParameters(params)
    if assignment is None:
        raise SolverInfeasibleError("OR-Tools found no feasible solution.")

    return _extract_solution(routing, manager, assignment, matrix, stops, vehicles)


def _add_capacity(
    routing: pywrapcp.RoutingModel,
    manager: pywrapcp.RoutingIndexManager,
    stops: list[SolverStop],
    vehicles: list[SolverVehicle],
    name: str,
    attr: str,
) -> None:
    def demand(from_index: int) -> int:
        node: int = manager.IndexToNode(from_index)
        if node == 0:
            return 0
        value: float = getattr(stops[node - 1], attr)
        return round(value)

    callback = routing.RegisterUnaryTransitCallback(demand)
    if attr == "parcels":
        caps = [v.capacity_parcels for v in vehicles]
    else:
        caps = [v.capacity_weight_lb for v in vehicles]
    routing.AddDimensionWithVehicleCapacity(callback, 0, caps, True, name)


def _add_time_dimension(
    routing: pywrapcp.RoutingModel,
    manager: pywrapcp.RoutingIndexManager,
    matrix: list[list[float]],
    stops: list[SolverStop],
    vehicles: list[SolverVehicle],
    options: SolverOptions,
) -> None:
    """Time in minutes since the planning day's midnight. Transit = drive time
    plus service time at the departure stop; slack allows waiting for a window
    to open.
    """

    def transit_min(from_index: int, to_index: int) -> int:
        f = manager.IndexToNode(from_index)
        t = manager.IndexToNode(to_index)
        drive = travel_minutes(matrix[f][t])
        service = 0 if f == 0 else stops[f - 1].service_minutes
        return round(drive + service)

    callback = routing.RegisterTransitCallback(transit_min)
    horizon = 24 * 60
    routing.AddDimension(callback, horizon, horizon, False, "Time")
    time_dim = routing.GetDimensionOrDie("Time")

    if options.respect_time_windows:
        for i, stop in enumerate(stops):
            index = manager.NodeToIndex(i + 1)
            time_dim.CumulVar(index).SetRange(stop.window_start_min, stop.window_end_min)

    for v, vehicle in enumerate(vehicles):
        start = routing.Start(v)
        end = routing.End(v)
        time_dim.CumulVar(start).SetRange(vehicle.shift_start_min, vehicle.shift_end_min)
        time_dim.CumulVar(end).SetRange(vehicle.shift_start_min, vehicle.shift_end_min)
        # Driver shift / max route duration: bound the route's time span.
        time_dim.SetSpanUpperBoundForVehicle(options.max_route_duration_minutes, v)
        # Let vehicles leave the depot as late as possible (no idling at start).
        routing.AddVariableMinimizedByFinalizer(time_dim.CumulVar(start))
        routing.AddVariableMinimizedByFinalizer(time_dim.CumulVar(end))


def _extract_solution(
    routing: pywrapcp.RoutingModel,
    manager: pywrapcp.RoutingIndexManager,
    assignment: pywrapcp.Assignment,
    matrix: list[list[float]],
    stops: list[SolverStop],
    vehicles: list[SolverVehicle],
) -> SolverSolution:
    time_dim = routing.GetDimensionOrDie("Time")
    routes: list[PlannedRoute] = []

    for v, vehicle in enumerate(vehicles):
        index = routing.Start(v)
        planned: list[PlannedStop] = []
        miles = 0.0
        previous_node = 0
        start_min = assignment.Value(time_dim.CumulVar(index))

        while not routing.IsEnd(index):
            node = manager.IndexToNode(index)
            if node != 0:
                leg = matrix[previous_node][node]
                miles += leg
                planned.append(
                    PlannedStop(
                        stop=stops[node - 1],
                        arrival_min=assignment.Value(time_dim.CumulVar(index)),
                        distance_from_previous_mi=leg,
                    )
                )
                previous_node = node
            index = assignment.Value(routing.NextVar(index))

        if planned:
            miles += matrix[previous_node][0]  # return to depot
            end_min = assignment.Value(time_dim.CumulVar(routing.End(v)))
            routes.append(
                PlannedRoute(
                    vehicle_id=vehicle.id,
                    stops=planned,
                    total_miles=miles,
                    start_min=start_min,
                    end_min=end_min,
                )
            )

    planned_ids = {ps.stop.id for r in routes for ps in r.stops}
    dropped = [s.id for s in stops if s.id not in planned_ids]
    return SolverSolution(routes=routes, dropped_stop_ids=dropped)
