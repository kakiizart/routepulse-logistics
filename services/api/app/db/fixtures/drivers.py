"""Drivers — mirror packages/shared/src/sample-data/drivers.ts."""

from datetime import date

from app.db.fixtures.ids import DRIVER_IDS, VEHICLE_IDS
from app.schemas import Driver, DriverStatus

SAMPLE_DRIVERS: list[Driver] = [
    Driver(
        id=DRIVER_IDS["marcus"],
        full_name="Marcus Johnson",
        email="marcus.johnson@routepulse.example",
        phone="+1-814-555-0104",
        status=DriverStatus.ON_ROUTE,
        vehicle_id=VEHICLE_IDS["truck04"],
        hired_on=date(2022, 3, 14),
        on_time_rate_pct=94.2,
        avg_stops_per_hour=4.6,
    ),
    Driver(
        id=DRIVER_IDS["sarah"],
        full_name="Sarah Chen",
        email="sarah.chen@routepulse.example",
        phone="+1-814-555-0112",
        status=DriverStatus.ON_ROUTE,
        vehicle_id=VEHICLE_IDS["truck12"],
        hired_on=date(2021, 8, 2),
        on_time_rate_pct=95.8,
        avg_stops_per_hour=4.9,
    ),
    Driver(
        id=DRIVER_IDS["david"],
        full_name="David Kim",
        email="david.kim@routepulse.example",
        phone="+1-814-555-0118",
        status=DriverStatus.ON_ROUTE,
        vehicle_id=VEHICLE_IDS["truck18"],
        hired_on=date(2023, 1, 9),
        on_time_rate_pct=91.4,
        avg_stops_per_hour=4.1,
    ),
    Driver(
        id=DRIVER_IDS["elena"],
        full_name="Elena Rodriguez",
        email="elena.rodriguez@routepulse.example",
        phone="+1-814-555-0121",
        status=DriverStatus.ON_ROUTE,
        vehicle_id=VEHICLE_IDS["truck21"],
        hired_on=date(2020, 11, 23),
        on_time_rate_pct=93.0,
        avg_stops_per_hour=4.4,
    ),
    Driver(
        id=DRIVER_IDS["james"],
        full_name="James Carter",
        email="james.carter@routepulse.example",
        phone="+1-814-555-0127",
        status=DriverStatus.AVAILABLE,
        vehicle_id=VEHICLE_IDS["truck27"],
        hired_on=date(2024, 5, 6),
        on_time_rate_pct=88.7,
        avg_stops_per_hour=3.7,
    ),
]
