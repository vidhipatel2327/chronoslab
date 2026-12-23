"""Unit tests for dataset ingestion and timestamp detection."""

import pandas as pd
import pytest
from chronoslab.core.exceptions import (
    DataIngestionError,
    DataValidationError,
    UnsupportedFormatError,
)
from chronoslab.data.loader import DatasetLoader
from chronoslab.data.timestamps import TimestampDetector


@pytest.fixture
def sample_dataframe() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "timestamp": pd.date_range(
                "2025-01-01",
                periods=100,
                freq="h",
            ),
            "value": range(100),
        }
    )


@pytest.mark.parametrize(
    "extension",
    [".csv", ".tsv", ".xlsx", ".json", ".parquet"],
)
def test_load_supported_formats(
    tmp_path,
    sample_dataframe,
    extension,
):
    path = tmp_path / f"sample{extension}"

    if extension == ".csv":
        sample_dataframe.to_csv(path, index=False)
    elif extension == ".tsv":
        sample_dataframe.to_csv(path, sep="\t", index=False)
    elif extension == ".xlsx":
        sample_dataframe.to_excel(path, index=False)
    elif extension == ".json":
        sample_dataframe.to_json(
            path,
            orient="records",
            date_format="iso",
        )
    else:
        sample_dataframe.to_parquet(path, index=False)

    result = DatasetLoader().load(path)

    assert result.shape == (100, 2)
    assert result["value"].tolist() == list(range(100))


def test_missing_file(tmp_path):
    with pytest.raises(DataIngestionError):
        DatasetLoader().load(tmp_path / "missing.csv")


def test_unsupported_format(tmp_path):
    path = tmp_path / "sample.txt"
    path.write_text("unsupported")

    with pytest.raises(UnsupportedFormatError):
        DatasetLoader().load(path)


def test_empty_dataset():
    with pytest.raises(DataValidationError):
        DatasetLoader().validate(pd.DataFrame())


def test_duplicate_columns():
    dataframe = pd.DataFrame(
        [[1, 2]],
        columns=["value", "value"],
    )

    with pytest.raises(DataValidationError):
        DatasetLoader().validate(dataframe)


def test_column_normalization():
    dataframe = pd.DataFrame({" value ": [1, 2]})

    result = DatasetLoader().validate(dataframe)

    assert list(result.columns) == ["value"]


def test_timestamp_detection(sample_dataframe):
    detector = TimestampDetector()

    assert detector.detect(sample_dataframe) == "timestamp"


def test_timestamp_frequency(sample_dataframe):
    profile = TimestampDetector().inspect(
        sample_dataframe,
        "timestamp",
    )

    assert profile.is_regular
    assert profile.is_sorted
    assert profile.inferred_frequency == "h"
    assert profile.duplicate_timestamps == 0


def test_string_timestamp_detection(sample_dataframe):
    sample_dataframe["timestamp"] = sample_dataframe["timestamp"].astype(str)

    assert TimestampDetector().detect(sample_dataframe) == "timestamp"


def test_no_timestamp_column():
    dataframe = pd.DataFrame(
        {
            "name": ["Alice", "Bob", "Charlie"],
            "value": [10, 20, 30],
        }
    )

    assert TimestampDetector().detect(dataframe) is None


def test_duplicate_timestamps():
    dataframe = pd.DataFrame(
        {
            "timestamp": [
                "2025-01-01",
                "2025-01-01",
                "2025-01-02",
            ]
        }
    )

    profile = TimestampDetector().inspect(
        dataframe,
        "timestamp",
    )

    assert profile.duplicate_timestamps == 1


def test_invalid_timestamps():
    dataframe = pd.DataFrame(
        {
            "timestamp": [
                "2025-01-01",
                "invalid",
                "2025-01-03",
            ]
        }
    )

    profile = TimestampDetector().inspect(
        dataframe,
        "timestamp",
    )

    assert profile.invalid_timestamps == 1
