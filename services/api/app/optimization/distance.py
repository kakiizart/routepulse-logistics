"""Distance + travel-time helpers for the route optimizer.

MVP uses great-circle (Haversine) distance scaled by a road-circuity factor.
The matrix builder is behind the `DistanceProvider` protocol so a road-distance
provider (Mapbox Matrix API, Google Distance Matrix) can replace it later
without touching the solver.
"""

import math
from collections.abc import Sequence
from typing import Protocol

EARTH_RADIUS_MI = 3958.8

# Straight-line → road-miles multiplier. ~1.3 is a common urban estimate.
ROAD_CIRCUITY_FACTOR = 1.3

# Blended urban delivery speed (stops, lights, parking) used to turn miles
# into approximate drive minutes until a real travel-time provider exists.
AVERAGE_SPEED_MPH = 28.0

LatLngPair = tuple[float, float]


def haversine_miles(a: LatLngPair, b: LatLngPair) -> float:
    """Great-circle distance in miles between two (latitude, longitude) points."""
    lat1, lng1 = math.radians(a[0]), math.radians(a[1])
    lat2, lng2 = math.radians(b[0]), math.radians(b[1])
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlng / 2) ** 2
    return 2 * EARTH_RADIUS_MI * math.asin(math.sqrt(h))


def road_miles(a: LatLngPair, b: LatLngPair) -> float:
    """Approximate driving distance: Haversine scaled by the circuity factor."""
    return haversine_miles(a, b) * ROAD_CIRCUITY_FACTOR


def travel_minutes(miles: float, speed_mph: float = AVERAGE_SPEED_MPH) -> float:
    """Approximate drive time for `miles` at the blended urban speed."""
    return (miles / speed_mph) * 60.0


class DistanceProvider(Protocol):
    """Anything that can produce a symmetric point-to-point mileage matrix."""

    def matrix(self, points: Sequence[LatLngPair]) -> list[list[float]]: ...


class HaversineProvider:
    """Default MVP provider: road-adjusted Haversine miles."""

    def matrix(self, points: Sequence[LatLngPair]) -> list[list[float]]:
        return build_distance_matrix(points)


def build_distance_matrix(points: Sequence[LatLngPair]) -> list[list[float]]:
    """N×N road-mile matrix over `points` (index 0 is the depot by convention)."""
    n = len(points)
    matrix = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            miles = road_miles(points[i], points[j])
            matrix[i][j] = miles
            matrix[j][i] = miles
    return matrix
