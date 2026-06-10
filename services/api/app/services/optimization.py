"""Optimization-job reads. Solver execution arrives with the OR-Tools task."""

from app.db.fixtures import SAMPLE_OPTIMIZATION_JOBS
from app.schemas import OptimizationJob


def list_jobs() -> list[OptimizationJob]:
    return SAMPLE_OPTIMIZATION_JOBS


def get_job(job_id: str) -> OptimizationJob | None:
    return next((j for j in SAMPLE_OPTIMIZATION_JOBS if j.id == job_id), None)
