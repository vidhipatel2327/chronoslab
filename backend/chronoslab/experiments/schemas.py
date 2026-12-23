"""Experiment management schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ExperimentCreate(BaseModel):
    """Create a persistent training experiment."""

    name: str = Field(min_length=1, max_length=150)
    model_name: str = Field(min_length=1, max_length=100)

    dataset_name: str = Field(min_length=1, max_length=255)

    dataset_hash: str = Field(pattern=r"^[a-f0-9]{64}$")

    configuration: dict = Field(default_factory=dict)

    notes: str = Field(default="", max_length=10000)


class ExperimentInfo(BaseModel):
    """Serializable experiment record."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    model_name: str

    dataset_name: str
    dataset_hash: str

    status: Literal[
        "pending",
        "running",
        "completed",
        "failed",
        "cancelled",
    ]

    configuration: dict
    metrics: dict
    environment: dict

    notes: str
    error: str | None

    duration_seconds: float | None

    created_at: datetime
    updated_at: datetime
