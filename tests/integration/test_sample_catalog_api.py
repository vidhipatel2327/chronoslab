"""Integration tests for the expanded demonstration library."""

import pytest
from chronoslab.api.main import create_app
from chronoslab.core.config import get_settings
from chronoslab.data.samples import GENERATORS, SAMPLE_CATALOG
from fastapi.testclient import TestClient


@pytest.fixture
def client(tmp_path, monkeypatch):
    settings = get_settings()

    for name in [
        "data_dir",
        "artifacts_dir",
        "models_dir",
        "reports_dir",
        "logs_dir",
    ]:
        directory = tmp_path / name
        directory.mkdir()
        monkeypatch.setattr(settings, name, directory)

    monkeypatch.setattr(
        settings,
        "database_url",
        f"sqlite:///{tmp_path / 'test.db'}",
    )

    directory = settings.data_dir / "samples"
    directory.mkdir()

    for sample_id, generator in GENERATORS.items():
        generator().to_csv(
            directory / SAMPLE_CATALOG[sample_id]["filename"],
            index=False,
        )

    with TestClient(create_app()) as test_client:
        yield test_client


def test_complete_sample_catalog(client):
    response = client.get("/api/v1/samples")

    assert response.status_code == 200

    samples = response.json()

    assert len(samples) == 6

    assert {sample["id"] for sample in samples} == {
        "energy",
        "retail",
        "weather",
        "financial",
        "industrial",
        "traffic",
    }

    assert all(sample["synthetic"] for sample in samples)


@pytest.mark.parametrize("sample_id", list(GENERATORS))
def test_sample_import_and_reuse(client, sample_id):
    endpoint = f"/api/v1/samples/{sample_id}/import"

    first = client.post(endpoint)
    second = client.post(endpoint)

    assert first.status_code == 201
    assert second.status_code == 201

    dataset = first.json()

    assert dataset["id"] == second.json()["id"]
    assert dataset["rows"] == len(GENERATORS[sample_id]())

    listing = client.get("/api/v1/datasets")

    assert listing.status_code == 200
    assert len(listing.json()) == 1

    preview = client.get(
        f"/api/v1/datasets/{dataset['id']}/preview",
        params={"limit": 5},
    )

    assert preview.status_code == 200
    assert len(preview.json()["rows"]) == 5


def test_unknown_sample_rejected(client):
    response = client.post(
        "/api/v1/samples/unknown/import",
    )

    assert response.status_code == 404


def test_unavailable_sample_rejected(client):
    response = client.post(
        "/api/v1/samples/energy/import",
    )

    assert response.status_code == 404
