"""Persistent experiment lifecycle management."""

from __future__ import annotations

import json
from uuid import uuid4

from sqlalchemy import select

from chronoslab.core.exceptions import ExperimentError
from chronoslab.database.models import ExperimentRecord
from chronoslab.database.session import Database
from chronoslab.experiments.schemas import (
    ExperimentCreate,
    ExperimentInfo,
)
from chronoslab.utils.environment import capture_environment


class ExperimentManager:
    """Create, track, and compare machine learning experiments."""

    TRANSITIONS = {
        "pending": {"running", "cancelled"},
        "running": {"completed", "failed", "cancelled"},
        "completed": set(),
        "failed": set(),
        "cancelled": set(),
    }

    def __init__(self, database: Database):
        self.database = database
        self.database.initialize()

    def create(
        self,
        request: ExperimentCreate,
    ) -> ExperimentInfo:
        """Register a new pending experiment."""

        json.dumps(
            request.configuration,
            allow_nan=False,
        )

        with self.database.session() as session:
            record = ExperimentRecord(
                id=str(uuid4()),
                **request.model_dump(),
                status="pending",
                metrics={},
                environment=capture_environment(),
            )

            session.add(record)
            session.flush()

            return ExperimentInfo.model_validate(record)

    def get(self, experiment_id: str) -> ExperimentInfo:
        """Retrieve an experiment by identifier."""

        with self.database.session() as session:
            record = session.get(
                ExperimentRecord,
                experiment_id,
            )

            if record is None:
                raise ExperimentError(f"Experiment not found: {experiment_id}")

            return ExperimentInfo.model_validate(record)

    def list(
        self,
        status: str | None = None,
        limit: int = 100,
    ) -> list[ExperimentInfo]:
        """List recent experiments."""

        if not 1 <= limit <= 1000:
            raise ExperimentError("Invalid experiment limit.")

        query = select(ExperimentRecord)

        if status is not None:
            query = query.where(ExperimentRecord.status == status)

        query = query.order_by(ExperimentRecord.created_at.desc()).limit(limit)

        with self.database.session() as session:
            records = session.scalars(query).all()

            return [ExperimentInfo.model_validate(record) for record in records]

    def transition(
        self,
        experiment_id: str,
        status: str,
        metrics: dict | None = None,
        error: str | None = None,
        duration_seconds: float | None = None,
    ) -> ExperimentInfo:
        """Apply a validated experiment lifecycle transition."""

        if metrics is not None:
            json.dumps(metrics, allow_nan=False)

        if duration_seconds is not None:
            if duration_seconds < 0:
                raise ExperimentError("Duration cannot be negative.")

        with self.database.session() as session:
            record = session.get(
                ExperimentRecord,
                experiment_id,
            )

            if record is None:
                raise ExperimentError("Experiment not found.")

            allowed = self.TRANSITIONS.get(record.status, set())

            if status not in allowed:
                raise ExperimentError(f"Invalid transition: {record.status} -> {status}")

            record.status = status

            if metrics is not None:
                record.metrics = metrics

            if error is not None:
                record.error = error

            if duration_seconds is not None:
                record.duration_seconds = duration_seconds

            session.flush()

            return ExperimentInfo.model_validate(record)

    def compare(
        self,
        experiment_ids: list[str],
        metric: str = "rmse",
    ) -> list[dict]:
        """Compare completed experiments with available metrics."""

        experiments = [self.get(experiment_id) for experiment_id in experiment_ids]

        results = []

        for experiment in experiments:
            if experiment.status != "completed":
                continue

            value = experiment.metrics.get(metric)

            if isinstance(value, (int, float)):
                results.append(
                    {
                        "id": experiment.id,
                        "name": experiment.name,
                        "model": experiment.model_name,
                        "dataset_hash": experiment.dataset_hash,
                        "metric": metric,
                        "value": value,
                        "duration_seconds": (experiment.duration_seconds),
                    }
                )

        return sorted(
            results,
            key=lambda item: item["value"],
        )
