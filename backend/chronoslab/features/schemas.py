"""Configuration for time-series feature engineering."""

from pydantic import BaseModel, Field, field_validator


class FeatureConfig(BaseModel):
    """Control historical and calendar feature generation."""

    lags: list[int] = Field(default_factory=lambda: [1, 2, 3, 6, 12, 24, 48, 168])

    rolling_windows: list[int] = Field(default_factory=lambda: [6, 12, 24, 48, 168])

    exponential_spans: list[int] = Field(default_factory=lambda: [12, 24, 48])

    calendar_features: bool = True
    cyclical_encoding: bool = True

    @field_validator(
        "lags",
        "rolling_windows",
        "exponential_spans",
    )
    @classmethod
    def validate_windows(cls, values):
        if any(value < 1 for value in values):
            raise ValueError("Feature windows must be positive.")

        return sorted(set(values))
