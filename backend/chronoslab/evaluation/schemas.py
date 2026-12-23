"""Configuration and results for forecasting backtests."""

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class BacktestConfig(BaseModel):
    """Configure chronological forecasting experiments."""

    mode: Literal["expanding", "sliding"] = "expanding"

    initial_train_size: int = Field(default=336, ge=30)
    horizon: int = Field(default=24, ge=1, le=1000)
    step_size: int = Field(default=24, ge=1)

    max_folds: int = Field(default=5, ge=1, le=100)

    seasonal_period: int = Field(default=24, ge=1)

    gap: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def validate_horizon(self):
        if self.horizon + self.gap > 1000:
            raise ValueError("Horizon and gap cannot exceed 1000.")

        return self


class BacktestFold(BaseModel):
    """Results from one historical forecasting origin."""

    fold: int

    train_start: int
    train_end: int

    test_start: int
    test_end: int

    training_observations: int
    evaluated_observations: int

    metrics: dict[str, float | None]

    actual: list[float | None]
    predicted: list[float]

    timestamps: list[str]

    lower_bound: list[float] | None = None
    upper_bound: list[float] | None = None

    training_seconds: float
    prediction_seconds: float

    interval_metrics: dict = Field(default_factory=dict)


class BacktestResult(BaseModel):
    """Aggregated forecasting experiment results."""

    model_name: str
    mode: str

    completed_folds: int
    total_predictions: int

    mean_metrics: dict[str, float | None]
    std_metrics: dict[str, float | None]

    pooled_metrics: dict[str, float | None]

    horizon_metrics: list[dict] = Field(default_factory=list)

    folds: list[BacktestFold]

    total_training_seconds: float
    total_prediction_seconds: float
    total_seconds: float
