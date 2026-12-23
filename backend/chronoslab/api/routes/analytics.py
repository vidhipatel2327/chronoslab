"""Background forecasting and analytical API endpoints."""

from fastapi import APIRouter, Request

from chronoslab.api.schemas import (
    AnomalyRequest,
    BacktestRequest,
    ForecastRequest,
)
from chronoslab.services.analytics import (
    run_anomaly,
    run_backtest,
    run_forecast,
)

router = APIRouter(
    tags=["Analytics"],
)


@router.post("/forecast", status_code=202)
def forecast(
    payload: ForecastRequest,
    request: Request,
):
    """Submit a background forecasting operation."""

    database = request.app.state.database

    return request.app.state.jobs.submit(
        "Forecasting",
        lambda progress: run_forecast(
            payload,
            database,
            progress,
        ),
    )


@router.post("/anomalies", status_code=202)
def anomalies(
    payload: AnomalyRequest,
    request: Request,
):
    """Submit a background anomaly detection operation."""

    return request.app.state.jobs.submit(
        "Anomaly detection",
        lambda progress: run_anomaly(
            payload,
            progress,
        ),
    )


@router.post("/backtest", status_code=202)
def backtest(
    payload: BacktestRequest,
    request: Request,
):
    """Submit a chronological model comparison."""

    return request.app.state.jobs.submit(
        "Model backtesting",
        lambda progress: run_backtest(
            payload,
            progress,
        ),
    )
