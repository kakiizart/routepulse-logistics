"""Customers — mirror packages/shared/src/sample-data/customers.ts.

Fictional businesses at plausible Erie, PA addresses.
"""

from app.db.fixtures.ids import CUSTOMER_IDS
from app.schemas import Address, Customer, LatLng

SAMPLE_CUSTOMERS: list[Customer] = [
    Customer(
        id=CUSTOMER_IDS["bayfrontMedical"],
        name="Bayfront Medical Supply",
        address=Address(line1="235 W Bayfront Pkwy", city="Erie", state="PA", postal_code="16507"),
        location=LatLng(latitude=42.1428, longitude=-80.0901),
        contact_name="Sarah Mitchell",
        contact_phone="+1-814-555-2350",
        contact_email="orders@bayfrontmedical.example",
        delivery_instructions="Loading dock on the east side. Buzz for the supply coordinator.",
    ),
    Customer(
        id=CUSTOMER_IDS["erieDental"],
        name="Erie Dental Group",
        address=Address(line1="4520 Peach St", city="Erie", state="PA", postal_code="16509"),
        location=LatLng(latitude=42.0639, longitude=-80.0948),
        contact_name="Dana Whitfield",
        contact_phone="+1-814-555-4520",
        contact_email="frontdesk@eriedental.example",
        delivery_instructions="Front entrance only — front desk signs for all packages.",
    ),
    Customer(
        id=CUSTOMER_IDS["presqueIslePharmacy"],
        name="Presque Isle Pharmacy",
        address=Address(line1="301 Peninsula Dr", city="Erie", state="PA", postal_code="16505"),
        location=LatLng(latitude=42.1493, longitude=-80.1078),
        contact_name="Tom Okafor",
        contact_phone="+1-814-555-0301",
        contact_email="pharmacist@piepharmacy.example",
        delivery_instructions="Refrigerated items go straight to the pharmacist on duty.",
    ),
    Customer(
        id=CUSTOMER_IDS["lakeviewClinic"],
        name="Lakeview Clinic",
        address=Address(line1="1812 W Lake Rd", city="Erie", state="PA", postal_code="16505"),
        location=LatLng(latitude=42.115, longitude=-80.1182),
        contact_name="Renee Caldwell",
        contact_phone="+1-814-555-1812",
        contact_email="reception@lakeviewclinic.example",
        delivery_instructions="Side entrance after 11 AM; reception locks the lobby for lunch.",
    ),
    Customer(
        id=CUSTOMER_IDS["harborLogistics"],
        name="Harbor Logistics",
        address=Address(line1="100 E Bayfront Pkwy", city="Erie", state="PA", postal_code="16507"),
        location=LatLng(latitude=42.1419, longitude=-80.0782),
        contact_name="Mike Brennan",
        contact_phone="+1-814-555-0100",
        contact_email="dispatch@harborlogistics.example",
        delivery_instructions="Bay 4 — driver checks in at the security shed first.",
    ),
    Customer(
        id=CUSTOMER_IDS["millcreekFamily"],
        name="Millcreek Family Practice",
        address=Address(line1="3330 Liberty St", city="Erie", state="PA", postal_code="16508"),
        location=LatLng(latitude=42.0921, longitude=-80.0995),
        contact_name="Priya Natarajan",
        contact_phone="+1-814-555-3330",
        contact_email="office@millcreekfp.example",
        delivery_instructions=(
            "Lab samples must be handed directly to a nurse — do not leave at desk."
        ),
    ),
    Customer(
        id=CUSTOMER_IDS["lakeshoreVet"],
        name="Lakeshore Veterinary",
        address=Address(line1="5118 West Ridge Rd", city="Erie", state="PA", postal_code="16506"),
        location=LatLng(latitude=42.1212, longitude=-80.1654),
        contact_name="Gail Sorensen",
        contact_phone="+1-814-555-5118",
        contact_email="admin@lakeshorevet.example",
        delivery_instructions="Park in client lot, ring after-hours bell if before 8 AM.",
    ),
    Customer(
        id=CUSTOMER_IDS["eastsideAuto"],
        name="Eastside Auto Parts",
        address=Address(line1="2901 Buffalo Rd", city="Erie", state="PA", postal_code="16510"),
        location=LatLng(latitude=42.1361, longitude=-80.0454),
        contact_name="Ray Dombrowski",
        contact_phone="+1-814-555-2901",
        delivery_instructions="Heavy boxes go to the rear roll-up door, not the showroom counter.",
    ),
    Customer(
        id=CUSTOMER_IDS["edinboroOffice"],
        name="Edinboro Office Solutions",
        address=Address(line1="412 East 12th St", city="Erie", state="PA", postal_code="16503"),
        location=LatLng(latitude=42.1277, longitude=-80.0731),
        contact_name="Lauren Petty",
        contact_phone="+1-814-555-0412",
        contact_email="receiving@edinborooffice.example",
        delivery_instructions="Receiving accepts packages 9 AM – 4 PM only.",
    ),
    Customer(
        id=CUSTOMER_IDS["northcoastRestaurant"],
        name="Northcoast Restaurant Supply",
        address=Address(line1="1640 East Lake Rd", city="Erie", state="PA", postal_code="16511"),
        location=LatLng(latitude=42.1471, longitude=-80.02),
        contact_name="Carl Janssen",
        contact_phone="+1-814-555-1640",
        contact_email="orders@northcoastsupply.example",
        delivery_instructions="Refrigerated drops: walk-in cooler is at the rear of the warehouse.",
    ),
]
