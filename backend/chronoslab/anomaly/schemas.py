"""Configuration and results for anomaly detection."""

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class AnomalyConfig(BaseModel):
    """Validated anomaly detection configuration."""

    method: Literal[
        "zscore",
        "modified_zscore",
        "iqr",
        "rolling_zscore",
        "isolation_forest",
        "local_outlier_factor",
        "cusum",
        "ensemble",
    ] = "ensemble"

    threshold: float = Field(default=3.0, gt=0)
    contamination: float = Field(default=0.01, gt=0, le=0.5)

    rolling_window: int = Field(default=48, ge=3)
    iqr_multiplier: float = Field(default=1.5, gt=0)

    n_estimators: int = Field(default=100, ge=1, le=1000)

    n_neighbors: int = Field(default=20, ge=2)

    cusum_drift: float = Field(default=0.5, gt=0)
    cusum_threshold: float = Field(default=5.0, gt=0)

    random_seed: int = 42

    ensemble_methods: list[str] = Field(
        default_factory=lambda: [
            "modified_zscore",
            "rolling_zscore",
            "isolation_forest",
            "local_outlier_factor",
        ]
    )

    minimum_votes: int = Field(default=2, ge=1)

    @model_validator(mode="after")
    def validate_ensemble(self):
        allowed = {
            "zscore",
            "modified_zscore",
            "iqr",
            "rolling_zscore",
            "isolation_forest",
            "local_outlier_factor",
        }

        if not self.ensemble_methods:
            raise ValueError("Ensemble methods cannot be empty.")

        if set(self.ensemble_methods) - allowed:
            raise ValueError("Unsupported ensemble method.")

        if len(set(self.ensemble_methods)) != len(self.ensemble_methods):
            raise ValueError("Ensemble methods must be unique.")

        if self.minimum_votes > len(self.ensemble_methods):
            raise ValueError("Minimum votes exceed ensemble size.")

        return self


class AnomalyPoint(BaseModel):
    """Individual detected anomaly."""

    position: int = Field(ge=0)
    timestamp: str
    value: float
    score: float = Field(ge=0, le=1)

    severity: Literal["low", "medium", "high", "critical"]

    methods: list[str] = Field(default_factory=list)


class AnomalyResult(BaseModel):
    """Standardized anomaly detection result."""

    method: str
    observations: int = Field(ge=1)
    evaluated_observations: int = Field(ge=0)

    anomaly_count: int = Field(ge=0)
    anomaly_percentage: float = Field(ge=0, le=100)

    labels: list[bool]
    scores: list[float]
    valid_mask: list[bool]

    anomalies: list[AnomalyPoint] = Field(default_factory=list)

    execution_seconds: float = Field(ge=0)

    metadata: dict = Field(default_factory=dict)
