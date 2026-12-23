"""Persistent experiment and model registry entities."""

from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from chronoslab.database.session import Base


def utc_now() -> datetime:
    """Return the current UTC timestamp."""

    return datetime.now(UTC)


class ExperimentRecord(Base):
    """Persistent machine learning experiment."""

    __tablename__ = "experiments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)

    name: Mapped[str] = mapped_column(String(150), nullable=False)

    model_name: Mapped[str] = mapped_column(String(100), nullable=False)

    dataset_name: Mapped[str] = mapped_column(String(255), nullable=False)

    dataset_hash: Mapped[str] = mapped_column(String(64), index=True)

    status: Mapped[str] = mapped_column(
        String(30),
        default="pending",
        index=True,
    )

    configuration: Mapped[dict] = mapped_column(JSON, default=dict)

    metrics: Mapped[dict] = mapped_column(JSON, default=dict)

    environment: Mapped[dict] = mapped_column(JSON, default=dict)

    notes: Mapped[str] = mapped_column(Text, default="")

    error: Mapped[str | None] = mapped_column(Text, nullable=True)

    duration_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        onupdate=utc_now,
    )


class ModelRecord(Base):
    """Registered version of a trained forecasting model."""

    __tablename__ = "registered_models"

    __table_args__ = (
        UniqueConstraint(
            "name",
            "version",
            name="uq_model_name_version",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)

    experiment_id: Mapped[str | None] = mapped_column(
        ForeignKey("experiments.id"),
        nullable=True,
    )

    name: Mapped[str] = mapped_column(String(150), index=True)

    version: Mapped[int] = mapped_column(Integer)

    model_type: Mapped[str] = mapped_column(String(100))

    artifact_path: Mapped[str] = mapped_column(String(500))

    artifact_hash: Mapped[str] = mapped_column(String(64))

    artifact_bytes: Mapped[int] = mapped_column(Integer)

    status: Mapped[str] = mapped_column(String(30), default="active")

    configuration: Mapped[dict] = mapped_column(JSON, default=dict)

    metrics: Mapped[dict] = mapped_column(JSON, default=dict)

    environment: Mapped[dict] = mapped_column(JSON, default=dict)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
    )
