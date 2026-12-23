"""Configuration for explainable AI and scenario analysis."""

from typing import Literal

from pydantic import BaseModel, Field


class ExplanationConfig(BaseModel):
    """Control model explanation complexity."""

    background_size: int = Field(default=32, ge=2, le=200)
    sample_size: int = Field(default=20, ge=1, le=200)
    permutation_repeats: int = Field(default=5, ge=1, le=50)
    random_seed: int = 42


class FeatureContribution(BaseModel):
    """Contribution of a feature to a prediction."""

    feature: str
    value: float
    contribution: float


class LocalExplanation(BaseModel):
    """Explanation of an individual model prediction."""

    prediction: float
    base_value: float
    contributions: list[FeatureContribution]
    reconstruction_error: float
    method: str


class ScenarioConfig(BaseModel):
    """Hypothetical historical modification."""

    name: str = Field(min_length=1, max_length=100)

    operation: Literal[
        "percentage",
        "absolute",
        "replace",
    ] = "percentage"

    magnitude: float = Field(
        default=10.0,
        allow_inf_nan=False,
    )

    affected_observations: int = Field(default=24, ge=1, le=10000)
