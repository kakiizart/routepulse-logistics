"""Analytics endpoints for the dispatcher dashboards."""

from fastapi import APIRouter

from app.schemas import AnalyticsOverview, KpiSnapshot
from app.services import analytics as analytics_service

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/kpis", response_model=KpiSnapshot)
async def get_kpis() -> KpiSnapshot:
    return await analytics_service.get_kpi_snapshot()


@router.get("/overview", response_model=AnalyticsOverview)
async def get_overview() -> AnalyticsOverview:
    return await analytics_service.get_overview()
