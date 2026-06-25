"""Analytics endpoints for the dispatcher dashboards."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query

from app.core.auth import Principal, require_dispatcher_or_admin
from app.schemas import AnalyticsOverview, KpiSnapshot, TimeSeriesResponse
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


@router.get("/time-series", response_model=TimeSeriesResponse)
async def get_time_series(
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
    metric: Literal["on_time_rate", "miles_saved"] = Query(
        ..., description="Which KPI to return weekly buckets for"
    ),
    weeks: int = Query(default=8, ge=1, le=12, description="How many weeks of history"),
) -> TimeSeriesResponse:
    return await analytics_service.get_time_series(metric, weeks, principal.org_id)
