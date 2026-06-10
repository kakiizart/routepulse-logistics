"""Latest GPS pings per on-route driver — mirror the driver_locations block of seed.sql."""

from app.db.fixtures.ids import DRIVER_IDS, ROUTE_IDS, ts
from app.schemas import DriverLocation, LatLng

SAMPLE_DRIVER_LOCATIONS: list[DriverLocation] = [
    DriverLocation(
        driver_id=DRIVER_IDS["marcus"],
        route_id=ROUTE_IDS["erp104"],
        location=LatLng(latitude=42.1352, longitude=-80.0834),
        heading_deg=145,
        speed_mph=24.0,
        battery_pct=81,
        recorded_at=ts("2026-06-08T10:42:15-04:00"),
    ),
    DriverLocation(
        driver_id=DRIVER_IDS["david"],
        route_id=ROUTE_IDS["erp118"],
        location=LatLng(latitude=42.1218, longitude=-80.1512),
        heading_deg=92,
        speed_mph=31.0,
        battery_pct=74,
        recorded_at=ts("2026-06-08T10:40:02-04:00"),
    ),
    DriverLocation(
        driver_id=DRIVER_IDS["elena"],
        route_id=ROUTE_IDS["erp121"],
        location=LatLng(latitude=42.0894, longitude=-80.1026),
        heading_deg=210,
        speed_mph=18.0,
        battery_pct=66,
        recorded_at=ts("2026-06-08T10:38:45-04:00"),
    ),
    DriverLocation(
        driver_id=DRIVER_IDS["sarah"],
        route_id=ROUTE_IDS["erp112"],
        location=LatLng(latitude=42.0715, longitude=-80.0941),
        heading_deg=178,
        speed_mph=22.0,
        battery_pct=88,
        recorded_at=ts("2026-06-08T10:36:10-04:00"),
    ),
]
