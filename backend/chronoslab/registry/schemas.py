"""Persistent model registry schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RegisteredModelInfo(BaseModel):
    """Serializable registered model metadata."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    experiment_id: str | None

    name: str
    version: int
    model_type: str

    artifact_path: str
    artifact_hash: str
    artifact_bytes: int

    status: str

    configuration: dict
    metrics: dict
    environment: dict

    created_at: datetime
