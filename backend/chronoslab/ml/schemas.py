"""Validated machine learning model configurations."""

from typing import Literal

from pydantic import BaseModel, Field

from chronoslab.features.schemas import FeatureConfig
from chronoslab.preprocessing.schemas import PreprocessingConfig


class MLModelConfig(BaseModel):
    """Configuration for machine learning forecasters."""

    model: Literal[
        "linear_regression",
        "ridge",
        "random_forest",
        "extra_trees",
        "gradient_boosting",
        "hist_gradient_boosting",
        "xgboost",
    ] = "ridge"

    random_seed: int = 42

    n_estimators: int = Field(default=100, ge=1, le=2000)

    max_depth: int = Field(default=6, ge=1, le=30)

    learning_rate: float = Field(default=0.05, gt=0, le=1)

    alpha: float = Field(default=1.0, ge=0)

    min_samples_leaf: int = Field(default=2, ge=1)

    n_jobs: int = Field(default=2, ge=1, le=16)

    feature_config: FeatureConfig = Field(default_factory=FeatureConfig)

    preprocessing: PreprocessingConfig = Field(default_factory=PreprocessingConfig)


class OptimizationConfig(BaseModel):
    """Chronological hyperparameter search settings."""

    folds: int = Field(default=3, ge=2, le=10)
    horizon: int = Field(default=24, ge=1, le=1000)
    max_trials: int = Field(default=10, ge=1, le=100)
    random_seed: int = 42
