"""Seed-style fixtures — Python port of packages/shared/src/sample-data.

IDs are the same readable slugs the web and mobile apps use, so deep links keep
working when those apps switch from bundled sample data to this API.
"""

from app.db.fixtures.customers import SAMPLE_CUSTOMERS
from app.db.fixtures.drivers import SAMPLE_DRIVERS
from app.db.fixtures.ids import SEED_OPERATING_DATE
from app.db.fixtures.kpis import SAMPLE_KPI_SNAPSHOT
from app.db.fixtures.locations import SAMPLE_DRIVER_LOCATIONS
from app.db.fixtures.optimization import SAMPLE_OPTIMIZATION_JOBS
from app.db.fixtures.routes import SAMPLE_ROUTES
from app.db.fixtures.shipments import SAMPLE_SHIPMENTS
from app.db.fixtures.users import SAMPLE_USERS
from app.db.fixtures.vehicles import SAMPLE_VEHICLES

__all__ = [
    "SAMPLE_CUSTOMERS",
    "SAMPLE_DRIVERS",
    "SAMPLE_DRIVER_LOCATIONS",
    "SAMPLE_KPI_SNAPSHOT",
    "SAMPLE_OPTIMIZATION_JOBS",
    "SAMPLE_ROUTES",
    "SAMPLE_SHIPMENTS",
    "SAMPLE_USERS",
    "SAMPLE_VEHICLES",
    "SEED_OPERATING_DATE",
]
