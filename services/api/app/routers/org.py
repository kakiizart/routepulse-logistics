"""Organization endpoints."""

import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import Principal, get_principal
from app.db.postgres import postgres
from app.schemas.org import OrgOut

router = APIRouter(prefix="/org", tags=["org"])

# Demo fallback — replace with real DB query when Postgres is available.
_SAMPLE_ORG = OrgOut(
    id="c0000000-0000-4000-a000-000000000001",
    name="Erie Distribution Hub",
    timezone="America/New_York",
    created_at=datetime(2023, 1, 1, tzinfo=UTC),
)


@router.get("", response_model=OrgOut)
async def get_org(
    principal: Annotated[Principal, Depends(get_principal)],
) -> OrgOut:
    if principal.org_id is None:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            detail="No organization context for this account.",
        )
    if not postgres.available:
        return _SAMPLE_ORG
    rows = await postgres.fetch(
        "SELECT id, name, timezone, created_at FROM organizations WHERE id = $1",
        uuid.UUID(principal.org_id),
    )
    if not rows:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Organization not found.")
    row = rows[0]
    return OrgOut(
        id=str(row["id"]),
        name=row["name"],
        timezone=row["timezone"],
        created_at=row["created_at"],
    )
