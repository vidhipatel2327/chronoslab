"""Tests for experiment tracking and model persistence."""

import numpy as np
import pandas as pd
import pytest
from chronoslab.core.exceptions import (
    ExperimentError,
    ModelRegistryError,
)
from chronoslab.database.session import Database
from chronoslab.experiments.manager import ExperimentManager
from chronoslab.experiments.schemas import ExperimentCreate
from chronoslab.forecasting.baselines import (
    DriftForecaster,
    NaiveForecaster,
)
from chronoslab.registry.manager import ModelRegistry
from chronoslab.services.experiment_runner import ExperimentRunner
from chronoslab.utils.environment import capture_environment
from chronoslab.utils.fingerprints import (
    dataframe_fingerprint,
    file_sha256,
)


@pytest.fixture
def database(tmp_path):
    db = Database(tmp_path / "test.db")
    db.initialize()

    yield db

    db.close()


@pytest.fixture
def experiments(database):
    return ExperimentManager(database)


@pytest.fixture
def registry(database, tmp_path):
    return ModelRegistry(
        database,
        tmp_path / "models",
    )


@pytest.fixture
def request_data():
    return ExperimentCreate(
        name="Test experiment",
        model_name="Naive",
        dataset_name="Test dataset",
        dataset_hash="a" * 64,
        configuration={"horizon": 5},
    )


@pytest.fixture
def series():
    return pd.Series(np.arange(100, dtype=float))


@pytest.fixture
def trained_model(series):
    return DriftForecaster().fit(series)


def test_database_creation(database):
    assert database.path.exists()


def test_experiment_creation(experiments, request_data):
    result = experiments.create(request_data)

    assert result.status == "pending"
    assert result.id


def test_experiment_retrieval(experiments, request_data):
    created = experiments.create(request_data)

    result = experiments.get(created.id)

    assert result.id == created.id


def test_experiment_listing(experiments, request_data):
    experiments.create(request_data)
    experiments.create(request_data)

    assert len(experiments.list()) == 2


def test_missing_experiment(experiments):
    with pytest.raises(ExperimentError):
        experiments.get("missing")


def test_experiment_start(experiments, request_data):
    created = experiments.create(request_data)

    result = experiments.transition(created.id, "running")

    assert result.status == "running"


def test_experiment_completion(experiments, request_data):
    created = experiments.create(request_data)

    experiments.transition(created.id, "running")

    result = experiments.transition(
        created.id,
        "completed",
        metrics={"rmse": 2.5},
    )

    assert result.status == "completed"
    assert result.metrics["rmse"] == 2.5


def test_invalid_transition(experiments, request_data):
    created = experiments.create(request_data)

    with pytest.raises(ExperimentError):
        experiments.transition(created.id, "completed")


def test_experiment_failure(experiments, request_data):
    created = experiments.create(request_data)

    experiments.transition(created.id, "running")

    result = experiments.transition(
        created.id,
        "failed",
        error="Training failed",
    )

    assert result.error == "Training failed"


def test_experiment_cancellation(experiments, request_data):
    created = experiments.create(request_data)

    result = experiments.transition(created.id, "cancelled")

    assert result.status == "cancelled"


def test_experiment_status_filter(experiments, request_data):
    created = experiments.create(request_data)

    experiments.transition(created.id, "running")

    assert len(experiments.list(status="running")) == 1
    assert experiments.list(status="pending") == []


def test_experiment_comparison(experiments, request_data):
    ids = []

    for score in [5.0, 2.0, 8.0]:
        created = experiments.create(request_data)

        experiments.transition(created.id, "running")

        experiments.transition(
            created.id,
            "completed",
            metrics={"rmse": score},
        )

        ids.append(created.id)

    results = experiments.compare(ids)

    assert [result["value"] for result in results] == [2.0, 5.0, 8.0]


def test_file_fingerprint(tmp_path):
    path = tmp_path / "sample.txt"
    path.write_text("ChronosLab")

    first = file_sha256(path)

    assert len(first) == 64

    path.write_text("Changed")

    assert first != file_sha256(path)


def test_dataframe_fingerprint(series):
    frame = series.to_frame()

    assert dataframe_fingerprint(frame) == dataframe_fingerprint(frame.copy())


def test_changed_dataframe_fingerprint(series):
    original = series.to_frame()
    changed = original.copy()

    changed.iloc[0, 0] = 999

    assert dataframe_fingerprint(original) != dataframe_fingerprint(changed)


def test_environment_capture():
    result = capture_environment()

    assert result["python"]
    assert "numpy" in result["packages"]


def test_model_registration(registry, trained_model):
    result = registry.register("Test model", trained_model)

    assert result.version == 1
    assert result.artifact_bytes > 0


def test_model_versioning(registry, trained_model):
    first = registry.register("Versioned", trained_model)

    second = registry.register("Versioned", trained_model)

    assert first.version == 1
    assert second.version == 2


def test_model_integrity(registry, trained_model):
    result = registry.register("Integrity", trained_model)

    assert registry.verify(result.id)


def test_model_restore(registry, trained_model):
    result = registry.register("Restore", trained_model)

    restored = registry.load(
        result.id,
        trusted=True,
    )

    assert restored.forecast(5).predictions == trained_model.forecast(5).predictions


def test_explicit_model_trust(registry, trained_model):
    result = registry.register("Trust", trained_model)

    with pytest.raises(ModelRegistryError):
        registry.load(result.id)


def test_corrupted_artifact(registry, trained_model):
    result = registry.register("Corrupted", trained_model)

    path = registry.directory / result.artifact_path

    path.write_bytes(b"corrupted")

    assert not registry.verify(result.id)

    with pytest.raises(ModelRegistryError):
        registry.load(result.id, trusted=True)


def test_untrained_model_registration(registry):
    with pytest.raises(ModelRegistryError):
        registry.register("Untrained", NaiveForecaster())


def test_model_archiving(registry, trained_model):
    result = registry.register("Archived", trained_model)

    archived = registry.archive(result.id)

    assert archived.status == "archived"

    with pytest.raises(ModelRegistryError):
        registry.load(result.id, trusted=True)


def test_model_listing(registry, trained_model):
    registry.register("A", trained_model)
    registry.register("B", trained_model)

    assert len(registry.list()) == 2
    assert len(registry.list(name="A")) == 1


def test_missing_model(registry):
    with pytest.raises(ModelRegistryError):
        registry.get("missing")


def test_experiment_runner(experiments, registry, series):
    result = ExperimentRunner(experiments, registry).run(
        name="Integrated experiment",
        dataset_name="Synthetic",
        series=series,
        factory=DriftForecaster,
        horizon=5,
    )

    assert result["experiment"]["status"] == "completed"
    assert result["experiment"]["metrics"]["rmse"] == 0
    assert result["registered_model"] is not None


def test_runner_without_registration(experiments, registry, series):
    result = ExperimentRunner(experiments, registry).run(
        name="Unregistered",
        dataset_name="Synthetic",
        series=series,
        factory=NaiveForecaster,
        horizon=5,
        register_model=False,
    )

    assert result["registered_model"] is None


def test_persistence_after_reopening(database, experiments, request_data):
    created = experiments.create(request_data)

    reopened = Database(database.path)

    try:
        manager = ExperimentManager(reopened)

        assert manager.get(created.id).name == created.name

    finally:
        reopened.close()
