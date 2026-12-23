"""Tests for profiling, statistics, and temporal diagnostics."""

import json

import numpy as np
import pandas as pd
import pytest
from chronoslab.core.exceptions import DataValidationError
from chronoslab.data.diagnostics import TimeSeriesDiagnostics
from chronoslab.data.profiler import DatasetProfiler
from chronoslab.data.statistics import StatisticalAnalyzer


@pytest.fixture
def dataset():
    return pd.DataFrame(
        {
            "timestamp": pd.date_range(
                "2025-01-01",
                periods=100,
                freq="h",
            ),
            "value": np.arange(100, dtype=float),
            "related": np.arange(100, dtype=float) * 2,
            "category": ["A", "B"] * 50,
        }
    )


def test_dataset_dimensions(dataset):
    result = DatasetProfiler().profile(dataset)

    assert result.row_count == 100
    assert result.column_count == 4


def test_numeric_column_detection(dataset):
    result = DatasetProfiler().profile(dataset)

    assert result.numeric_columns == ["value", "related"]


def test_categorical_column_detection(dataset):
    result = DatasetProfiler().profile(dataset)

    assert result.categorical_columns == ["category"]


def test_datetime_detection(dataset):
    result = DatasetProfiler().profile(dataset)

    assert result.datetime_columns == ["timestamp"]


def test_column_statistics(dataset):
    result = DatasetProfiler().profile_column(dataset["value"])

    assert result.minimum == 0
    assert result.maximum == 99
    assert result.mean == pytest.approx(49.5)
    assert result.median == pytest.approx(49.5)


def test_missing_value_detection(dataset):
    dataset.loc[0:9, "value"] = np.nan

    result = DatasetProfiler().profile(dataset)

    assert result.missing_cells == 10
    assert result.missing_percentage == pytest.approx(2.5)


def test_duplicate_row_detection(dataset):
    duplicated = pd.concat(
        [dataset, dataset.iloc[[0]]],
        ignore_index=True,
    )

    result = DatasetProfiler().profile(duplicated)

    assert result.duplicate_rows == 1


def test_clean_dataset_quality(dataset):
    result = DatasetProfiler().profile(dataset)

    assert result.quality_score == 100


def test_missing_values_reduce_quality(dataset):
    dataset.loc[0:19, "value"] = np.nan

    result = DatasetProfiler().profile(dataset)

    assert result.quality_score < 100


def test_profile_json_serialization(dataset):
    result = DatasetProfiler().profile(dataset)

    parsed = json.loads(result.model_dump_json())

    assert parsed["row_count"] == 100


@pytest.mark.parametrize(
    "method",
    ["pearson", "spearman", "kendall"],
)
def test_correlation_methods(dataset, method):
    result = StatisticalAnalyzer().correlation_matrix(dataset, method)

    assert result["matrix"][0][1] == pytest.approx(1.0)


def test_invalid_correlation_method(dataset):
    with pytest.raises(DataValidationError):
        StatisticalAnalyzer().correlation_matrix(dataset, "invalid")


def test_distribution_histogram(dataset):
    result = StatisticalAnalyzer().distribution(
        dataset["value"],
        bins=10,
    )

    assert sum(result["histogram"]["counts"]) == 100
    assert len(result["histogram"]["edges"]) == 11


def test_distribution_outliers():
    series = pd.Series([10, 11, 12, 10, 11, 12, 10, 1000])

    result = StatisticalAnalyzer().distribution(series)

    assert result["outlier_count"] == 1


def test_stationary_white_noise():
    rng = np.random.default_rng(42)

    series = pd.Series(rng.normal(0, 1, 1000))

    result = TimeSeriesDiagnostics().stationarity(series)

    assert result["reject_unit_root"]


def test_autocorrelation():
    rng = np.random.default_rng(42)

    series = pd.Series(rng.normal(0, 1, 200))

    result = TimeSeriesDiagnostics().autocorrelation(series, lags=20)

    assert len(result["acf"]) == 21
    assert len(result["pacf"]) == 21
    assert result["acf"][0] == pytest.approx(1)


def test_seasonal_decomposition():
    time = np.arange(240)

    series = pd.Series(100 + 0.1 * time + 20 * np.sin(2 * np.pi * time / 24))

    result = TimeSeriesDiagnostics().decompose(series, period=24)

    assert len(result["trend"]) == 240
    assert result["seasonal_strength"] > 0.9


def test_insufficient_observations():
    with pytest.raises(DataValidationError):
        TimeSeriesDiagnostics().stationarity(pd.Series([1, 2, 3]))


def test_constant_series():
    with pytest.raises(DataValidationError):
        TimeSeriesDiagnostics().stationarity(pd.Series([5.0] * 100))


def test_missing_values_in_diagnostics():
    series = pd.Series([float(i) for i in range(100)])

    series.iloc[10] = np.nan

    with pytest.raises(DataValidationError):
        TimeSeriesDiagnostics().stationarity(series)


def test_irregular_timestamp_rejected():
    index = pd.date_range("2025-01-01", periods=100, freq="h").delete(10)

    series = pd.Series(
        np.arange(len(index), dtype=float),
        index=index,
    )

    with pytest.raises(DataValidationError):
        TimeSeriesDiagnostics().stationarity(series)
