"""Request schemas for advanced analytical operations."""

from pydantic import BaseModel, Field

from chronoslab.api.schemas import DatasetSelection, ModelSelection
from chronoslab.explainability.schemas import (
    ExplanationConfig,
    ScenarioConfig,
)


class ExplainabilityRequest(DatasetSelection):
    """Configure historical model explanations."""

    model: ModelSelection = Field(
        default_factory=lambda: ModelSelection(
            family="machine_learning",
            parameters={"model": "ridge"},
        )
    )

    explanation: ExplanationConfig = Field(default_factory=ExplanationConfig)

    include_permutation: bool = True

    permutation_observations: int = Field(default=100, ge=2, le=1000)


class ScenarioRequest(DatasetSelection):
    """Configure hypothetical forecasting scenarios."""

    model: ModelSelection = Field(
        default_factory=lambda: ModelSelection(
            family="machine_learning",
            parameters={"model": "ridge"},
        )
    )

    scenarios: list[ScenarioConfig] = Field(min_length=1, max_length=20)

    horizon: int = Field(default=24, ge=1, le=168)


class SensitivityRequest(DatasetSelection):
    """Configure systematic sensitivity analysis."""

    model: ModelSelection = Field(
        default_factory=lambda: ModelSelection(
            family="machine_learning",
            parameters={"model": "ridge"},
        )
    )

    magnitudes: list[float] = Field(
        default_factory=lambda: [-20, -10, -5, 0, 5, 10, 20],
        min_length=1,
        max_length=20,
    )

    affected_observations: int = Field(default=24, ge=1, le=10000)

    horizon: int = Field(default=24, ge=1, le=168)


class ExperimentComparisonRequest(BaseModel):
    """Compare selected persistent experiments."""

    experiment_ids: list[str] = Field(min_length=2, max_length=100)

    metric: str = Field(
        default="rmse",
        pattern=r"^(rmse|mae|mse|mape|smape|mase)$",
    )


class RegisteredForecastRequest(BaseModel):
    """Forecast using an existing registered model."""

    horizon: int = Field(default=24, ge=1, le=1000)
