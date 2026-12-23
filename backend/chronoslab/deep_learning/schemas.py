"""Configuration for neural network forecasting."""

from typing import Literal

from pydantic import BaseModel, Field


class DeepLearningConfig(BaseModel):
    """Validated neural network training configuration."""

    model: Literal["lstm", "gru", "mlp"] = "lstm"

    lookback: int = Field(default=48, ge=2, le=1000)
    hidden_size: int = Field(default=64, ge=4, le=512)
    num_layers: int = Field(default=2, ge=1, le=5)

    dropout: float = Field(default=0.1, ge=0, lt=1)

    epochs: int = Field(default=50, ge=1, le=500)
    batch_size: int = Field(default=32, ge=1, le=1024)

    learning_rate: float = Field(default=0.001, gt=0, le=1)

    weight_decay: float = Field(default=0.0001, ge=0)

    validation_ratio: float = Field(default=0.15, gt=0, lt=0.5)

    patience: int = Field(default=8, ge=1)
    min_delta: float = Field(default=0.00001, ge=0)

    gradient_clip: float = Field(default=1.0, gt=0)

    device: Literal["auto", "cpu", "mps", "cuda"] = "auto"

    random_seed: int = 42
