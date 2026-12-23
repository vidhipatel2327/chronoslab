"""Configuration schemas for temporal preprocessing."""

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class SplitConfig(BaseModel):
    """Chronological dataset partition configuration."""

    train_ratio: float = Field(default=0.70, gt=0, lt=1)
    validation_ratio: float = Field(default=0.15, gt=0, lt=1)
    test_ratio: float = Field(default=0.15, gt=0, lt=1)

    gap: int = Field(default=0, ge=0)
    minimum_train_rows: int = Field(default=30, ge=1)

    @model_validator(mode="after")
    def validate_ratios(self):
        total = self.train_ratio + self.validation_ratio + self.test_ratio

        if abs(total - 1.0) > 1e-8:
            raise ValueError("Split ratios must sum to 1.")

        return self


class PreprocessingConfig(BaseModel):
    """Configurable numeric preprocessing strategies."""

    missing_strategy: Literal["median", "mean", "forward_fill", "zero"] = "forward_fill"

    scaling: Literal["none", "standard", "robust", "minmax"] = "standard"

    clip_outliers: bool = False
    iqr_multiplier: float = Field(default=1.5, gt=0)
    add_missing_indicators: bool = True
