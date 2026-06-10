"""Stable readable identifiers — mirror packages/shared/src/sample-data/ids.ts."""

from datetime import date, datetime

DRIVER_IDS = {
    "marcus": "drv-marcus-johnson",
    "sarah": "drv-sarah-chen",
    "david": "drv-david-kim",
    "elena": "drv-elena-rodriguez",
    "james": "drv-james-carter",
}

VEHICLE_IDS = {
    "truck04": "veh-truck-04",
    "truck12": "veh-truck-12",
    "truck18": "veh-truck-18",
    "truck21": "veh-truck-21",
    "truck27": "veh-truck-27",
}

CUSTOMER_IDS = {
    "bayfrontMedical": "cust-bayfront-medical",
    "erieDental": "cust-erie-dental",
    "presqueIslePharmacy": "cust-presque-isle-pharmacy",
    "lakeviewClinic": "cust-lakeview-clinic",
    "harborLogistics": "cust-harbor-logistics",
    "millcreekFamily": "cust-millcreek-family",
    "lakeshoreVet": "cust-lakeshore-vet",
    "eastsideAuto": "cust-eastside-auto",
    "edinboroOffice": "cust-edinboro-office",
    "northcoastRestaurant": "cust-northcoast-restaurant",
}

ROUTE_IDS = {
    "erp104": "rt-erp-104",
    "erp112": "rt-erp-112",
    "erp118": "rt-erp-118",
    "erp121": "rt-erp-121",
    "erp127": "rt-erp-127",
}

# The simulated operating date used across all demo data (Erie observes EDT in June).
SEED_OPERATING_DATE = "2026-06-08"
OPERATING_DATE = date.fromisoformat(SEED_OPERATING_DATE)
TZ = "-04:00"


def at(hhmm: str) -> datetime:
    """Timestamp on the operating date, e.g. at('08:30') -> 2026-06-08T08:30:00-04:00."""
    return datetime.fromisoformat(f"{SEED_OPERATING_DATE}T{hhmm}:00{TZ}")


def ts(iso: str) -> datetime:
    return datetime.fromisoformat(iso)
