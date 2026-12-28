"""Development GPS simulator for the seeded Erie, PA drivers.

Posts location updates to POST /api/v1/drivers/{id}/location so the dispatcher
Live Tracking page (and the WebSocket stream) has moving data. Driver and route
ids are discovered from the running API, so it works against both fixture mode
(slug ids) and a seeded Postgres (UUIDs).

Usage (from services/api, venv active or via .venv/Scripts/python):

    python scripts/simulate_gps.py                 # Marcus Johnson / Truck 04
    python scripts/simulate_gps.py --all           # all five seeded drivers
    python scripts/simulate_gps.py --interval 1.5  # seconds between rounds
    python scripts/simulate_gps.py --rounds 20     # stop after N rounds (default: run until Ctrl+C)
    python scripts/simulate_gps.py --base-url http://localhost:8000
"""

import argparse
import math
import random
import sys
import time
from dataclasses import dataclass
from datetime import datetime
from zoneinfo import ZoneInfo

import httpx

EASTERN = ZoneInfo("America/New_York")

DEFAULT_DRIVER = "Marcus Johnson"
SEEDED_DRIVERS = ["Marcus Johnson", "Sarah Chen", "David Kim", "Elena Rodriguez", "James Carter"]

# Start positions around Erie, PA (near each driver's seeded zone).
START_POSITIONS = {
    "Marcus Johnson": (42.1352, -80.0834),
    "Sarah Chen": (42.0715, -80.0941),
    "David Kim": (42.1218, -80.1512),
    "Elena Rodriguez": (42.0894, -80.1026),
    "James Carter": (42.1320, -80.0450),
}
DEFAULT_START = (42.1292, -80.0851)  # Erie Distribution Center

# Keep the random walk inside greater Erie.
LAT_BOUNDS = (42.04, 42.17)
LNG_BOUNDS = (-80.21, -80.01)


@dataclass
class SimDriver:
    driver_id: str
    name: str
    route_id: str | None
    lat: float
    lng: float
    heading: int
    speed: float


def discover_drivers(client: httpx.Client, names: list[str]) -> list[SimDriver]:
    drivers = client.get("/api/v1/drivers").raise_for_status().json()
    routes = client.get("/api/v1/routes").raise_for_status().json()
    route_by_driver: dict[str, str] = {}
    for route in routes:
        # Prefer an in-progress route; otherwise remember any route for the driver.
        if route["status"] == "in_progress" or route["driverId"] not in route_by_driver:
            route_by_driver[route["driverId"]] = route["id"]

    sims: list[SimDriver] = []
    for name in names:
        driver = next((d for d in drivers if d["fullName"] == name), None)
        if driver is None:
            print(f"!! Driver '{name}' not found on the API — skipping.")
            continue
        lat, lng = START_POSITIONS.get(name, DEFAULT_START)
        sims.append(
            SimDriver(
                driver_id=driver["id"],
                name=name,
                route_id=route_by_driver.get(driver["id"]),
                lat=lat,
                lng=lng,
                heading=random.randint(0, 359),
                speed=random.uniform(18, 30),
            )
        )
    return sims


def step(sim: SimDriver, interval_s: float) -> None:
    """Random-walk the driver: drift heading, advance by speed × interval."""
    sim.heading = (sim.heading + random.randint(-25, 25)) % 360
    sim.speed = max(8.0, min(38.0, sim.speed + random.uniform(-4, 4)))
    # ~1° latitude ≈ 69 miles; longitude shrinks by cos(latitude) ≈ 0.74 at Erie.
    miles = sim.speed * (interval_s / 3600)
    sim.lat += (miles / 69.0) * math.cos(math.radians(sim.heading))
    sim.lng += (miles / (69.0 * 0.74)) * math.sin(math.radians(sim.heading))
    if not (LAT_BOUNDS[0] <= sim.lat <= LAT_BOUNDS[1]) or not (
        LNG_BOUNDS[0] <= sim.lng <= LNG_BOUNDS[1]
    ):
        # Bounce back toward downtown Erie when leaving the service area.
        sim.lat = min(max(sim.lat, LAT_BOUNDS[0]), LAT_BOUNDS[1])
        sim.lng = min(max(sim.lng, LNG_BOUNDS[0]), LNG_BOUNDS[1])
        sim.heading = (sim.heading + 180) % 360


def post_ping(client: httpx.Client, sim: SimDriver) -> None:
    body = {
        "routeId": sim.route_id,
        "lat": round(sim.lat, 6),
        "lng": round(sim.lng, 6),
        "speed": round(sim.speed, 1),
        "heading": sim.heading,
        "recordedAt": datetime.now(tz=EASTERN).isoformat(),
    }
    # The location endpoint is driver-only. With AUTH_ENABLED=false the API accepts
    # X-Dev-Driver-Id to act as that driver; the header is ignored when auth is on.
    response = client.post(
        f"/api/v1/drivers/{sim.driver_id}/location",
        json=body,
        headers={"X-Dev-Driver-Id": sim.driver_id},
    )
    if response.status_code == 200:
        # ASCII only: Windows consoles often run cp1252.
        print(f"  {sim.name:<17} -> ({body['lat']}, {body['lng']}) {body['speed']} mph")
    else:
        print(f"!! {sim.name}: {response.status_code} {response.text[:120]}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Simulate GPS pings for seeded Erie drivers.")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--all", action="store_true", help="Simulate all five seeded drivers.")
    parser.add_argument(
        "--interval", type=float, default=2.0, help="Seconds between rounds (1-3 typical)."
    )
    parser.add_argument(
        "--rounds", type=int, default=0, help="Stop after N rounds (0 = until Ctrl+C)."
    )
    args = parser.parse_args()

    names = SEEDED_DRIVERS if args.all else [DEFAULT_DRIVER]
    with httpx.Client(base_url=args.base_url, timeout=10) as client:
        try:
            sims = discover_drivers(client, names)
        except httpx.HTTPError as exc:
            print(f"Cannot reach the API at {args.base_url}: {exc}")
            return 1
        if not sims:
            print("No drivers to simulate.")
            return 1

        print(f"Simulating {len(sims)} driver(s) every ~{args.interval}s - Ctrl+C to stop.")
        round_no = 0
        try:
            while True:
                round_no += 1
                print(f"round {round_no}")
                for sim in sims:
                    step(sim, args.interval)
                    post_ping(client, sim)
                if args.rounds and round_no >= args.rounds:
                    break
                time.sleep(args.interval + random.uniform(-0.3, 0.7))
        except KeyboardInterrupt:
            print("\nStopped.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
