"""Integration tests for the ChronosLab API."""

import pandas as pd
import pytest
from chronoslab.api.main import create_app
from chronoslab.core.config import get_settings
from fastapi.testclient import TestClient


@pytest.fixture
def client(tmp_path, monkeypatch):
    settings = get_settings()

    monkeypatch.setattr(settings, "data_dir", tmp_path / "data")

    monkeypatch.setattr(
        settings,
        "artifacts_dir",
        tmp_path / "artifacts",
    )

    settings.artifacts_dir.mkdir(parents=True, exist_ok=True)

    with TestClient(create_app()) as test_client:
        yield test_client


@pytest.fixture
def csv_data():
    dataframe = pd.DataFrame(
        {
            "timestamp": pd.date_range(
                "2025-01-01",
                periods=100,
                freq="h",
            ),
            "value": range(100),
            "related": range(100),
        }
    )

    return dataframe.to_csv(index=False).encode()


@pytest.fixture
def dataset(client, csv_data):
    response = client.post(
        "/api/v1/datasets/upload",
        files={
            "file": (
                "test.csv",
                csv_data,
                "text/csv",
            )
        },
    )

    assert response.status_code == 201

    return response.json()


def test_root(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["application"] == "ChronosLab"


def test_health(client):
    response = client.get("/api/v1/system/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_resources(client):
    response = client.get("/api/v1/system/resources")

    assert response.status_code == 200
    assert response.json()["memory"]["total_bytes"] > 0


def test_capabilities(client):
    response = client.get("/api/v1/system/capabilities")

    assert response.status_code == 200

    models = response.json()["forecasting_models"]

    assert sum(len(group) for group in models.values()) == 19


def test_upload_dataset(dataset):
    assert dataset["rows"] == 100
    assert dataset["columns"] == 3


def test_dataset_listing(client, dataset):
    response = client.get("/api/v1/datasets")

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_dataset_metadata(client, dataset):
    response = client.get(f"/api/v1/datasets/{dataset['id']}")

    assert response.status_code == 200
    assert response.json()["id"] == dataset["id"]


def test_dataset_preview(client, dataset):
    response = client.get(
        f"/api/v1/datasets/{dataset['id']}/preview",
        params={"limit": 10},
    )

    assert response.status_code == 200
    assert len(response.json()["rows"]) == 10


def test_preview_offset(client, dataset):
    response = client.get(
        f"/api/v1/datasets/{dataset['id']}/preview",
        params={"limit": 5, "offset": 20},
    )

    assert response.status_code == 200
    assert response.json()["rows"][0]["value"] == 20


def test_dataset_profile(client, dataset):
    response = client.get(f"/api/v1/datasets/{dataset['id']}/profile")

    assert response.status_code == 200
    assert response.json()["row_count"] == 100


def test_correlations(client, dataset):
    response = client.get(f"/api/v1/datasets/{dataset['id']}/correlations")

    assert response.status_code == 200

    assert response.json()["matrix"][0][1] == pytest.approx(1.0)


def test_distribution(client, dataset):
    response = client.get(
        f"/api/v1/datasets/{dataset['id']}/distribution",
        params={"column": "value", "bins": 10},
    )

    assert response.status_code == 200

    assert sum(response.json()["histogram"]["counts"]) == 100


def test_invalid_distribution_column(client, dataset):
    response = client.get(
        f"/api/v1/datasets/{dataset['id']}/distribution",
        params={"column": "missing"},
    )

    assert response.status_code == 400


def test_unsupported_upload(client):
    response = client.post(
        "/api/v1/datasets/upload",
        files={
            "file": (
                "invalid.txt",
                b"invalid",
                "text/plain",
            )
        },
    )

    assert response.status_code == 415


def test_invalid_dataset_id(client):
    response = client.get("/api/v1/datasets/invalid")

    assert response.status_code == 400


def test_delete_dataset(client, dataset):
    response = client.delete(f"/api/v1/datasets/{dataset['id']}")

    assert response.status_code == 200
    assert response.json()["deleted"]

    assert client.get("/api/v1/datasets").json() == []


def test_openapi_schema(client):
    response = client.get("/openapi.json")

    assert response.status_code == 200
    assert "paths" in response.json()


def test_sample_listing(client):
    response = client.get("/api/v1/samples")

    assert response.status_code == 200
    assert response.json()[0]["id"] == "energy"


def test_sample_import(client, csv_data):
    directory = get_settings().data_dir / "samples"

    directory.mkdir(parents=True, exist_ok=True)

    (directory / "energy_consumption.csv").write_bytes(csv_data)

    response = client.post("/api/v1/samples/energy/import")

    assert response.status_code == 201
    assert response.json()["rows"] == 100


def test_untrusted_host(client):
    response = client.get(
        "/",
        headers={"host": "untrusted.example"},
    )

    assert response.status_code == 400
