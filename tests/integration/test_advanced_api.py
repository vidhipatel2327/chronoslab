"""Integration tests for advanced analytical API operations."""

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
    time = np.arange(400)

    frame = pd.DataFrame(
        {
            "timestamp": pd.date_range(
                "2025-01-01",
                periods=400,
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
        "history_limit": 400,
    }


def submit_and_wait(client, endpoint, payload):
    response = client.post(endpoint, json=payload)

    assert response.status_code == 202

    identifier = response.json()["id"]

    deadline = monotonic() + 60

    while monotonic() < deadline:
        response = client.get(f"/api/v1/jobs/{identifier}")

        assert response.status_code == 200

        job = response.json()

        if job["status"] in {"completed", "failed"}:
            return job

        sleep(0.05)

    raise AssertionError("Background operation timed out.")


@pytest.fixture
def registered(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/forecast",
        {
            **selection,
            "evaluate": True,
            "register_model": True,
            "forecast": {"horizon": 12},
            "experiment_name": "Registry API test",
        },
    )

    assert job["status"] == "completed", job["error"]

    return job["result"]


def test_shap_api(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/explainability/shap",
        {
            **selection,
            "explanation": {
                "background_size": 8,
                "sample_size": 2,
                "permutation_repeats": 2,
            },
            "permutation_observations": 20,
        },
    )

    assert job["status"] == "completed", job["error"]

    result = job["result"]

    assert result["shap"]["samples"] == 2

    assert result["shap"]["maximum_reconstruction_error"] < 1e-5

    assert result["permutation"] is not None


def test_shap_without_permutation(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/explainability/shap",
        {
            **selection,
            "include_permutation": False,
            "explanation": {
                "background_size": 4,
                "sample_size": 1,
            },
        },
    )

    assert job["status"] == "completed", job["error"]
    assert job["result"]["permutation"] is None


def test_unsupported_explanation_model(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/explainability/shap",
        {
            **selection,
            "model": {
                "family": "statistical",
                "parameters": {"model": "naive"},
            },
        },
    )

    assert job["status"] == "failed"


def test_scenario_api(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/explainability/scenarios",
        {
            **selection,
            "horizon": 6,
            "scenarios": [
                {"name": "Increase", "magnitude": 10},
                {"name": "Decrease", "magnitude": -10},
            ],
        },
    )

    assert job["status"] == "completed", job["error"]

    assert len(job["result"]["scenarios"]) == 2


def test_zero_change_scenario(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/explainability/scenarios",
        {
            **selection,
            "horizon": 6,
            "scenarios": [{"name": "Unchanged", "magnitude": 0}],
        },
    )

    assert job["status"] == "completed", job["error"]

    result = job["result"]

    np.testing.assert_allclose(
        result["baseline"],
        result["scenarios"][0]["predictions"],
    )


def test_sensitivity_api(client, selection):
    job = submit_and_wait(
        client,
        "/api/v1/explainability/sensitivity",
        {
            **selection,
            "horizon": 6,
            "magnitudes": [-10, 0, 10],
        },
    )

    assert job["status"] == "completed", job["error"]

    assert len(job["result"]["sensitivity"]) == 3


def test_invalid_scenario_request(client, selection):
    response = client.post(
        "/api/v1/explainability/scenarios",
        json={
            **selection,
            "scenarios": [],
        },
    )

    assert response.status_code == 422


def test_experiment_listing(client, registered):
    response = client.get("/api/v1/experiments")

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_experiment_retrieval(client, registered):
    identifier = registered["experiment"]["id"]

    response = client.get(f"/api/v1/experiments/{identifier}")

    assert response.status_code == 200

    assert response.json()["status"] == "completed"


def test_experiment_status_filter(client, registered):
    response = client.get(
        "/api/v1/experiments",
        params={"status": "failed"},
    )

    assert response.status_code == 200
    assert response.json() == []


def test_experiment_comparison(client, selection, registered):
    second = submit_and_wait(
        client,
        "/api/v1/forecast",
        {
            **selection,
            "evaluate": True,
            "forecast": {"horizon": 12},
            "model": {"parameters": {"model": "drift"}},
        },
    )

    assert second["status"] == "completed", second["error"]

    response = client.post(
        "/api/v1/experiments/compare",
        json={
            "experiment_ids": [
                registered["experiment"]["id"],
                second["result"]["experiment"]["id"],
            ],
            "metric": "rmse",
        },
    )

    assert response.status_code == 200
    assert len(response.json()["results"]) == 2


def test_missing_experiment(client):
    response = client.get("/api/v1/experiments/missing")

    assert response.status_code == 400


def test_registry_listing(client, registered):
    response = client.get("/api/v1/registry")

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_registry_retrieval(client, registered):
    identifier = registered["registered_model"]["id"]

    response = client.get(f"/api/v1/registry/{identifier}")

    assert response.status_code == 200
    assert response.json()["version"] == 1


def test_registry_integrity(client, registered):
    identifier = registered["registered_model"]["id"]

    response = client.get(f"/api/v1/registry/{identifier}/verify")

    assert response.status_code == 200
    assert response.json()["integrity_verified"]


def test_restored_model_forecast(client, registered):
    identifier = registered["registered_model"]["id"]

    job = submit_and_wait(
        client,
        f"/api/v1/registry/{identifier}/forecast",
        {"horizon": 12},
    )

    assert job["status"] == "completed", job["error"]

    np.testing.assert_allclose(
        job["result"]["forecast"]["predictions"],
        registered["forecast"]["predictions"],
    )


def test_registry_archiving(client, registered):
    identifier = registered["registered_model"]["id"]

    response = client.post(f"/api/v1/registry/{identifier}/archive")

    assert response.status_code == 200
    assert response.json()["status"] == "archived"


def test_archived_model_forecast_rejected(client, registered):
    identifier = registered["registered_model"]["id"]

    response = client.post(f"/api/v1/registry/{identifier}/archive")

    assert response.status_code == 200

    job = submit_and_wait(
        client,
        f"/api/v1/registry/{identifier}/forecast",
        {"horizon": 12},
    )

    assert job["status"] == "failed"


def test_missing_registered_model(client):
    response = client.get("/api/v1/registry/missing")

    assert response.status_code == 400
