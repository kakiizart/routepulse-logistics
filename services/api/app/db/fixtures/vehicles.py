"""Vehicles — mirror packages/shared/src/sample-data/vehicles.ts."""

from app.db.fixtures.ids import VEHICLE_IDS
from app.schemas import Vehicle, VehicleType

SAMPLE_VEHICLES: list[Vehicle] = [
    Vehicle(
        id=VEHICLE_IDS["truck04"],
        label="Truck 04",
        type=VehicleType.CARGO_VAN,
        make="Ford",
        model="Transit 250",
        year=2022,
        capacity_parcels=80,
        capacity_weight_lb=3500,
        fuel_economy_mpg=18,
    ),
    Vehicle(
        id=VEHICLE_IDS["truck12"],
        label="Truck 12",
        type=VehicleType.BOX_TRUCK,
        make="Ford",
        model="E-450 Box",
        year=2021,
        capacity_parcels=140,
        capacity_weight_lb=7500,
        fuel_economy_mpg=11,
    ),
    Vehicle(
        id=VEHICLE_IDS["truck18"],
        label="Truck 18",
        type=VehicleType.SPRINTER_VAN,
        make="Mercedes-Benz",
        model="Sprinter 2500",
        year=2023,
        capacity_parcels=110,
        capacity_weight_lb=5500,
        fuel_economy_mpg=16,
    ),
    Vehicle(
        id=VEHICLE_IDS["truck21"],
        label="Truck 21",
        type=VehicleType.BOX_TRUCK,
        make="Isuzu",
        model="NPR-HD",
        year=2020,
        capacity_parcels=160,
        capacity_weight_lb=9000,
        fuel_economy_mpg=12,
    ),
    Vehicle(
        id=VEHICLE_IDS["truck27"],
        label="Truck 27",
        type=VehicleType.CARGO_VAN,
        make="Ford",
        model="Transit Connect",
        year=2024,
        capacity_parcels=55,
        capacity_weight_lb=1500,
        fuel_economy_mpg=22,
    ),
]
