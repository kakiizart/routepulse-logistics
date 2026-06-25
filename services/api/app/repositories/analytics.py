"""Analytics reads from Postgres (pre-aggregated analytics_snapshots rows)."""

from app.db.postgres import postgres
from app.repositories.base import eastern, org_uuid
from app.schemas import KpiSnapshot
from app.schemas.analytics import KpiKey, TimeSeriesMetric, TimeSeriesResponse

_SELECT_DAILY = """
select snapshot_date, total_deliveries, on_time_rate_pct, on_time_rate_range,
       miles_saved, fuel_cost_saved_usd, late_risk_reduction_pct,
       driver_efficiency_pct, route_efficiency_pct, avg_stops_per_hour, created_at
from analytics_snapshots
where period = 'daily'
  and ($1::uuid is null or organization_id = $1::uuid)
order by snapshot_date desc
limit 1
"""


_SELECT_TIME_SERIES = """
SELECT
    date_trunc('week', snapshot_date)::date AS week_start,
    ROUND(AVG(on_time_rate_pct)::numeric, 1) AS avg_on_time,
    ROUND(SUM(miles_saved)::numeric, 1) AS total_miles
FROM analytics_snapshots
WHERE period = 'daily'
  AND ($1::uuid IS NULL OR organization_id = $1::uuid)
  AND snapshot_date >= CURRENT_DATE - make_interval(weeks => $2::int)
GROUP BY week_start
ORDER BY week_start ASC
"""


async def get_time_series(
    metric: TimeSeriesMetric, weeks: int, org_id: str | None
) -> TimeSeriesResponse | None:
    rows = await postgres.fetch(_SELECT_TIME_SERIES, org_uuid(org_id), weeks)
    if not rows:
        return None
    col = "avg_on_time" if metric == "on_time_rate" else "total_miles"
    unit = "%" if metric == "on_time_rate" else "mi"
    labels = [f"{row['week_start'].strftime('%b')} {row['week_start'].day}" for row in rows]
    values = [float(row[col]) for row in rows]
    return TimeSeriesResponse(metric=metric, period="week", labels=labels, values=values, unit=unit)


async def get_daily_kpi_snapshot(org_id: str | None) -> KpiSnapshot | None:
    """Latest daily snapshot mapped onto the shared KpiSnapshot shape, if any."""
    rows = await postgres.fetch(_SELECT_DAILY, org_uuid(org_id))
    if not rows:
        return None
    row = rows[0]

    values: dict[KpiKey, float] = {
        "deliveriesToday": float(row["total_deliveries"]),
        "onTimeDeliveryPct": float(row["on_time_rate_pct"]),
        "milesSaved": float(row["miles_saved"]),
        "fuelCostSavedUsd": float(row["fuel_cost_saved_usd"]),
        "lateRiskReductionPct": float(row["late_risk_reduction_pct"]),
    }
    if row["driver_efficiency_pct"] is not None:
        values["driverEfficiencyPct"] = float(row["driver_efficiency_pct"])
    if row["route_efficiency_pct"] is not None:
        values["routeEfficiencyPct"] = float(row["route_efficiency_pct"])
    if row["avg_stops_per_hour"] is not None:
        values["avgStopsPerHour"] = float(row["avg_stops_per_hour"])

    ranges: dict[KpiKey, str] | None = None
    if row["on_time_rate_range"] is not None:
        ranges = {"onTimeDeliveryPct": row["on_time_rate_range"]}

    return KpiSnapshot(generated_at=eastern(row["created_at"]), values=values, ranges=ranges)
