"""Optimization-job endpoints: run the OR-Tools solver, read jobs, save routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import Principal, require_dispatcher_or_admin
from app.schemas import (
    OptimizationJob,
    OptimizationRunRequest,
    OptimizationRunResult,
    SaveOptimizationResult,
)
from app.services import optimization as optimization_service

router = APIRouter(prefix="/optimization", tags=["optimization"])


@router.get("/jobs", response_model=list[OptimizationJob])
async def list_jobs(
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> list[OptimizationJob]:
    return await optimization_service.list_jobs(principal.org_id)


@router.post("/jobs", response_model=OptimizationRunResult)
@router.post("/run", response_model=OptimizationRunResult, include_in_schema=False)
async def create_job(
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
    request: OptimizationRunRequest | None = None,
) -> OptimizationRunResult:
    """Run a Vehicle Routing Problem over the plannable shipments and active fleet.

    `/run` is a backwards-compatible alias for older docs; `/jobs` is canonical.
    The job record is persisted either way; a `failed` status (e.g. no pending
    shipments) is reported in the body, not as an HTTP error.
    """
    return await optimization_service.run_job(
        request or OptimizationRunRequest(),
        org_id=principal.org_id,
        requester_id=principal.user_id,
    )


@router.get("/jobs/{job_id}", response_model=OptimizationJob)
async def get_job(
    job_id: str,
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> OptimizationJob:
    job = await optimization_service.get_job(job_id, principal.org_id)
    if job is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Job {job_id} not found.")
    return job


@router.post("/jobs/{job_id}/save", response_model=SaveOptimizationResult)
async def save_job(
    job_id: str,
    principal: Annotated[Principal, Depends(require_dispatcher_or_admin)],
) -> SaveOptimizationResult:
    """Persist a completed run as routes + route_stops (idempotent for demo use)."""
    try:
        saved = await optimization_service.save_job(job_id, principal.org_id)
    except optimization_service.OptimizationError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    if saved is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"Job {job_id} not found.")
    return saved
