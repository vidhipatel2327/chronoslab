"""Persistent experiment management endpoints."""

from typing import Literal

from fastapi import APIRouter, Query, Request

from chronoslab.api.advanced_schemas import (
    ExperimentComparisonRequest,
)
from chronoslab.core.exceptions import ExperimentError
from chronoslab.experiments.manager import ExperimentManager

router = APIRouter(
    prefix="/experiments",
    tags=["Experiments"],
)


@router.get("")
def list_experiments(
    request: Request,
    status: Literal[
        "pending",
        "running",
        "completed",
        "failed",
        "cancelled",
    ]
    | None = None,
    limit: int = Query(default=100, ge=1, le=1000),
):
    """Retrieve persistent experiment history."""

    manager = ExperimentManager(request.app.state.database)

    return manager.list(
        status=status,
        limit=limit,
    )


@router.post("/compare")
def compare_experiments(
    payload: ExperimentComparisonRequest,
    request: Request,
):
    """Compare compatible completed experiments."""

    manager = ExperimentManager(request.app.state.database)

    records = [manager.get(identifier) for identifier in payload.experiment_ids]

    if len({record.dataset_hash for record in records}) > 1:
        raise ExperimentError("Experiments must use the same dataset fingerprint.")

    evaluation_settings = {
        (
            record.configuration.get("horizon"),
            record.configuration.get("seasonal_period"),
        )
        for record in records
    }

    if len(evaluation_settings) > 1:
        raise ExperimentError("Experiments use different evaluation settings.")

    return {
        "metric": payload.metric,
        "results": manager.compare(
            payload.experiment_ids,
            payload.metric,
        ),
    }


@router.get("/{experiment_id}")
def get_experiment(
    experiment_id: str,
    request: Request,
):
    """Retrieve a specific experiment."""

    return ExperimentManager(request.app.state.database).get(experiment_id)
