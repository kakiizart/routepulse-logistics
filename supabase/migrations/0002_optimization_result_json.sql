-- ============================================================================
-- RoutePulse Logistics — optimization job result payload
-- The OR-Tools task stores the full run output (routes, stop sequences, KPIs)
-- as JSON so GET /optimization/jobs/{id} and the save step can replay it
-- without re-solving.
-- ============================================================================

alter table optimization_jobs
  add column if not exists result_json jsonb;
