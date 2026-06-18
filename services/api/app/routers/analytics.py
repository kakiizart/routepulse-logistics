"""Analytics endpoints for the dispatcher dashboards."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.auth import Principal, require_dispatcher_or_admin
from app.schemas import AnalyticsOverview, KpiSnapshot
from app.services import analytics as analytics_service

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/kpis", response_model=KpiSnapshot)
async def get_kpis(
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> KpiSnapshot:
    return await analytics_service.get_kpi_snapshot(principal.org_id)


@router.get("/overview", response_model=AnalyticsOverview)
async def get_overview(
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> AnalyticsOverview:
    return await analytics_service.get_overview(principal.org_id)
