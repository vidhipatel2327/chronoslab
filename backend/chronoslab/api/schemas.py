"""Validated analytical API request models."""

from typing import Literal

from pydantic import BaseModel, Field

from chronoslab.anomaly.schemas import AnomalyConfig
from chronoslab.evaluation.schemas import BacktestConfig
from chronoslab.forecasting.schemas import ForecastConfig


class DatasetSelection(BaseModel):
    """Select a time-series dataset and target."""

    dataset_id: str
    timestamp_column: str
    target_column: str

    frequency: str | None = None

    history_limit: int = Field(
        default=1440,
        ge=30,
        le=50000,
    )


class ModelSelection(BaseModel):
    """Select a forecasting model family."""

    family: Literal[
        "statistical",
        "machine_learning",
        "deep_learning",
    ] = "statistical"

    parameters: dict = Field(default_factory=dict)


class ForecastRequest(DatasetSelection):
    """Configure a forecasting operation."""

    model: ModelSelection = Field(default_factory=ModelSelection)

    forecast: ForecastConfig = Field(default_factory=ForecastConfig)

    evaluate: bool = True

    experiment_name: str = Field(
        default="Forecast experiment",
        min_length=1,
        max_length=150,
    )

    register_model: bool = False


class AnomalyRequest(DatasetSelection):
    """Configure anomaly detection."""

    anomaly: AnomalyConfig = Field(default_factory=AnomalyConfig)


class BacktestRequest(DatasetSelection):
    """Configure a multi-model historical benchmark."""

    models: dict[str, ModelSelection] = Field(
        min_length=1,
        max_length=19,
    )

    backtest: BacktestConfig = Field(default_factory=BacktestConfig)

    baseline: str | None = None
