"""Explainable AI and hypothetical scenario endpoints."""

from fastapi import APIRouter, Request

from chronoslab.api.advanced_schemas import (
    ExplainabilityRequest,
    ScenarioRequest,
    SensitivityRequest,
)
from chronoslab.services.advanced_analytics import (
    run_explainability,
    run_scenarios,
    run_sensitivity,
)

router = APIRouter(
    prefix="/explainability",
    tags=["Explainable AI"],
)


@router.post("/shap", status_code=202)
def explain(
    payload: ExplainabilityRequest,
    request: Request,
):
    """Submit a SHAP explanation operation."""

    return request.app.state.jobs.submit(
        "Explainable AI",
        lambda progress: run_explainability(payload, progress),
    )


@router.post("/scenarios", status_code=202)
def scenarios(
    payload: ScenarioRequest,
    request: Request,
):
    """Submit hypothetical scenario analysis."""

    return request.app.state.jobs.submit(
        "What-if simulation",
        lambda progress: run_scenarios(payload, progress),
    )


@router.post("/sensitivity", status_code=202)
def sensitivity(
    payload: SensitivityRequest,
    request: Request,
):
    """Submit systematic sensitivity analysis."""

    return request.app.state.jobs.submit(
        "Sensitivity analysis",
        lambda progress: run_sensitivity(payload, progress),
    )
