"""End-to-end tests for analytical API operations."""

from time import monotonic, sleep

import numpy as np
import pandas as pd
import pytest
from chronoslab.api.main import create_app
from chronoslab.core.config import get_settings
from fastapi.testclient import TestClient


@pytest.fixture
def client(tmp_path, monkeypatch):
    settings = get_settings()

    for name in [
        "data_dir",
        "artifacts_dir",
        "models_dir",
    ]:
        directory = tmp_path / name
        directory.mkdir()

        monkeypatch.setattr(settings, name, directory)

    with TestClient(create_app()) as client:
        yield client


@pytest.fixture
def selection(client):
    time = np.arange(500)

    frame = pd.DataFrame(
        {
            "timestamp": pd.date_range(
                "2025-01-01",
                periods=500,
                freq="h",
            ),
            "value": (100 + time * 0.05 + 10 * np.sin(2 * np.pi * time / 24)),
        }
    )

    response = client.post(
        "/api/v1/datasets/upload",
        files={
            "file": (
                "sample.csv",
                frame.to_csv(index=False).encode(),
                "text/csv",
            )
        },
    )

    assert response.status_code == 201

    return {
        "dataset_id": response.json()["id"],
        "timestamp_column": "timestamp",
        "target_column": "value",
        "frequency": "h",
        "history_limit": 500,
    }


def submit_and_wait(client, endpoint, payload):
    response = client.post(
        endpoint,
        json=payload,
    )

    assert response.status_code == 202

    identifier = response.json()["id"]

    deadline = monotonic() + 30

    while monotonic() < deadline:
        response = client.get(f"/api/v1/jobs/{identifier}")

        assert response.status_code == 200

        job = response.json()

        if job["status"] in {"completed", "failed"}:
            return job

        sleep(0.05)

    raise AssertionError("API job timed out.")


def test_future_forecast(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/forecast",
        {
            **selection,
            "evaluate": False,
            "forecast": {"horizon": 12},
        },
    )

    assert job["status"] == "completed", job["error"]

    result = job["result"]

    assert result["mode"] == "future"
    assert len(result["forecast"]["predictions"]) == 12


def test_evaluated_forecast(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/forecast",
        {
            **selection,
            "evaluate": True,
            "forecast": {"horizon": 12},
        },
    )

    assert job["status"] == "completed", job["error"]

    result = job["result"]

    assert result["mode"] == "holdout"
    assert result["experiment"]["status"] == "completed"
    assert len(result["actual"]["values"]) == 12


def test_machine_learning_forecast(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/forecast",
        {
            **selection,
            "evaluate": False,
            "model": {
                "family": "machine_learning",
                "parameters": {"model": "ridge"},
            },
            "forecast": {"horizon": 6},
        },
    )

    assert job["status"] == "completed", job["error"]

    assert job["result"]["forecast"]["model_name"] == "ridge"


def test_neural_forecast(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/forecast",
        {
            **selection,
            "evaluate": False,
            "model": {
                "family": "deep_learning",
                "parameters": {
                    "model": "mlp",
                    "lookback": 12,
                    "hidden_size": 8,
                    "num_layers": 1,
                    "epochs": 2,
                    "device": "cpu",
                },
            },
            "forecast": {"horizon": 6},
        },
    )

    assert job["status"] == "completed", job["error"]

    assert len(job["result"]["forecast"]["predictions"]) == 6


def test_anomaly_api(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/anomalies",
        {
            **selection,
            "anomaly": {
                "method": "rolling_zscore",
                "rolling_window": 24,
            },
        },
    )

    assert job["status"] == "completed", job["error"]

    assert job["result"]["detection"]["observations"] == 500


def test_backtest_api(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/backtest",
        {
            **selection,
            "models": {
                "naive": {"parameters": {"model": "naive"}},
                "seasonal": {"parameters": {"model": "seasonal_naive"}},
            },
            "baseline": "naive",
            "backtest": {
                "initial_train_size": 240,
                "horizon": 24,
                "step_size": 24,
                "max_folds": 2,
            },
        },
    )

    assert job["status"] == "completed", job["error"]

    assert job["result"]["successful_models"] == 2


def test_invalid_target(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/forecast",
        {
            **selection,
            "target_column": "missing",
        },
    )

    assert job["status"] == "failed"


def test_invalid_forecast_horizon(client, selection):
    response = client.post(
        "/api/v1/forecast",
        json={
            **selection,
            "forecast": {"horizon": 0},
        },
    )

    assert response.status_code == 422


def test_job_listing(client):
    response = client.get("/api/v1/jobs")

    assert response.status_code == 200
    assert response.json() == []


def test_missing_job(client):
    response = client.get("/api/v1/jobs/missing")

    assert response.status_code == 400


def test_model_registration_api(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/forecast",
        {
            **selection,
            "evaluate": True,
            "register_model": True,
            "forecast": {"horizon": 12},
        },
    )

    assert job["status"] == "completed", job["error"]

    assert job["result"]["registered_model"]["version"] == 1
