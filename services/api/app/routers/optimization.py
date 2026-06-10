"""Optimization-job endpoints. Solver execution lands with the OR-Tools task."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import OptimizationJob
from app.services import optimization as optimization_service

router = APIRouter(prefix="/optimization", tags=["optimization"])


@router.get("/jobs", response_model=list[OptimizationJob])
def list_jobs() -> list[OptimizationJob]:
    return optimization_service.list_jobs()


@router.get("/jobs/{job_id}", response_model=OptimizationJob)
def get_job(job_id: str) -> OptimizationJob:
    job = optimization_service.get_job(job_id)
    if job is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Job {job_id} not found.")
    return job


@router.post("/jobs", status_code=status.HTTP_501_NOT_IMPLEMENTED)
def create_job() -> dict[str, str]:
    """Placeholder until the OR-Tools solver task lands."""
    return {"detail": "Route optimization is not implemented yet (planned: OR-Tools task)."}
