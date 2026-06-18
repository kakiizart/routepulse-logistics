"""Row-mapping helpers shared by repositories."""

import uuid
from datetime import datetime
from zoneinfo import ZoneInfo

# All demo data lives in Erie, PA. asyncpg returns timestamptz in UTC; convert to
# Eastern so API timestamps read like the rest of the project (…T11:18:00-04:00).
EASTERN = ZoneInfo("America/New_York")


def parse_uuid(value: str) -> uuid.UUID | None:
    """Path params arrive as strings; non-UUIDs mean 'no such row', not a 500."""
    try:
        return uuid.UUID(value)
    except ValueError:
        return None


def org_uuid(org_id: str | None) -> uuid.UUID | None:
    """Convert an org_id string to UUID for parameterised queries.

    Pass the return value as a $N parameter in SQL that uses the pattern:
        ($N::uuid IS NULL OR organization_id = $N::uuid)
    When org_id is None (service-account path) PostgreSQL sees NULL and the
    condition evaluates TRUE, so all rows are returned.
    """
    return uuid.UUID(org_id) if org_id is not None else None


def eastern(dt: datetime) -> datetime:
    return dt.astimezone(EASTERN)


def eastern_or_none(dt: datetime | None) -> datetime | None:
    return None if dt is None else dt.astimezone(EASTERN)
