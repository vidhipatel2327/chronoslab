"""Trusted local model registry endpoints."""

from fastapi import APIRouter, Request

from chronoslab.api.advanced_schemas import (
    RegisteredForecastRequest,
)
from chronoslab.registry.manager import ModelRegistry

router = APIRouter(
    prefix="/registry",
    tags=["Model Registry"],
)


@router.get("")
def list_models(
    request: Request,
    name: str | None = None,
):
    """List locally registered model versions."""

    return ModelRegistry(request.app.state.database).list(name=name)


@router.get("/{model_id}")
def get_model(
    model_id: str,
    request: Request,
):
    """Retrieve registered model metadata."""

    return ModelRegistry(request.app.state.database).get(model_id)


@router.get("/{model_id}/verify")
def verify_model(
    model_id: str,
    request: Request,
):
    """Verify stored model artifact integrity."""

    registry = ModelRegistry(request.app.state.database)

    return {
        "model_id": model_id,
        "integrity_verified": registry.verify(model_id),
    }


@router.post("/{model_id}/archive")
def archive_model(
    model_id: str,
    request: Request,
):
    """Archive a registered model version."""

    return ModelRegistry(request.app.state.database).archive(model_id)


@router.post("/{model_id}/forecast", status_code=202)
def registered_forecast(
    model_id: str,
    payload: RegisteredForecastRequest,
    request: Request,
):
    """Generate forecasts from a trusted registered model."""

    database = request.app.state.database

    def operation(progress):
        progress(15, "Verifying registered model")

        registry = ModelRegistry(database)

        model = registry.load(
            model_id,
            trusted=True,
        )

        progress(50, "Generating forecast")

        forecast = model.forecast(payload.horizon)

        progress(95, "Preparing forecast results")

        return {
            "registered_model_id": model_id,
            "mode": "registered_model",
            "forecast": forecast.model_dump(mode="json"),
        }

    return request.app.state.jobs.submit(
        "Registered model forecast",
        operation,
    )
