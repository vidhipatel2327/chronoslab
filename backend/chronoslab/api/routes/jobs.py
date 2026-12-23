"""Background job monitoring endpoints."""

from fastapi import APIRouter, Request

router = APIRouter(
    prefix="/jobs",
    tags=["Background Jobs"],
)


@router.get("")
def list_jobs(request: Request):
    """List current background operations."""

    return request.app.state.jobs.list_jobs()


@router.get("/{job_id}")
def get_job(job_id: str, request: Request):
    """Retrieve progress and completed results."""

    return request.app.state.jobs.get(job_id)
