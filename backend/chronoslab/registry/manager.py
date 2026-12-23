"""Trusted local model persistence and version management."""

import copy
import json
from pathlib import Path
from uuid import uuid4

import joblib
from sqlalchemy import func, select

from chronoslab.core.config import get_settings
from chronoslab.core.exceptions import ModelRegistryError
from chronoslab.database.models import (
    ExperimentRecord,
    ModelRecord,
)
from chronoslab.database.session import Database
from chronoslab.forecasting.base import BaseForecaster
from chronoslab.registry.schemas import RegisteredModelInfo
from chronoslab.utils.environment import capture_environment
from chronoslab.utils.fingerprints import file_sha256


class ModelRegistry:
    """Manage trusted locally generated forecasting artifacts."""

    def __init__(
        self,
        database: Database,
        directory: str | Path | None = None,
    ):
        self.database = database
        self.database.initialize()

        self.directory = Path(directory or get_settings().models_dir).expanduser().resolve()

        self.directory.mkdir(parents=True, exist_ok=True)

    def register(
        self,
        name: str,
        forecaster: BaseForecaster,
        experiment_id: str | None = None,
        configuration: dict | None = None,
        metrics: dict | None = None,
    ) -> RegisteredModelInfo:
        """Persist a trained model and assign its next version."""

        if not name.strip() or len(name) > 150:
            raise ModelRegistryError("Invalid model name.")

        if not isinstance(forecaster, BaseForecaster):
            raise ModelRegistryError("Unsupported model object.")

        if not forecaster.fitted:
            raise ModelRegistryError("Train the model before registration.")

        configuration = configuration or {}
        metrics = metrics or {}

        json.dumps(configuration, allow_nan=False)
        json.dumps(metrics, allow_nan=False)

        identifier = str(uuid4())

        filename = f"{identifier}.joblib"
        path = self.directory / filename

        temporary = self.directory / (f"{identifier}.tmp")

        try:
            stored_model = forecaster

            # Persist neural models on CPU for portability.
            from chronoslab.deep_learning.forecaster import (
                DeepLearningForecaster,
            )

            if isinstance(forecaster, DeepLearningForecaster):
                import torch

                stored_model = copy.deepcopy(forecaster)

                stored_model.device = torch.device("cpu")
                stored_model.model = stored_model.model.cpu()

            joblib.dump(
                stored_model,
                temporary,
                compress=3,
            )

            temporary.replace(path)

            with self.database.session() as session:
                if experiment_id is not None:
                    experiment = session.get(
                        ExperimentRecord,
                        experiment_id,
                    )

                    if experiment is None:
                        raise ModelRegistryError("Associated experiment not found.")

                current_version = session.scalar(
                    select(func.max(ModelRecord.version)).where(ModelRecord.name == name)
                )

                record = ModelRecord(
                    id=identifier,
                    experiment_id=experiment_id,
                    name=name,
                    version=(current_version or 0) + 1,
                    model_type=forecaster.model_name,
                    artifact_path=filename,
                    artifact_hash=file_sha256(path),
                    artifact_bytes=path.stat().st_size,
                    status="active",
                    configuration=configuration,
                    metrics=metrics,
                    environment=capture_environment(),
                )

                session.add(record)
                session.flush()

                return RegisteredModelInfo.model_validate(record)

        except Exception as exc:
            temporary.unlink(missing_ok=True)
            path.unlink(missing_ok=True)

            raise ModelRegistryError(f"Model registration failed: {exc}") from exc

    def get(self, model_id: str) -> RegisteredModelInfo:
        """Retrieve registered model metadata."""

        with self.database.session() as session:
            record = session.get(ModelRecord, model_id)

            if record is None:
                raise ModelRegistryError("Registered model not found.")

            return RegisteredModelInfo.model_validate(record)

    def list(
        self,
        name: str | None = None,
    ) -> list[RegisteredModelInfo]:
        """List registered model versions."""

        query = select(ModelRecord)

        if name is not None:
            query = query.where(ModelRecord.name == name)

        query = query.order_by(
            ModelRecord.created_at.desc(),
            ModelRecord.version.desc(),
        )

        with self.database.session() as session:
            records = session.scalars(query).all()

            return [RegisteredModelInfo.model_validate(record) for record in records]

    def verify(self, model_id: str) -> bool:
        """Verify the integrity of a registered artifact."""

        record = self.get(model_id)

        path = (self.directory / record.artifact_path).resolve()

        if path.parent != self.directory:
            raise ModelRegistryError("Invalid model artifact path.")

        if not path.is_file():
            return False

        return file_sha256(path) == record.artifact_hash

    def load(
        self,
        model_id: str,
        *,
        trusted: bool = False,
    ) -> BaseForecaster:
        """Load an explicitly trusted locally generated model."""

        if not trusted:
            raise ModelRegistryError("Explicit trust is required to deserialize models.")

        record = self.get(model_id)

        if record.status != "active":
            raise ModelRegistryError("Registered model is not active.")

        if not self.verify(model_id):
            raise ModelRegistryError("Model artifact integrity verification failed.")

        path = (self.directory / record.artifact_path).resolve()

        try:
            model = joblib.load(path)

        except Exception as exc:
            raise ModelRegistryError(f"Unable to restore model: {exc}") from exc

        if not isinstance(model, BaseForecaster):
            raise ModelRegistryError("Invalid restored model type.")

        return model

    def archive(
        self,
        model_id: str,
    ) -> RegisteredModelInfo:
        """Archive a model without deleting its artifact."""

        with self.database.session() as session:
            record = session.get(ModelRecord, model_id)

            if record is None:
                raise ModelRegistryError("Registered model not found.")

            record.status = "archived"

            session.flush()

            return RegisteredModelInfo.model_validate(record)
