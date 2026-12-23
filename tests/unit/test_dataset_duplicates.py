"""Verify identical dataset registration behavior."""

from chronoslab.services.dataset_store import DatasetStore


def test_identical_dataset_reuses_identifier(tmp_path):
    source = tmp_path / "sample.csv"
    source.write_text("timestamp,value\n2025-01-01,10\n2025-01-02,20\n")

    store = DatasetStore(tmp_path / "storage")

    first = store.register(source, "sample.csv")
    second = store.register(source, "sample.csv")

    assert first["id"] == second["id"]
    assert len(store.list_datasets()) == 1


def test_same_filename_different_content(tmp_path):
    source = tmp_path / "sample.csv"
    source.write_text("timestamp,value\n2025-01-01,10\n2025-01-02,20\n")

    store = DatasetStore(tmp_path / "storage")

    first = store.register(source, "sample.csv")

    source.write_text("timestamp,value\n2025-01-01,30\n2025-01-02,40\n")

    second = store.register(source, "sample.csv")

    assert first["id"] != second["id"]
    assert len(store.list_datasets()) == 2


def test_missing_artifact_is_not_reused(tmp_path):
    source = tmp_path / "sample.csv"
    source.write_text("timestamp,value\n2025-01-01,10\n2025-01-02,20\n")

    store = DatasetStore(tmp_path / "storage")

    first = store.register(source, "sample.csv")

    (store.directory / first["filename"]).unlink()

    second = store.register(source, "sample.csv")

    assert first["id"] != second["id"]
    assert (store.directory / second["filename"]).is_file()
