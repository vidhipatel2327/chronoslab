"""Validated forecasting configuration and result schemas."""

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ForecastConfig(BaseModel):
    """Configuration shared by forecasting models."""

    horizon: int = Field(default=24, ge=1, le=1000)
    confidence_level: float = Field(default=0.95, gt=0, lt=1)
    seasonal_period: int = Field(default=24, ge=2)
    moving_average_window: int = Field(default=12, ge=1)


class StatisticalModelConfig(BaseModel):
    """Configuration for statistical forecasting algorithms."""

    model: Literal[
        "naive",
        "seasonal_naive",
        "drift",
        "moving_average",
        "simple_exponential",
        "holt",
        "holt_winters",
        "arima",
        "sarima",
    ] = "naive"

    order: tuple[int, int, int] = (1, 1, 1)
    seasonal_order: tuple[int, int, int, int] = (1, 0, 1, 24)

    trend: Literal["add", "mul"] = "add"
    seasonal: Literal["add", "mul"] = "add"
    damped_trend: bool = False

    @model_validator(mode="after")
    def validate_orders(self):
        if any(value < 0 for value in self.order):
            raise ValueError("ARIMA orders cannot be negative.")

        if any(value < 0 for value in self.seasonal_order):
            raise ValueError("Seasonal orders cannot be negative.")

        if self.seasonal_order[3] < 2:
            raise ValueError("Seasonal period must be at least two.")

        return self


class ForecastResult(BaseModel):
    """Standardized result returned by forecasting models."""

    model_name: str
    horizon: int = Field(ge=1)

    predictions: list[float]
    timestamps: list[str] = Field(default_factory=list)

    lower_bound: list[float] | None = None
    upper_bound: list[float] | None = None

    confidence_level: float | None = None
    interval_method: str | None = None

    training_seconds: float = Field(default=0, ge=0)
    prediction_seconds: float = Field(default=0, ge=0)

    training_observations: int = Field(ge=1)

    metadata: dict = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_lengths(self):
        if len(self.predictions) != self.horizon:
            raise ValueError("Prediction length must match horizon.")

        if self.timestamps and len(self.timestamps) != self.horizon:
            raise ValueError("Timestamp length must match horizon.")

        if (self.lower_bound is None) != (self.upper_bound is None):
            raise ValueError("Both interval bounds are required.")

        if self.lower_bound is not None:
            if len(self.lower_bound) != self.horizon:
                raise ValueError("Invalid lower bound length.")

            if len(self.upper_bound) != self.horizon:
                raise ValueError("Invalid upper bound length.")

            if any(
                lower > upper
                for lower, upper in zip(
                    self.lower_bound,
                    self.upper_bound,
                    strict=True,
                )
            ):
                raise ValueError("Invalid prediction interval.")

        return self
